'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuthStore, AuthState, useMenuStore } from '@/domain/stores';
import { LOGIN_PATH } from '@/common/constants';
import { useCanAccessPageQuery, useGetSuperMenusQuery } from '@/infrastructure/graphql';
import { PageLoading } from '@/presentation/components/atoms';
import { initializeSocket, disconnectSocket } from '@/infrastructure/websocket';
import type { ChildrenType } from '@ui/core/types';

const AuthorizedLayout = ({ children }: ChildrenType) => {
  const router = useRouter();
  const pathname = usePathname();
  const isAuthenticated = useAuthStore((state: AuthState) => state.isAuthenticated);
  const clearAuthentication = useAuthStore((state) => state.clear);
  const setFlatMenus = useMenuStore((state) => state.setFlatMenus);
  const setSuperMenus = useMenuStore((state) => state.setSuperMenus);
  const clearAll = useMenuStore((state) => state.clearAll);
  const [hydrated, setHydrated] = useState(false);
  const ready = hydrated && isAuthenticated;
  const specialPage = pathname === '/nothing' || pathname === '/403' || pathname === '/landing' || pathname === '/admin';
  const menus = useGetSuperMenusQuery({
    skip: !ready,
    fetchPolicy: 'no-cache',
  });
  const access = useCanAccessPageQuery({
    variables: { url: pathname },
    skip: !ready || specialPage,
    fetchPolicy: 'no-cache',
  });
  const expiredSession = [menus.error, access.error].some((error) =>
    error?.graphQLErrors.some((item) => item.extensions?.code === 'UNAUTHORIZED') ||
    (error?.networkError && 'statusCode' in error.networkError && error.networkError.statusCode === 401),
  );

  useEffect(() => {
    if (!expiredSession) return;
    clearAuthentication();
    clearAll();
    router.replace(LOGIN_PATH);
  }, [expiredSession, clearAuthentication, clearAll, router]);

  useEffect(() => {
    const unsubscribeStart = useAuthStore.persist.onHydrate(() => setHydrated(false));
    const unsubscribeFinish = useAuthStore.persist.onFinishHydration(() => setHydrated(true));
    setHydrated(useAuthStore.persist.hasHydrated());
    return () => { unsubscribeStart(); unsubscribeFinish(); };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    if (!isAuthenticated) {
      clearAll();
      router.replace(LOGIN_PATH);
      return;
    }
    const socket = initializeSocket();
    const timer = setTimeout(() => socket.emit('hello', { socketId: socket.id }), 10000);
    return () => { clearTimeout(timer); disconnectSocket(); };
  }, [hydrated, isAuthenticated, router, clearAll]);

  useEffect(() => {
    if (!menus.data) return;
    setFlatMenus(menus.data.getSuperMenus.flat);
    setSuperMenus(menus.data.getSuperMenus.superMenus);
  }, [menus.data, setFlatMenus, setSuperMenus]);

  useEffect(() => {
    if (!ready || menus.loading || menus.error || !menus.data) return;
    if (menus.data.getSuperMenus.flat.length === 0 && pathname !== '/nothing') {
      router.replace('/nothing');
    } else if (pathname === '/landing') {
      const firstPage = menus.data.getSuperMenus.flat.find((item) => item.url);
      if (firstPage) router.replace(firstPage.url);
    } else if (!specialPage && !access.loading && !access.error && access.data?.canAccessPage === false) {
      router.replace('/403');
    }
  }, [ready, menus.loading, menus.error, menus.data, access.loading, access.error, access.data, pathname, router, specialPage]);

  if (!ready || expiredSession || menus.loading || (!specialPage && access.loading)) return <PageLoading />;
  if (menus.error || access.error) return <p>Không thể kiểm tra quyền truy cập. Vui lòng thử lại.</p>;
  if (!menus.data) return <PageLoading />;
  if (menus.data.getSuperMenus.flat.length === 0 && pathname !== '/nothing') return <PageLoading />;
  if (pathname === '/landing') return <PageLoading />;
  if (!specialPage && access.data?.canAccessPage !== true) return <PageLoading />;
  return <>{children}</>;
};

export default AuthorizedLayout;

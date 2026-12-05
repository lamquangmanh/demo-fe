'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useMenuStore } from '@/domain/stores';
import { PageLoading } from '@/presentation/components/atoms';

export default function AdminPage() {
  const router = useRouter();
  const menus = useMenuStore((state) => state.flatMenus);
  useEffect(() => {
    router.replace(menus.find((menu) => menu.url)?.url || '/nothing');
  }, [menus, router]);
  return <PageLoading />;
}

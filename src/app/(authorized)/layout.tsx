'use client';

import { usePathname } from 'next/navigation';
import type { ChildrenType } from '@ui/core/types';
import AuthorizedLayout from '@/presentation/layouts/AuthorizedLayout';

export default function AuthorizedRouteLayout({ children }: ChildrenType) {
  const pathname = usePathname();
  return <AuthorizedLayout key={pathname}>{children}</AuthorizedLayout>;
}

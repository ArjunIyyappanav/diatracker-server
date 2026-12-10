'use client';

import { SessionProvider } from 'next-auth/react';
import { PageTransition } from './page-transition';
import { NotificationInitializer } from './notification-initializer';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <NotificationInitializer />
      <PageTransition>{children}</PageTransition>
    </SessionProvider>
  );
}



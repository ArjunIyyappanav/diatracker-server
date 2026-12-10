'use client';

import { usePathname } from 'next/navigation';
import { useEffect, useState, useRef } from 'react';

export function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [isMounted, setIsMounted] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const prevPathname = useRef(pathname);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (!isMounted) return;
    if (pathname !== prevPathname.current) {
      setIsVisible(false);
      const timeout = setTimeout(() => {
        prevPathname.current = pathname;
        setIsVisible(true);
      }, 150);
      return () => clearTimeout(timeout);
    }
  }, [pathname, isMounted]);

  return (
    <div
      className="flex-1 flex flex-col"
      style={{
        opacity: isMounted ? (isVisible ? 1 : 0) : 1,
        transition: isMounted ? 'opacity 200ms ease-out' : 'none',
      }}
    >
      {children}
    </div>
  );
}

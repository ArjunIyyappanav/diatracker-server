'use client';

import Link from "next/link";
import { HeartPulse, LogOut, Menu, X } from "lucide-react";
import { useSession, signOut } from "next-auth/react";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Button } from "./ui/button";

export default function Header() {
  const { data: session } = useSession();
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-2 z-50 mx-3 md:mx-6 rounded-2xl glass-strong shadow-[0_4px_20px_hsl(var(--glass-shadow))]">
      <div className="flex h-14 items-center justify-between px-4 md:px-6">
        <Link href={session ? "/dashboard" : "/"} className="flex items-center gap-2.5 hover:opacity-80 transition-opacity">
          <div className="bg-primary/90 p-1.5 rounded-xl shadow-sm">
            <HeartPulse className="h-5 w-5 text-primary-foreground" />
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="font-heading text-lg font-semibold tracking-tight text-foreground">
              DiaTracker Insights
            </span>
            <span className="text-[10px] font-medium text-muted-foreground select-none">
              v1.0
            </span>
          </div>
        </Link>

        {/* Center nav links — desktop */}
        {!session && (
          <nav className="hidden md:flex items-center gap-6">
            <Link href="/features" className={`text-sm font-medium transition-colors hover:text-primary ${pathname === '/features' ? 'text-primary' : 'text-muted-foreground'}`}>
              Features
            </Link>
            <Link href="/information" className={`text-sm font-medium transition-colors hover:text-primary ${pathname === '/information' ? 'text-primary' : 'text-muted-foreground'}`}>
              Information
            </Link>
            <Link href="/about" className={`text-sm font-medium transition-colors hover:text-primary ${pathname === '/about' ? 'text-primary' : 'text-muted-foreground'}`}>
              About
            </Link>
            <Link href="/register" className={`text-sm font-medium transition-colors hover:text-primary ${pathname === '/register' ? 'text-primary' : 'text-muted-foreground'}`}>
              Get Started
            </Link>
          </nav>
        )}

        {/* Desktop auth buttons & Partnership Logos */}
        <div className="hidden md:flex items-center gap-5">
          {/* Partnership Logos */}
          <div className="flex items-center gap-3 pr-2">
            <img src="/icmr.png" alt="ICMR Logo" className="h-6 object-contain select-none" />
            <div className="h-4 w-[1px] bg-border/60" />
            <img src="/vit.png" alt="VIT Logo" className="h-6 w-6 object-contain select-none" />
          </div>

          {session ? (
            <>
              <span className="text-sm text-muted-foreground">
                Welcome, <span className="font-medium text-foreground">{session.user.name}</span>
              </span>
              <Button asChild variant="ghost" size="sm">
                <Link href="/dashboard">Dashboard</Link>
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => signOut({ callbackUrl: '/' })}
              >
                <LogOut className="h-4 w-4 mr-2" />
                Sign Out
              </Button>
            </>
          ) : (
            <>
              <Button asChild variant="ghost" size="sm">
                <Link href="/login">Sign In</Link>
              </Button>
              <Button asChild size="sm">
                <Link href="/register">Register</Link>
              </Button>
            </>
          )}
        </div>

        {/* Hamburger — mobile only */}
        <button
          className="md:hidden p-2 rounded-lg hover:bg-muted transition-colors"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-label="Toggle menu"
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile dropdown menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-white/20 animate-fade-in">
          <nav className="flex flex-col px-4 py-3 gap-1">
            {session ? (
              <>
                <Link href="/dashboard" onClick={() => setMobileMenuOpen(false)} className={`px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${pathname === '/dashboard' ? 'text-primary bg-primary/5' : 'text-foreground hover:bg-muted'}`}>
                  Dashboard
                </Link>
                <button
                  onClick={() => { setMobileMenuOpen(false); signOut({ callbackUrl: '/' }); }}
                  className="px-3 py-2.5 rounded-lg text-sm font-medium text-foreground hover:bg-muted flex items-center gap-2 w-full text-left"
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <Link href="/features" onClick={() => setMobileMenuOpen(false)} className={`px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${pathname === '/features' ? 'text-primary bg-primary/5' : 'text-foreground hover:bg-muted'}`}>
                  Features
                </Link>
                <Link href="/information" onClick={() => setMobileMenuOpen(false)} className={`px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${pathname === '/information' ? 'text-primary bg-primary/5' : 'text-foreground hover:bg-muted'}`}>
                  Information
                </Link>
                <Link href="/about" onClick={() => setMobileMenuOpen(false)} className={`px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${pathname === '/about' ? 'text-primary bg-primary/5' : 'text-foreground hover:bg-muted'}`}>
                  About
                </Link>
                <div className="border-t border-border/30 my-2" />
                <Link href="/login" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2.5 rounded-lg text-sm font-medium text-foreground hover:bg-muted">
                  Sign In
                </Link>
                <Link href="/register" onClick={() => setMobileMenuOpen(false)} className="px-3 py-2.5 rounded-lg text-sm font-medium text-primary hover:bg-primary/5">
                  Register
                </Link>
              </>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}

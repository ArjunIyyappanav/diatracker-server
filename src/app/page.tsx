'use client';

import { Button } from "@/components/ui/button";
import { useEffect, useRef, useState } from "react";
import { ClipboardList, SearchCheck, MessageSquareText, ArrowRight, Activity, Heart } from "lucide-react";
import Link from "next/link";
import Header from "@/components/header";
import TextType from "@/components/ui/text-type";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";

const useScrollReveal = (threshold = 0.15) => {
  const ref = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { setIsVisible(true); obs.unobserve(el); } },
      { threshold }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold]);

  return { ref, isVisible };
};

const GlassCard = ({
  children,
  className = "",
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) => {
  const { ref, isVisible } = useScrollReveal(0.1);
  return (
    <div
      ref={ref}
      style={{ animationDelay: `${delay}ms` }}
      className={`glass rounded-2xl shadow-[0_2px_16px_hsl(var(--glass-shadow))] hover:shadow-[0_8px_30px_hsl(var(--glass-shadow))] transition-all duration-500 ease-out opacity-0 ${isVisible ? "animate-slide-up" : ""} ${className}`}
    >
      {children}
    </div>
  );
};

const Index = () => {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === 'authenticated') {
      router.replace('/dashboard');
    }
  }, [status, router]);

  // Prevent flash of hero page while checking auth or redirecting
  if (status === 'loading' || status === 'authenticated') {
    return (
      <div className="fixed inset-0 z-50 bg-background flex flex-col items-center justify-center overflow-hidden">
        {/* Rich background gradient blobs identical to the landing page */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
          <div className="absolute top-[5%] right-[0%] w-[600px] h-[600px] rounded-full bg-blue-300/25 blur-[110px] animate-float-1" />
          <div className="absolute bottom-[5%] left-[-5%] w-[550px] h-[550px] rounded-full bg-sky-300/20 blur-[100px] animate-float-2" />
          <div className="absolute top-[30%] left-[20%] w-[500px] h-[500px] rounded-full bg-blue-400/15 blur-[95px] animate-float-3" />
        </div>

        {/* Center column container, relative z-10 */}
        <div className="relative z-10 flex flex-col items-center justify-center text-center px-4 space-y-12 animate-fade-up">
          {/* Custom pulsing medical Heart loader with centered ECG */}
          <div className="relative flex items-center justify-center">
            <style>{`
              @keyframes heartbeat {
                0%, 100% { transform: scale(1); filter: drop-shadow(0 0 10px rgba(var(--primary), 0.15)); }
                20% { transform: scale(1.18); filter: drop-shadow(0 0 22px rgba(var(--primary), 0.4)); }
                40% { transform: scale(1.08); filter: drop-shadow(0 0 14px rgba(var(--primary), 0.2)); }
                60% { transform: scale(1.28); filter: drop-shadow(0 0 30px rgba(var(--primary), 0.5)); }
              }
              .animate-heartbeat {
                animation: heartbeat 1.2s cubic-bezier(0.25, 0.8, 0.25, 1) infinite;
              }
            `}</style>

            {/* Glowing backdrop circle */}
            <div className="absolute w-24 h-24 bg-primary/10 rounded-full blur-2xl animate-pulse" />

            {/* Heart shape with centered ECG Activity line */}
            <div className="relative flex items-center justify-center animate-heartbeat">
              <Heart className="h-20 w-20 text-primary fill-primary/10 stroke-[1.5]" />
              <Activity className="h-7 w-7 text-primary absolute stroke-[2.5]" />
            </div>
          </div>

          {/* Branded titles */}
          <h3 className="text-3xl md:text-4xl font-extrabold text-foreground font-heading tracking-tight">
            DiaTracker Insights
          </h3>

          {/* Static Partnership Branding Logos - Placed BELOW the loader and title */}
          <div className="w-full max-w-xs pt-8 border-t border-border/40 flex flex-col items-center space-y-4">
            <div className="flex items-center gap-6 justify-center">
              <img src="/icmr.png" alt="ICMR Logo" className="h-10 object-contain select-none" />
              <div className="h-6 w-[1.5px] bg-border/60" />
              <img src="/vit.png" alt="VIT Logo" className="h-10 w-10 object-contain select-none" />
            </div>
            <span className="text-[11px] uppercase font-bold text-muted-foreground/80 tracking-widest leading-none">
              Co-developed by ICMR-NIE and VIT
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-[100dvh] flex flex-col bg-background overflow-hidden">
      <Header />
      <main className="flex-1 relative overflow-hidden">
        {/* Background blobs */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-[5%] right-[0%] w-[500px] h-[500px] rounded-full bg-blue-300/25 blur-[100px] animate-float-1" />
          <div className="absolute bottom-[0%] left-[-5%] w-[450px] h-[450px] rounded-full bg-sky-300/20 blur-[100px] animate-float-2" />
          <div className="absolute top-[30%] left-[25%] w-[400px] h-[400px] rounded-full bg-blue-400/15 blur-[90px] animate-float-3" />
          <div className="absolute top-[60%] right-[15%] w-[350px] h-[350px] rounded-full bg-indigo-300/15 blur-[80px] animate-float-1" style={{ animationDelay: '5s' }} />
        </div>

        {/* ═══ MOBILE LAYOUT ═══ */}
        <section className="md:hidden h-full flex flex-col mesh-gradient relative px-5 pt-16 pb-5">
          {/* Top: Hero content */}
          <div className="relative z-10 flex flex-col gap-4 max-w-[400px] mx-auto w-full">
            <h1 className="text-2xl font-bold tracking-tight text-foreground font-heading leading-tight min-h-[64px]">
              <TextType
                texts={[
                  "Unlock Insights into Diabetes Management",
                  "Identify Barriers to Better Control",
                  "Take Control of Your Health Today",
                ]}
                typingSpeed={70}
                deletingSpeed={40}
                pauseDuration={2000}
                className="text-2xl font-bold tracking-tight text-foreground font-heading leading-tight"
              />
            </h1>
            <p className="text-muted-foreground text-sm leading-relaxed">
              Our questionnaire identifies factors impacting your diabetes control — so you can overcome therapeutic inertia.
            </p>

            <div className="flex flex-col gap-2">
              <Button asChild size="lg" className="bg-primary hover:bg-primary/90 text-primary-foreground py-5 text-sm font-semibold rounded-xl shadow-[0_4px_20px_hsl(217_71%_45%/0.25)] transition-all duration-300 group w-full">
                <Link href="/login">
                  Start Your Journey
                  <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
                </Link>
              </Button>
              <Link href="/information" className="text-xs text-muted-foreground hover:text-primary transition-colors font-medium text-center">
                Learn More &rarr;
              </Link>
            </div>
          </div>

          {/* Middle: Feature cards — centered in the space between button and footer */}
          <div className="relative z-10 flex-1 flex items-center py-4 max-w-[400px] mx-auto w-full">
            <div className="grid gap-2.5 w-full">
              {[
                { icon: ClipboardList, title: "Comprehensive Questionnaire", desc: "Answer questions covering all aspects of your diabetes care journey." },
                { icon: SearchCheck, title: "Identify Inertia Factors", desc: "Our clinical engine analyzes responses to pinpoint key barriers." },
                { icon: MessageSquareText, title: "Personalized Recommendations", desc: "Receive actionable advice to improve your diabetes management." },
              ].map((item) => (
                <div key={item.title} className="glass rounded-xl p-3.5 flex items-center gap-3">
                  <div className="bg-primary/10 p-2.5 rounded-lg shrink-0">
                    <item.icon className="w-4 h-4 text-primary" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground text-sm">{item.title}</h3>
                    <p className="text-muted-foreground text-xs leading-snug">{item.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Bottom: Copyright pinned */}
          <p className="relative z-10 text-center text-[10px] text-muted-foreground/60 leading-normal">
            &copy; {new Date().getFullYear()} DiaTracker Insights. All rights reserved.
            <br />
            Co-developed by ICMR-NIE and VIT
          </p>
        </section>

        {/* ═══ DESKTOP LAYOUT ═══ */}
        <section className="hidden md:flex w-full h-full items-center mesh-gradient relative">
          <div className="container px-6 relative z-10">
            <div className="grid gap-8 lg:grid-cols-[1fr_400px] lg:gap-12 xl:grid-cols-[1fr_600px] w-full">
              <div
                className="flex flex-col justify-center space-y-6 animate-fade-in"
              >
                <div className="space-y-4">
                  <h1 className="text-5xl xl:text-6xl font-bold tracking-tight text-foreground min-h-[160px] xl:min-h-[200px] flex items-start font-heading">
                    <TextType
                      texts={[
                        "Unlock Insights into Diabetes Management",
                        "Identify Barriers to Better Control",
                        "Take Control of Your Health Today",
                      ]}
                      typingSpeed={80}
                      deletingSpeed={50}
                      pauseDuration={2000}
                      className="text-5xl xl:text-6xl font-bold tracking-tight text-foreground font-heading"
                    />
                  </h1>
                  <p className="max-w-[600px] text-muted-foreground text-lg leading-relaxed">
                    Our questionnaire helps identify patient, provider, and healthcare-related factors impacting uncontrolled Diabetes Mellitus — so you can overcome therapeutic inertia.
                  </p>
                </div>

                <div className="flex flex-col items-start gap-2 pt-2">
                  <Button asChild size="lg" className="bg-primary hover:bg-primary/90 text-primary-foreground px-8 py-6 text-base font-semibold rounded-2xl shadow-[0_4px_20px_hsl(217_71%_45%/0.25)] hover:shadow-[0_6px_28px_hsl(217_71%_45%/0.35)] transition-all duration-300 group">
                    <Link href="/login">
                      Start Your Journey
                      <ArrowRight className="ml-2 h-5 w-5 transition-transform group-hover:translate-x-1" />
                    </Link>
                  </Button>
                  <Link href="/information" className="text-sm text-muted-foreground hover:text-primary transition-colors font-medium pl-1">
                    Learn More &rarr;
                  </Link>
                </div>
              </div>

              <div className="flex items-center justify-center">
                <div className="grid gap-4 w-full">
                  {[
                    { icon: ClipboardList, title: "Comprehensive Questionnaire", desc: "Answer a series of questions to cover all aspects of your diabetes care journey.", delay: 100 },
                    { icon: SearchCheck, title: "Identify Inertia Factors", desc: "Our proprietary clinical assessment engine analyzes your responses to pinpoint key barriers.", delay: 200 },
                    { icon: MessageSquareText, title: "Personalized Recommendations", desc: "Receive actionable advice to improve your diabetes management and adherence.", delay: 300 },
                  ].map((item) => (
                    <GlassCard key={item.title} delay={item.delay}>
                      <div className="p-5 flex items-start gap-4">
                        <div className="bg-primary/10 p-3 rounded-xl shrink-0">
                          <item.icon className="w-5 h-5 text-primary" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-foreground mb-1">{item.title}</h3>
                          <p className="text-muted-foreground text-sm leading-relaxed">{item.desc}</p>
                        </div>
                      </div>
                    </GlassCard>
                  ))}
                </div>
              </div>
            </div>
          </div>
          <p className="absolute bottom-3 left-0 right-0 text-center text-xs text-muted-foreground/60 z-10 leading-normal">
            &copy; {new Date().getFullYear()} DiaTracker Insights. All rights reserved.
            <br />
            Co-developed by ICMR-NIE and VIT
          </p>
        </section>
      </main>
    </div>
  );
};

export default Index;

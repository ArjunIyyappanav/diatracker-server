'use client';

import { useEffect, useState } from 'react';
import Header from "@/components/header";
import { 
  Users, 
  FileText, 
  ShieldAlert, 
  HeartPulse, 
  Activity, 
  Lock, 
  ArrowRight,
  TrendingUp,
  Brain,
  Stethoscope
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

// Smooth counting animation component
function AnimatedCounter({ 
  target, 
  duration = 2000, 
  prefix = "", 
  suffix = "" 
}: { 
  target: number; 
  duration?: number; 
  prefix?: string; 
  suffix?: string; 
}) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let start = 0;
    const end = target;
    if (start === end) return;

    const totalMiliseconds = duration;
    const startTime = performance.now();

    let animationFrameId: number;

    const updateCount = (currentTime: number) => {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / totalMiliseconds, 1);
      
      // Easing function: easeOutQuad
      const easeProgress = progress * (2 - progress);
      
      const currentCount = Math.floor(easeProgress * (end - start) + start);
      setCount(currentCount);

      if (progress < 1) {
        animationFrameId = requestAnimationFrame(updateCount);
      }
    };

    animationFrameId = requestAnimationFrame(updateCount);

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [target, duration]);

  return <span>{prefix}{count.toLocaleString()}{suffix}</span>;
}

export default function AboutPage() {
  const [stats, setStats] = useState({ activeUsers: 0, reportsGenerated: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchStats() {
      try {
        const res = await fetch('/api/stats');
        if (res.ok) {
          const data = await res.json();
          if (data.success && data.stats) {
            setStats({
              activeUsers: data.stats.activeUsers,
              reportsGenerated: data.stats.reportsGenerated
            });
          }
        }
      } catch (err) {
        console.error('Failed to fetch statistics:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchStats();
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-background mesh-gradient relative">
      {/* Decorative Floating Blobs */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute top-[10%] left-[-5%] w-[500px] h-[500px] rounded-full bg-blue-300/20 blur-[120px] animate-float-1" />
        <div className="absolute bottom-[5%] right-[-5%] w-[450px] h-[450px] rounded-full bg-sky-300/20 blur-[100px] animate-float-2" />
        <div className="absolute top-[50%] left-[25%] w-[400px] h-[400px] rounded-full bg-indigo-300/15 blur-[90px] animate-float-3" />
      </div>

      <Header />

      <main className="flex-1 w-full relative z-10 container px-4 md:px-6 py-12 md:py-16">
        <div className="max-w-5xl mx-auto space-y-20">
          
          {/* Hero Section */}
          <div className="text-center space-y-6">
            <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl md:text-6xl font-heading leading-tight max-w-4xl mx-auto">
              Empowering Better Diabetes Outcomes Through Science
            </h1>
            <p className="text-muted-foreground text-lg md:text-xl max-w-3xl mx-auto leading-relaxed">
              DiaTracker Insights is a clinically-grounded decision support platform designed to identify, analyze, and systematically overcome <strong>therapeutic inertia</strong> in diabetes care.
            </p>
          </div>

          {/* Animated Statistics Section */}
          <div className="flex flex-col sm:flex-row justify-center items-stretch gap-6 max-w-3xl mx-auto w-full py-4 relative z-10">
            
            {/* Stat Card 1: Active Users */}
            <div className="glass-strong p-8 rounded-3xl relative overflow-hidden group hover:scale-[1.02] transition-all duration-300 border border-white/10 shadow-[0_8px_30px_rgb(0,0,0,0.04)] w-full sm:w-1/2">
              <div className="absolute top-0 right-0 w-24 h-24 bg-blue-500/5 rounded-full blur-xl group-hover:bg-blue-500/10 transition-all duration-300 pointer-events-none" />
              <div className="font-heading text-6xl md:text-7xl font-extrabold tracking-tight text-primary select-none mb-4">
                {!loading ? (
                  <AnimatedCounter target={stats.activeUsers} suffix="+" />
                ) : (
                  <span>---</span>
                )}
              </div>
              <h3 className="font-bold text-foreground text-base mb-1">Active Engaged Users</h3>
              <p className="text-muted-foreground text-xs leading-relaxed">
                Patients actively analyzing compliance barriers and working towards therapeutic success.
              </p>
            </div>

            {/* Stat Card 2: Reports Generated */}
            <div className="glass-strong p-8 rounded-3xl relative overflow-hidden group hover:scale-[1.02] transition-all duration-300 border border-white/10 shadow-[0_8px_30px_rgb(0,0,0,0.04)] w-full sm:w-1/2">
              <div className="absolute top-0 right-0 w-24 h-24 bg-teal-500/5 rounded-full blur-xl group-hover:bg-teal-500/10 transition-all duration-300 pointer-events-none" />
              <div className="font-heading text-6xl md:text-7xl font-extrabold tracking-tight text-primary select-none mb-4">
                {!loading ? (
                  <AnimatedCounter target={stats.reportsGenerated} suffix="+" />
                ) : (
                  <span>---</span>
                )}
              </div>
              <h3 className="font-bold text-foreground text-base mb-1">Reports Generated</h3>
              <p className="text-muted-foreground text-xs leading-relaxed">
                Evidence-based evaluations generated to highlight clinic, lifestyle, and systemic barriers.
              </p>
            </div>

          </div>

          {/* Understading Therapeutic Inertia (Scientific Background) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center pt-8">
            <div className="space-y-6">
              <h2 className="text-3xl font-bold tracking-tight font-heading text-foreground">
                What is Therapeutic Inertia?
              </h2>
              <p className="text-muted-foreground leading-relaxed">
                In diabetes management, <strong>therapeutic inertia</strong> is defined as the delay or failure to initiate or intensify clinical treatment when a patient is not meeting their recommended glycemic targets.
              </p>
              <p className="text-muted-foreground leading-relaxed">
                This inertia is not due to a single problem, but rather stems from a web of overlapping barriers: patient adherence issues, physician resource constraints, and healthcare facility limitations.
              </p>
            </div>

            <div className="glass-strong p-8 rounded-3xl border border-white/10 space-y-6 shadow-lg relative">
              <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full blur-2xl pointer-events-none" />
              <h3 className="font-bold text-xl font-heading text-primary flex items-center gap-2">
                <Brain className="h-5 w-5" />
                The DiaTracker Solution
              </h3>
              
              <ul className="space-y-4">
                <li className="flex gap-3">
                  <div className="bg-primary/10 p-1 rounded-lg h-fit mt-0.5">
                    <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-sm text-foreground">Multi-Dimensional Analysis</h4>
                    <p className="text-muted-foreground text-xs leading-relaxed">Systematically segregates factors into patient, provider, and system levels to isolate primary barriers.</p>
                  </div>
                </li>
                <li className="flex gap-3">
                  <div className="bg-primary/10 p-1 rounded-lg h-fit mt-0.5">
                    <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-sm text-foreground">Empowering Communication</h4>
                    <p className="text-muted-foreground text-xs leading-relaxed">Equips patients with scientifically backed discussion guides, so clinic consultations are short, constructive, and impactful.</p>
                  </div>
                </li>
                <li className="flex gap-3">
                  <div className="bg-primary/10 p-1 rounded-lg h-fit mt-0.5">
                    <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                  </div>
                  <div>
                    <h4 className="font-semibold text-sm text-foreground">Actionable Guidance</h4>
                    <p className="text-muted-foreground text-xs leading-relaxed">Provides clear, structured recommendations to optimize clinical follow-ups, lifestyle choices, and medication management.</p>
                  </div>
                </li>
              </ul>
            </div>
          </div>

          {/* Project Pillars / Framework */}
          <div className="space-y-8 pt-8">
            <div className="text-center space-y-2">
              <h2 className="text-3xl font-bold tracking-tight font-heading">Developed with Clinical Excellence</h2>
              <p className="text-muted-foreground max-w-xl mx-auto text-sm">Our platform's foundation rests on three vital design principles.</p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              <div className="glass-strong p-6.5 rounded-2xl border border-white/5 space-y-3">
                <div className="bg-primary/10 p-2.5 rounded-xl w-fit">
                  <Stethoscope className="w-5 h-5 text-primary" />
                </div>
                <h3 className="font-semibold text-base font-heading">Evidence-Based Medicine</h3>
                <p className="text-muted-foreground text-xs leading-relaxed">
                  Our logical algorithms are structured in accordance with established clinical standards, supporting accurate and personalized decision-making.
                </p>
              </div>

              <div className="glass-strong p-6.5 rounded-2xl border border-white/5 space-y-3">
                <div className="bg-primary/10 p-2.5 rounded-xl w-fit">
                  <Lock className="w-5 h-5 text-primary" />
                </div>
                <h3 className="font-semibold text-base font-heading">Anonymity & Privacy First</h3>
                <p className="text-muted-foreground text-xs leading-relaxed">
                  We secure sensitive health markers. Patient reports are bound to unique, sparse identifiers, guaranteeing that search parameters and demographics remain completely private.
                </p>
              </div>

              <div className="glass-strong p-6.5 rounded-2xl border border-white/5 space-y-3">
                <div className="bg-primary/10 p-2.5 rounded-xl w-fit">
                  <HeartPulse className="w-5 h-5 text-primary" />
                </div>
                <h3 className="font-semibold text-base font-heading">Designed for Everyday Use</h3>
                <p className="text-muted-foreground text-xs leading-relaxed">
                  A simple, beautiful layout that operates fast. It is optimized to look pristine on mobile phones and tablets, allowing easy use on-the-go or during a clinical consult.
                </p>
              </div>

            </div>
          </div>

          {/* CTA Footer Section */}
          <div className="glass-strong rounded-3xl p-8 md:p-12 border border-white/10 text-center relative overflow-hidden shadow-2xl">
            <div className="absolute top-[-20%] left-[-10%] w-[350px] h-[350px] rounded-full bg-primary/10 blur-[80px]" />
            <div className="absolute bottom-[-20%] right-[-10%] w-[350px] h-[350px] rounded-full bg-blue-500/10 blur-[80px]" />
            
            <div className="relative z-10 max-w-2xl mx-auto space-y-6">
              <h2 className="text-3xl font-bold font-heading">
                Take the Next Step In Diabetes Management
              </h2>
              <p className="text-muted-foreground leading-relaxed text-sm">
                Join our community of clinicians and patients diagnosing therapeutic limits, breaking through treatment barriers, and building a healthier path forward.
              </p>
              <div className="pt-2 flex flex-col sm:flex-row justify-center gap-4">
                <Button asChild size="lg" className="px-8 py-6 rounded-2xl group text-base font-semibold">
                  <Link href="/register">
                    Create a Free Account
                    <ArrowRight className="ml-2 h-5 w-5 transition-transform group-hover:translate-x-1" />
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline" className="px-8 py-6 rounded-2xl text-base font-semibold border-white/10 hover:bg-white/5">
                  <Link href="/features">
                    Explore Platform Features
                  </Link>
                </Button>
              </div>
            </div>
          </div>

        </div>
      </main>
    </div>
  );
}

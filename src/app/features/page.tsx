'use client';

import Header from "@/components/header";
import {
  ClipboardCheck, Brain, BarChart3, MessageCircle,
  FileDown, ShieldCheck, Zap, Lock, Sparkles,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";

const features = [
  {
    icon: Brain,
    title: "Clinical Intelligence Engine",
    desc: "Powered by a proprietary, evidence-based algorithm designed with clinical researchers to deliver accurate, personalized assessments.",
  },
  {
    icon: ClipboardCheck,
    title: "Guided Assessment",
    desc: "A structured, step-by-step questionnaire that takes just minutes to complete — covering all dimensions of diabetes management.",
  },
  {
    icon: BarChart3,
    title: "Visual Health Dashboard",
    desc: "Understand your results instantly with intuitive charts, score breakdowns, and a comprehensive risk overview.",
  },
  {
    icon: Sparkles,
    title: "Personalized Action Plan",
    desc: "Receive tailored, prioritized recommendations you can discuss with your healthcare provider at your next visit.",
  },
  {
    icon: MessageCircle,
    title: "Interactive AI Assistant",
    desc: "Have questions about your report? Our built-in assistant helps you understand every aspect of your results clearly and simply.",
  },
  {
    icon: FileDown,
    title: "Shareable PDF Reports",
    desc: "Export a professionally formatted report to share with your doctor, complete with visual summaries and recommendations.",
  },
  {
    icon: Lock,
    title: "Enterprise-Grade Security",
    desc: "Your health data is protected with industry-standard encryption, anonymized storage, and strict access controls.",
  },
  {
    icon: ShieldCheck,
    title: "Clinically Validated",
    desc: "Developed in alignment with national clinical guidelines to ensure accuracy, reliability, and clinical relevance.",
  },
  {
    icon: Zap,
    title: "Instant Results",
    desc: "No waiting period. Your personalized assessment and recommendations are generated the moment you submit.",
  },
];

export default function FeaturesPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background mesh-gradient relative">
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute top-[5%] right-[0%] w-[500px] h-[500px] rounded-full bg-blue-300/25 blur-[100px] animate-float-1" />
        <div className="absolute bottom-[0%] left-[-5%] w-[450px] h-[450px] rounded-full bg-sky-300/20 blur-[100px] animate-float-2" />
        <div className="absolute top-[40%] left-[25%] w-[400px] h-[400px] rounded-full bg-blue-400/15 blur-[90px] animate-float-3" />
        <div className="absolute top-[70%] right-[15%] w-[350px] h-[350px] rounded-full bg-indigo-300/15 blur-[80px] animate-float-1" style={{ animationDelay: '5s' }} />
      </div>
      <Header />
      <main className="flex-1 w-full relative z-10">
        {/* Hero */}
        <div className="w-full py-16 md:py-20 relative overflow-hidden">
          <div className="container px-4 md:px-6 relative z-10">
            <div className="max-w-3xl mx-auto text-center space-y-4">
              <p className="text-primary font-semibold text-sm tracking-wider uppercase">What we offer</p>
              <h1 className="text-4xl font-bold tracking-tight sm:text-5xl font-heading">
                Built for better diabetes outcomes
              </h1>
              <p className="text-muted-foreground text-lg max-w-2xl mx-auto leading-relaxed">
                A comprehensive platform that helps patients and providers identify the barriers to effective diabetes management — and take action.
              </p>
            </div>
          </div>
        </div>

        {/* Features Grid */}
        <div className="container px-4 md:px-6 py-16">
          <div className="max-w-6xl mx-auto">
            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {features.map((feature) => (
                <div key={feature.title} className="group space-y-4">
                  <div className="bg-primary/10 p-3 rounded-2xl w-fit group-hover:bg-primary/15 transition-colors duration-300">
                    <feature.icon className="w-6 h-6 text-primary" />
                  </div>
                  <h3 className="font-semibold text-foreground text-lg font-heading">{feature.title}</h3>
                  <p className="text-muted-foreground text-sm leading-relaxed">{feature.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* CTA Section */}
        <div className="w-full py-16 border-t border-border">
          <div className="container px-4 md:px-6">
            <div className="max-w-2xl mx-auto text-center space-y-6">
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl font-heading">
                Ready to take control?
              </h2>
              <p className="text-muted-foreground leading-relaxed">
                Join patients and providers who are using DiaTracker Insights to identify and overcome barriers to better diabetes management.
              </p>
              <Button asChild size="lg" className="px-8 py-6 text-base font-semibold rounded-2xl group">
                <Link href="/register">
                  Get Started Free
                  <ArrowRight className="ml-2 h-5 w-5 transition-transform group-hover:translate-x-1" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

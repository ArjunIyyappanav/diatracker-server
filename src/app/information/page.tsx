'use client';

import Header from "@/components/header";
import {
  Users, Stethoscope, Building2,
  ScanSearch, Activity, BookOpen, List,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

export default function InformationPage() {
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
        <div className="container px-4 md:px-6 py-12 md:py-16">
          <div className="max-w-4xl mx-auto space-y-10">
            {/* Page Header */}
            <div className="text-center space-y-3">
              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl font-heading">
                Important Information
              </h1>
              <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                Review the scope, definitions, and key terms before using the assessment tool.
              </p>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              {/* Scope */}
              <Card className="glass border-0 shadow-[0_2px_16px_hsl(var(--glass-shadow))]">
                <CardContent className="p-6 space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="bg-primary/10 p-2.5 rounded-xl">
                      <ScanSearch className="w-5 h-5 text-primary" />
                    </div>
                    <h3 className="font-semibold text-lg text-foreground">Questionnaire Scope</h3>
                  </div>
                  <p className="text-foreground/80 leading-relaxed">
                    This questionnaire is for individuals living with <strong className="text-foreground">Diabetes Mellitus</strong> who have
                    uncontrolled blood sugar levels, and aims to understand the inherent factors associated
                    with it.
                  </p>
                  <div className="bg-muted/50 rounded-xl p-4 border border-primary/10">
                    <p className="text-foreground font-medium text-sm mb-1">Applies to Diabetic individuals who have:</p>
                    <p className="text-foreground/80 text-sm">
                      <strong className="text-foreground">&apos;NO&apos;</strong> significant end-organ damage like heart disease, kidney failure, eye and neurological problems.
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Uncontrolled Diabetes */}
              <Card className="glass border-0 shadow-[0_2px_16px_hsl(var(--glass-shadow))]">
                <CardContent className="p-6 space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="bg-primary/10 p-2.5 rounded-xl">
                      <Activity className="w-5 h-5 text-primary" />
                    </div>
                    <h3 className="font-semibold text-lg text-foreground">Uncontrolled Diabetes Mellitus</h3>
                  </div>
                  <p className="text-foreground/80 mb-2">When blood glucose values are in any of the following ranges:</p>
                  <div className="space-y-2">
                    {[
                      { label: "Fasting Blood Sugar (FBS):", value: "> 125 mg/dl" },
                      { label: "Post-Prandial Blood Sugar:", value: "> 180 mg/dl" },
                      { label: "Random Blood Sugar (RBS):", value: "> 180 mg/dl" },
                      { label: "HbA1C (<65 years):", value: "> 7.0%" },
                      { label: "HbA1C (>65 years):", value: "> 7.5%" },
                    ].map((item) => (
                      <div key={item.label} className="flex justify-between items-center p-2.5 rounded-xl bg-muted/40">
                        <span className="text-foreground/80 text-sm">{item.label}</span>
                        <span className="font-semibold text-primary text-sm">{item.value}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Therapeutic Inertia */}
              <Card className="glass border-0 shadow-[0_2px_16px_hsl(var(--glass-shadow))]">
                <CardContent className="p-6 space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="bg-primary/10 p-2.5 rounded-xl">
                      <BookOpen className="w-5 h-5 text-primary" />
                    </div>
                    <h3 className="font-semibold text-lg text-foreground">Therapeutic Inertia</h3>
                  </div>
                  <p className="text-foreground/80 leading-relaxed">
                    The failure to obtain satisfactory blood sugar control among individuals with Diabetes Mellitus. It can arise from patient-related, provider-related, or healthcare system-related factors.
                  </p>
                </CardContent>
              </Card>

              {/* Abbreviations */}
              <Card className="glass border-0 shadow-[0_2px_16px_hsl(var(--glass-shadow))]">
                <CardContent className="p-6 space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="bg-primary/10 p-2.5 rounded-xl">
                      <List className="w-5 h-5 text-primary" />
                    </div>
                    <h3 className="font-semibold text-lg text-foreground">Key Abbreviations</h3>
                  </div>
                  <div className="space-y-3">
                    {[
                      { icon: Users, abbr: "PaRTI", full: "Patient-related Therapeutic Inertia", desc: "Factors originating from the patient — adherence, fears, lifestyle choices." },
                      { icon: Stethoscope, abbr: "ProTI", full: "Provider-related Therapeutic Inertia", desc: "Factors related to the healthcare provider — treatment decisions, follow-up advice." },
                      { icon: Building2, abbr: "HcTI", full: "Healthcare-related Therapeutic Inertia", desc: "Systemic factors — facility resources, medication supply, financial access." },
                    ].map((item) => (
                      <div key={item.abbr} className="flex items-start gap-4 p-3 rounded-xl bg-muted/40 border border-primary/5">
                        <div className="bg-primary/10 p-2.5 rounded-xl mt-0.5">
                          <item.icon className="w-4 h-4 text-primary" />
                        </div>
                        <div>
                          <div className="font-semibold text-foreground text-sm">{item.abbr} — {item.full}</div>
                          <div className="text-xs text-muted-foreground mt-0.5">{item.desc}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>

          </div>
        </div>
      </main>
    </div>
  );
}

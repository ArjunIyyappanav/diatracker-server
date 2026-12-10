'use client';

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Users, Stethoscope, Building2,
  ScanSearch, Activity, BookOpen, List, ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import Header from "@/components/header";

const DisclaimerPage = () => {
  const [agreed, setAgreed] = useState(false);
  const router = useRouter();

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      <main className="flex-1 w-full pt-20">
        <div className="container px-4 md:px-6 py-10 md:py-14">
          <div className="max-w-4xl mx-auto space-y-8">
            {/* Page Header */}
            <div className="text-center space-y-3">
              <div className="inline-flex items-center gap-2 bg-primary/10 text-primary text-sm font-medium px-4 py-1.5 rounded-full">
                <ShieldCheck className="w-4 h-4" />
                Required Reading
              </div>
              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl text-foreground font-heading">
                Important Information
              </h1>
              <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                Please review the scope and definitions below before proceeding to the questionnaire.
              </p>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              {/* Scope Card */}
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

              {/* Uncontrolled Diabetes Definition */}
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

              {/* Therapeutic Inertia Definition */}
              <Card className="glass border-0 shadow-[0_2px_16px_hsl(var(--glass-shadow))]">
                <CardContent className="p-6 space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="bg-primary/10 p-2.5 rounded-xl">
                      <BookOpen className="w-5 h-5 text-primary" />
                    </div>
                    <h3 className="font-semibold text-lg text-foreground">Therapeutic Inertia</h3>
                  </div>
                  <p className="text-foreground/80 leading-relaxed">
                    The failure to obtain satisfactory blood sugar control among individuals with Diabetes Mellitus.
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
                      { icon: Users, abbr: "PaRTI", full: "Patient-related Therapeutic Inertia" },
                      { icon: Stethoscope, abbr: "ProTI", full: "Provider-related Therapeutic Inertia" },
                      { icon: Building2, abbr: "HcTI", full: "Healthcare-related Therapeutic Inertia" },
                    ].map((item) => (
                      <div key={item.abbr} className="flex items-center gap-4 p-3 rounded-xl bg-muted/40 border border-primary/5">
                        <div className="bg-primary/10 p-2.5 rounded-xl">
                          <item.icon className="w-4 h-4 text-primary" />
                        </div>
                        <div>
                          <div className="font-semibold text-foreground text-sm">{item.abbr}</div>
                          <div className="text-xs text-muted-foreground">{item.full}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Agreement Section */}
            <Card className="border-2 border-primary/20 shadow-lg">
              <CardContent className="p-6 space-y-5">
                <label className="flex items-start gap-3 cursor-pointer group">
                  <input
                    type="checkbox"
                    checked={agreed}
                    onChange={(e) => setAgreed(e.target.checked)}
                    className="mt-1 h-5 w-5 rounded border-2 border-primary/40 text-primary focus:ring-primary/30 accent-primary cursor-pointer"
                  />
                  <span className="text-foreground leading-relaxed group-hover:text-foreground/80 transition-colors">
                    I have read and understood all the information above. I confirm that I meet the criteria described and wish to proceed with the questionnaire.
                  </span>
                </label>

                <Button
                  size="lg"
                  disabled={!agreed}
                  onClick={() => router.push('/questionnaire')}
                  className="w-full py-6 text-base font-semibold rounded-2xl shadow-[0_4px_20px_hsl(217_71%_45%/0.25)] hover:shadow-[0_6px_28px_hsl(217_71%_45%/0.35)] transition-all duration-300 disabled:opacity-40 disabled:shadow-none"
                >
                  Begin Questionnaire
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
};

export default DisclaimerPage;

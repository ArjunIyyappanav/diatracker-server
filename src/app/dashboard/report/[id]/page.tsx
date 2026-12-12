'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Header from '@/components/header';
import { ResultsDisplay } from '@/components/results-display';
import { Loader2, ArrowLeft, Activity, Heart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { calculateInertiaScores } from '@/lib/decision-tree';
import type { WearableStepStats, WearableStepsApiResponse } from '@/lib/wearable-types';

interface Report {
  id: string;
  patientId: string;
  formData: any;
  report: {
    summary: string;
    recommendations: string;
  };
  bmi: number;
  bmiCategory: string;
  inertiaFactors: {
    patientRelated: string[];
    providerRelated: string[];
    healthcareRelated: string[];
  };
  createdAt: string;
}

export default function ReportViewPage() {
  const params = useParams();
  const router = useRouter();
  const [report, setReport] = useState<Report | null>(null);
  const [wearableSteps, setWearableSteps] = useState<WearableStepStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchReports = async () => {
      try {
        const response = await fetch('/api/reports');
        if (!response.ok) {
          if (response.status === 401) {
            router.push('/login');
            return;
          }
          throw new Error('Failed to fetch reports');
        }
        const data = await response.json();
        if (data.success) {
          const found = data.reports.find((r: Report) => r.id === params.id);
          if (found) {
            setReport(found);
            // Fetch wearable steps strictly matched to this report's member
            const memberName = found.formData?.q1a_name;
            if (memberName) {
              try {
                const stepsRes = await fetch(
                  `/api/health/steps?member=${encodeURIComponent(memberName)}`
                );
                if (stepsRes.ok) {
                  const stepsData: WearableStepsApiResponse = await stepsRes.json();
                  if (stepsData.success && stepsData.stats?.hasWearableData) {
                    setWearableSteps(stepsData.stats);
                  }
                }
              } catch {
                // Non-blocking: report still displays without wearable section
              }
            }
          } else {
            setError('Report not found');
          }
        } else {
          throw new Error(data.error || 'Failed to fetch reports');
        }
      } catch (err: any) {
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    };

    fetchReports();
  }, [params.id, router]);

  if (isLoading) {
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

  if (error || !report) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Header />
        <main className="flex-1 w-full pt-20">
          <div className="container px-4 md:px-6 py-8 max-w-3xl mx-auto text-center space-y-4">
            <p className="text-red-500 text-lg">{error || 'Report not found'}</p>
            <Link href="/dashboard">
              <Button variant="outline">
                <ArrowLeft className="mr-2 h-4 w-4" /> Back to Dashboard
              </Button>
            </Link>
          </div>
        </main>
      </div>
    );
  }

  // Build the results object that ResultsDisplay expects
  const scores = calculateInertiaScores(report.inertiaFactors);
  const resultsForDisplay = {
    summary: report.report.summary,
    recommendations: report.report.recommendations,
    inertiaFactors: report.inertiaFactors,
    visualData: {
      bmi: report.bmi,
      bmiCategory: report.bmiCategory,
      scores,
      patientName: report.formData.q1a_name || 'Patient',
      age: parseInt(report.formData.q1b_age) || 0,
      diabetesDuration: report.formData.q2b_duration || '',
    },
    createdAt: report.createdAt,
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      <main className="flex-1 w-full pt-20">
        <div className="container px-4 md:px-6 py-8 md:py-12 max-w-3xl mx-auto">
          <Link href="/dashboard" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors mb-6">
            <ArrowLeft className="h-4 w-4" /> Back to Dashboard
          </Link>
          <ResultsDisplay
            results={resultsForDisplay}
            formData={report.formData}
            wearableSteps={wearableSteps}
            showStartOver={false}
          />
        </div>
      </main>
    </div>
  );
}

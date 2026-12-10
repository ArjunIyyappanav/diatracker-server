'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Header from '@/components/header';
import { WearableStepsCard } from '@/components/wearable-steps-card';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { FileText, PlayCircle, ArrowRight, Loader2, CalendarDays, Activity, ChevronRight, Clock, ChevronDown, Heart } from 'lucide-react';
import { format } from 'date-fns';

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

function normalizeName(name: string): string {
  if (!name) return 'patient';
  return name.trim().toLowerCase().replace(/\s+/g, ' ');
}

function formatPatientName(name: string): string {
  if (!name) return 'Patient';
  return name
    .trim()
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

export default function DashboardPage() {
  const router = useRouter();
  const [reports, setReports] = useState<Report[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedPatientKey, setSelectedPatientKey] = useState<string>('all');

  const patientsList = useMemo(() => {
    const list: { key: string; name: string; count: number }[] = [];
    const counts: Record<string, number> = {};
    const names: Record<string, string> = {};

    reports.forEach((report) => {
      const rawName = report.formData?.q1a_name || 'Patient';
      const key = normalizeName(rawName);
      counts[key] = (counts[key] || 0) + 1;
      if (!names[key]) {
        names[key] = formatPatientName(rawName);
      }
    });

    Object.keys(counts).forEach((key) => {
      list.push({
        key,
        name: names[key],
        count: counts[key],
      });
    });

    // Sort patient list alphabetically by name
    return list.sort((a, b) => a.name.localeCompare(b.name));
  }, [reports]);

  const filteredReports = useMemo(() => {
    if (selectedPatientKey === 'all') {
      return reports;
    }
    return reports.filter((report) => normalizeName(report.formData?.q1a_name || 'Patient') === selectedPatientKey);
  }, [reports, selectedPatientKey]);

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
          setReports(data.reports);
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
  }, [router]);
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

  return (
    <div className="min-h-screen flex flex-col bg-background overflow-x-hidden w-full">
      <Header />
      <main className="flex-1 w-full pt-20">
        <div className="container px-4 md:px-6 py-8 md:py-12 max-w-4xl mx-auto space-y-8">

          {/* Header Section */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl text-foreground font-heading">
                Your Dashboard
              </h1>
              <p className="text-muted-foreground mt-2">
                Manage your assessments and view your reports.
              </p>
            </div>
            <Link href="/disclaimer">
              <Button size="lg" className="bg-primary hover:bg-primary/90 text-primary-foreground px-6 py-6 text-base font-semibold rounded-2xl shadow-[0_4px_20px_hsl(217_71%_45%/0.3)] hover:shadow-[0_6px_28px_hsl(217_71%_45%/0.4)] transition-all duration-300 group ring-2 ring-primary/20">
                <PlayCircle className="mr-2 h-5 w-5 transition-transform group-hover:scale-110" />
                Start New Questionnaire
                <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Button>
            </Link>
          </div>

          {/* Wearable Step Activity & Member Linking */}
          <WearableStepsCard
            patientsList={patientsList}
            selectedPatientKey={selectedPatientKey}
          />

          {isLoading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : error ? (
            <Card className="border-red-200 bg-red-50">
              <CardContent className="p-6 text-red-600">
                Error loading reports: {error}
              </CardContent>
            </Card>
          ) : reports.length === 0 ? (
            <Card className="glass border-0 shadow-[0_2px_16px_hsl(var(--glass-shadow))]">
              <CardContent className="flex flex-col items-center justify-center p-12 text-center space-y-4">
                <div className="bg-primary/10 p-4 rounded-full">
                  <Activity className="h-12 w-12 text-primary" />
                </div>
                <h3 className="text-xl font-semibold">No assessments yet</h3>
                <p className="text-muted-foreground max-w-md">
                  You haven&apos;t completed any questionnaires yet. Start your first assessment to receive personalized insights and recommendations.
                </p>
                <Link href="/disclaimer">
                  <Button className="mt-4" variant="outline">
                    Begin Assessment <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-6">
              <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold text-foreground flex items-center gap-2 font-heading">
                    <FileText className="h-5 w-5 text-primary" />
                    Previous Reports
                    <span className="text-sm font-normal text-muted-foreground">({reports.length})</span>
                  </h2>
                </div>

                {/* Patient filter pills */}
                {patientsList.length > 0 && (
                  <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none flex-wrap">
                    <button
                      onClick={() => setSelectedPatientKey('all')}
                      className={`px-4 py-2 text-xs md:text-sm font-semibold rounded-full border transition-all duration-200 shrink-0 select-none ${selectedPatientKey === 'all'
                        ? 'bg-primary border-primary text-primary-foreground shadow-md font-bold'
                        : 'bg-muted/30 border-border/60 hover:bg-muted/60 text-muted-foreground'
                        }`}
                    >
                      All ({reports.length})
                    </button>
                    {patientsList.map((patient) => (
                      <button
                        key={patient.key}
                        onClick={() => setSelectedPatientKey(patient.key)}
                        className={`px-4 py-2 text-xs md:text-sm font-semibold rounded-full border transition-all duration-200 shrink-0 select-none ${selectedPatientKey === patient.key
                          ? 'bg-primary border-primary text-primary-foreground shadow-md font-bold'
                          : 'bg-muted/30 border-border/60 hover:bg-muted/60 text-muted-foreground'
                          }`}
                      >
                        {patient.name} ({patient.count})
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Reports list in original card format */}
              <div className="grid gap-3">
                {filteredReports.map((report, index) => {
                  const patientName = formatPatientName(report.formData?.q1a_name);

                  return (
                    <Link key={report.id} href={`/dashboard/report/${report.id}`}>
                      <Card className="glass border-0 shadow-[0_2px_12px_hsl(var(--glass-shadow))] hover:shadow-[0_4px_20px_hsl(var(--glass-shadow))] transition-all duration-300 cursor-pointer group hover:scale-[1.01]">
                        <CardContent className="p-4 md:p-5">
                          <div className="flex items-center gap-4">
                            <div className="shrink-0 w-10 h-10 md:w-11 md:h-11 rounded-xl bg-primary/10 flex items-center justify-center">
                              <FileText className="h-4 w-4 md:h-5 md:w-5 text-primary" />
                            </div>

                            <div className="flex-1 min-w-0 space-y-1 text-left">
                              <div className="flex items-center gap-2 flex-wrap">
                                <h3 className="font-semibold text-foreground text-sm md:text-base">
                                  {format(new Date(report.createdAt), 'PPP')}
                                </h3>
                                {index === 0 && selectedPatientKey === 'all' && (
                                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-primary/10 text-primary shrink-0">
                                    LATEST
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
                                <span className="flex items-center gap-1">
                                  <Clock className="h-3 w-3" />
                                  {format(new Date(report.createdAt), 'p')}
                                </span>
                                <span>•</span>
                                <span><strong>{patientName}</strong></span>
                              </div>
                            </div>

                            <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:text-primary transition-colors shrink-0" />
                          </div>
                        </CardContent>
                      </Card>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

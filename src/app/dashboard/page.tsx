'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Header from '@/components/header';
import { WearableStepsCard } from '@/components/wearable-steps-card';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  FileText,
  PlayCircle,
  ArrowRight,
  Loader2,
  Activity,
  ChevronRight,
  Clock,
  Heart,
  Stethoscope,
  Building2,
  ShieldAlert,
  AlertTriangle,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { format } from 'date-fns';
import { calculateInertiaScores } from '@/lib/decision-tree';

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

function getOverallRiskMeta(totalScore: number) {
  const pct = totalScore / 30;
  if (pct <= 0.17) {
    return {
      label: 'Minimal',
      badgeClass: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
      textClass: 'text-emerald-600',
      barClass: 'bg-emerald-500',
    };
  }
  if (pct <= 0.4) {
    return {
      label: 'Moderate',
      badgeClass: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-950/50 dark:text-yellow-300',
      textClass: 'text-yellow-600',
      barClass: 'bg-yellow-400',
    };
  }
  if (pct <= 0.67) {
    return {
      label: 'Significant',
      badgeClass: 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300',
      textClass: 'text-amber-500',
      barClass: 'bg-amber-500',
    };
  }
  return {
    label: 'Critical',
    badgeClass: 'bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-300',
    textClass: 'text-red-500',
    barClass: 'bg-red-500',
  };
}

function getDomainSeverity(score: number, maxScore: number) {
  const pct = score / maxScore;
  if (pct <= 0.25) return { label: 'Low', barClass: 'bg-emerald-500', textClass: 'text-emerald-600' };
  if (pct <= 0.5) return { label: 'Moderate', barClass: 'bg-yellow-400', textClass: 'text-yellow-600' };
  if (pct <= 0.75) return { label: 'High', barClass: 'bg-amber-500', textClass: 'text-amber-500' };
  return { label: 'Critical', barClass: 'bg-red-500', textClass: 'text-red-500' };
}

export default function DashboardPage() {
  const router = useRouter();
  const [reports, setReports] = useState<Report[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedPatientKey, setSelectedPatientKey] = useState<string>('all');
  const [visibleLines, setVisibleLines] = useState({
    paRTI: true,
    proTI: true,
    hcTI: true,
    totalScore: true,
  });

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

    return list.sort((a, b) => a.name.localeCompare(b.name));
  }, [reports]);

  const filteredReports = useMemo(() => {
    if (selectedPatientKey === 'all') {
      return reports;
    }
    return reports.filter(
      (report) => normalizeName(report.formData?.q1a_name || 'Patient') === selectedPatientKey
    );
  }, [reports, selectedPatientKey]);

  const scoreAnalytics = useMemo(() => {
    if (filteredReports.length === 0) return null;

    const latestReport = filteredReports[0];
    const latestScores = calculateInertiaScores(latestReport.inertiaFactors);

    let totalScoreDiff = 0;
    if (filteredReports.length > 1) {
      const prevScores = calculateInertiaScores(filteredReports[1].inertiaFactors);
      totalScoreDiff = latestScores.total - prevScores.total;
    }

    let highestRiskFactor = 'Balanced / Minimal Barriers';
    let insightMessage =
      'No major therapeutic inertia barriers were detected in the latest assessment. Keep following your current routine and regular check-ups.';

    if (latestScores.total > 0) {
      const paRTIPercent = latestScores.paRTI / 15;
      const proTIPercent = latestScores.proTI / 15;
      const hcTIPercent = latestScores.hcTI / 10;
      const maxPercent = Math.max(paRTIPercent, proTIPercent, hcTIPercent);

      if (maxPercent === paRTIPercent) {
        highestRiskFactor = 'Patient Barriers (PaRTI)';
        insightMessage =
          'Patient-related barriers are currently the highest relative risk factor. Open the full report for specific lifestyle, adherence, and support recommendations.';
      } else if (maxPercent === proTIPercent) {
        highestRiskFactor = 'Provider Barriers (ProTI)';
        insightMessage =
          'Provider-related barriers are the highest relative risk factor. Review the full report for screening and treatment adjustment points to discuss at your next visit.';
      } else {
        highestRiskFactor = 'Healthcare System Barriers (HcTI)';
        insightMessage =
          'System-level barriers are the highest relative risk factor. Focus on medicine continuity, backup labs, and affordable care options outlined in your report.';
      }
    }

    const chartData = [...filteredReports].reverse().map((report) => {
      const scores = calculateInertiaScores(report.inertiaFactors);
      return {
        date: format(new Date(report.createdAt), 'MMM dd'),
        bmi: Number(report.bmi),
        bmiCategory: report.bmiCategory,
        paRTI: scores.paRTI,
        proTI: scores.proTI,
        hcTI: scores.hcTI,
        totalScore: scores.total,
      };
    });

    return {
      latestReport,
      latestScores,
      totalScoreDiff,
      highestRiskFactor,
      insightMessage,
      chartData,
    };
  }, [filteredReports]);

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

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-background border border-border p-3 rounded-lg shadow-md text-xs space-y-1">
          <p className="font-semibold text-foreground">{label}</p>
          {payload.map((entry: any) => {
            const value = entry.value;
            const dataKey = entry.dataKey;
            let category = '';
            if (dataKey === 'totalScore') {
              category = getOverallRiskMeta(value).label;
            } else if (dataKey === 'paRTI' || dataKey === 'proTI') {
              category = getDomainSeverity(value, 15).label;
            } else if (dataKey === 'hcTI') {
              category = getDomainSeverity(value, 10).label;
            } else if (dataKey === 'bmi') {
              category = data.bmiCategory || '';
            }
            return (
              <p key={dataKey} style={{ color: entry.color }} className="font-medium">
                {entry.name || dataKey}: <span className="font-bold">{value}</span>{' '}
                {category ? `(${category})` : ''}
              </p>
            );
          })}
        </div>
      );
    }
    return null;
  };

  if (isLoading) {
    return (
      <div className="fixed inset-0 z-50 bg-background flex flex-col items-center justify-center overflow-hidden">
        <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
          <div className="absolute top-[5%] right-[0%] w-[600px] h-[600px] rounded-full bg-blue-300/25 blur-[110px] animate-float-1" />
          <div className="absolute bottom-[5%] left-[-5%] w-[550px] h-[550px] rounded-full bg-sky-300/20 blur-[100px] animate-float-2" />
          <div className="absolute top-[30%] left-[20%] w-[500px] h-[500px] rounded-full bg-blue-400/15 blur-[95px] animate-float-3" />
        </div>

        <div className="relative z-10 flex flex-col items-center justify-center text-center px-4 space-y-12 animate-fade-up">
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
            <div className="absolute w-24 h-24 bg-primary/10 rounded-full blur-2xl animate-pulse" />
            <div className="relative flex items-center justify-center animate-heartbeat">
              <Heart className="h-20 w-20 text-primary fill-primary/10 stroke-[1.5]" />
              <Activity className="h-7 w-7 text-primary absolute stroke-[2.5]" />
            </div>
          </div>

          <h3 className="text-3xl md:text-4xl font-extrabold text-foreground font-heading tracking-tight">
            DiaTracker Insights
          </h3>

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
        <div className="container px-4 md:px-6 py-8 md:py-12 max-w-6xl mx-auto space-y-8">

          {/* Header Section */}
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl text-foreground font-heading">
                Your Dashboard
              </h1>
              <p className="text-muted-foreground mt-2">
                Manage assessments, track therapeutic inertia scores, and view wearable step activity.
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

          {/* Member Filter Pills (filters Wearable Steps, Score KPIs, Charts & Reports) */}
          {patientsList.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none flex-wrap">
              <button
                onClick={() => setSelectedPatientKey('all')}
                className={`px-4 py-2 text-xs md:text-sm font-semibold rounded-full border transition-all duration-200 shrink-0 select-none ${
                  selectedPatientKey === 'all'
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
                  className={`px-4 py-2 text-xs md:text-sm font-semibold rounded-full border transition-all duration-200 shrink-0 select-none ${
                    selectedPatientKey === patient.key
                      ? 'bg-primary border-primary text-primary-foreground shadow-md font-bold'
                      : 'bg-muted/30 border-border/60 hover:bg-muted/60 text-muted-foreground'
                  }`}
                >
                  {patient.name} ({patient.count})
                </button>
              ))}
            </div>
          )}

          {/* Wearable Step Activity & Member Linking */}
          <WearableStepsCard
            patientsList={patientsList}
            selectedPatientKey={selectedPatientKey}
          />

          {error ? (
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
                  You haven&apos;t completed any questionnaires yet. Start your first assessment to receive personalized insights, inertia scores, and recommendations.
                </p>
                <Link href="/disclaimer">
                  <Button className="mt-4" variant="outline">
                    Begin Assessment <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-8">
              {/* ── Therapeutic Inertia KPI Score Cards (imported from ICMR_project) ── */}
              {scoreAnalytics && (() => {
                const { latestReport, latestScores, totalScoreDiff, highestRiskFactor, insightMessage, chartData } = scoreAnalytics;
                const paMeta = getDomainSeverity(latestScores.paRTI, 15);
                const proMeta = getDomainSeverity(latestScores.proTI, 15);
                const hcMeta = getDomainSeverity(latestScores.hcTI, 10);
                const overallMeta = getOverallRiskMeta(latestScores.total);

                const kpis = [
                  {
                    label: 'BMI',
                    pct: 0,
                    raw: `${latestReport.bmi}`,
                    severity: latestReport.bmiCategory,
                    icon: Heart,
                    color: 'text-rose-500',
                    bg: 'bg-rose-500/10',
                    textClass:
                      latestReport.bmiCategory === 'Normal'
                        ? 'text-emerald-600'
                        : latestReport.bmiCategory === 'Overweight'
                        ? 'text-yellow-600'
                        : 'text-red-500',
                    barClass:
                      latestReport.bmiCategory === 'Normal'
                        ? 'bg-emerald-500'
                        : latestReport.bmiCategory === 'Overweight'
                        ? 'bg-amber-400'
                        : 'bg-red-500',
                  },
                  {
                    label: 'Patient (PaRTI)',
                    pct: Math.min(latestScores.paRTI / 15, 1),
                    raw: `${latestScores.paRTI} / 15`,
                    severity: paMeta.label,
                    icon: Activity,
                    color: 'text-blue-500',
                    bg: 'bg-blue-500/10',
                    textClass: paMeta.textClass,
                    barClass: paMeta.barClass,
                  },
                  {
                    label: 'Provider (ProTI)',
                    pct: Math.min(latestScores.proTI / 15, 1),
                    raw: `${latestScores.proTI} / 15`,
                    severity: proMeta.label,
                    icon: Stethoscope,
                    color: 'text-emerald-500',
                    bg: 'bg-emerald-500/10',
                    textClass: proMeta.textClass,
                    barClass: proMeta.barClass,
                  },
                  {
                    label: 'System (HcTI)',
                    pct: Math.min(latestScores.hcTI / 10, 1),
                    raw: `${latestScores.hcTI} / 10`,
                    severity: hcMeta.label,
                    icon: Building2,
                    color: 'text-amber-500',
                    bg: 'bg-amber-500/10',
                    textClass: hcMeta.textClass,
                    barClass: hcMeta.barClass,
                  },
                  {
                    label: 'Overall Risk',
                    pct: Math.min(latestScores.total / 30, 1),
                    raw: `${latestScores.total} / 30`,
                    severity: overallMeta.label,
                    icon: ShieldAlert,
                    color: 'text-primary',
                    bg: 'bg-primary/10',
                    textClass: overallMeta.textClass,
                    barClass: overallMeta.barClass,
                  },
                ];

                return (
                  <>
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                      {kpis.map((kpi) => (
                        <Card
                          key={kpi.label}
                          className={`glass border-0 shadow-[0_2px_12px_hsl(var(--glass-shadow))] ${
                            kpi.label === 'Overall Risk' ? 'col-span-2 md:col-span-1' : ''
                          }`}
                        >
                          <CardContent className="p-4 space-y-2">
                            <div className="flex items-center gap-2">
                              <div className={`rounded-md p-1.5 ${kpi.bg} shrink-0`}>
                                <kpi.icon className={`h-3.5 w-3.5 ${kpi.color}`} />
                              </div>
                              <p className="text-xs text-muted-foreground font-medium truncate">
                                {kpi.label}
                              </p>
                            </div>
                            <div className="flex items-baseline justify-between gap-1">
                              <p className={`text-lg font-bold leading-tight ${kpi.textClass}`}>
                                {kpi.severity}
                              </p>
                              <span className="text-xs font-semibold text-muted-foreground">
                                {kpi.raw}
                              </span>
                            </div>
                            {kpi.label !== 'BMI' && (
                              <div className="w-full bg-muted/40 rounded-full h-1.5">
                                <div
                                  className={`h-1.5 rounded-full transition-all ${kpi.barClass}`}
                                  style={{ width: `${Math.max(kpi.pct * 100, 3)}%` }}
                                />
                              </div>
                            )}
                          </CardContent>
                        </Card>
                      ))}
                    </div>

                    {/* ── Primary Clinical Insight Banner ── */}
                    <Card className="glass border-0 shadow-[0_2px_16px_hsl(var(--glass-shadow))]">
                      <CardContent className="p-5 flex flex-col sm:flex-row items-start sm:items-center gap-4">
                        <div className="rounded-lg p-2.5 bg-primary/10 shrink-0">
                          <AlertTriangle className="h-5 w-5 text-primary" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="text-xs font-semibold text-primary uppercase tracking-wide">
                              Primary Clinical Insight
                            </p>
                            {filteredReports.length > 1 && (
                              <span
                                className={`text-xs inline-flex items-center font-medium ${
                                  totalScoreDiff < 0
                                    ? 'text-emerald-600'
                                    : totalScoreDiff > 0
                                    ? 'text-red-500'
                                    : 'text-muted-foreground'
                                }`}
                              >
                                {totalScoreDiff < 0 ? (
                                  <>
                                    <TrendingDown className="h-3 w-3 mr-1" />
                                    {Math.abs(totalScoreDiff)} pt improvement
                                  </>
                                ) : totalScoreDiff > 0 ? (
                                  <>
                                    <TrendingUp className="h-3 w-3 mr-1" />
                                    +{totalScoreDiff} pt increase
                                  </>
                                ) : (
                                  'No score change'
                                )}
                              </span>
                            )}
                          </div>
                          <p className="font-semibold text-foreground">{highestRiskFactor}</p>
                          <p className="text-sm text-muted-foreground mt-0.5">{insightMessage}</p>
                        </div>
                        <Link href={`/dashboard/report/${latestReport.id}`} className="shrink-0 w-full sm:w-auto">
                          <Button variant="secondary" size="sm" className="w-full sm:w-auto">
                            <FileText className="mr-2 h-4 w-4" /> Full Report
                          </Button>
                        </Link>
                      </CardContent>
                    </Card>

                    {/* ── BMI & Inertia Score Trends Charts ── */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <Card className="glass border-0 shadow-[0_2px_16px_hsl(var(--glass-shadow))] min-w-0 w-full">
                        <CardHeader className="pb-2">
                          <CardTitle className="text-base flex items-center gap-2">
                            <Heart className="h-4 w-4 text-rose-500" /> BMI Trends
                          </CardTitle>
                          <CardDescription className="text-xs">
                            Body Mass Index over assessments
                          </CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="h-[240px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                              <LineChart data={chartData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                                <XAxis dataKey="date" stroke="currentColor" fontSize={11} tickLine={false} axisLine={false} />
                                <YAxis stroke="currentColor" fontSize={11} tickLine={false} axisLine={false} domain={['dataMin - 2', 'dataMax + 2']} />
                                <Tooltip content={<CustomTooltip />} />
                                <Line
                                  type="monotone"
                                  name="BMI"
                                  dataKey="bmi"
                                  stroke="hsl(var(--primary))"
                                  strokeWidth={2.5}
                                  dot={{ r: 3, strokeWidth: 2 }}
                                  activeDot={{ r: 5, strokeWidth: 0 }}
                                />
                              </LineChart>
                            </ResponsiveContainer>
                          </div>
                        </CardContent>
                      </Card>

                      <Card className="glass border-0 shadow-[0_2px_16px_hsl(var(--glass-shadow))] min-w-0 w-full">
                        <CardHeader className="pb-2">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                              <CardTitle className="text-base flex items-center gap-2">
                                <Activity className="h-4 w-4 text-primary" /> Inertia Score Trends
                              </CardTitle>
                              <CardDescription className="text-xs mt-1">
                                Click to toggle score lines
                              </CardDescription>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {[
                                { key: 'paRTI' as const, label: 'PaRTI', color: '#3b82f6' },
                                { key: 'proTI' as const, label: 'ProTI', color: '#10b981' },
                                { key: 'hcTI' as const, label: 'HcTI', color: '#f59e0b' },
                                { key: 'totalScore' as const, label: 'Total', color: '#ef4444' },
                              ].map((item) => (
                                <button
                                  key={item.key}
                                  onClick={() =>
                                    setVisibleLines((prev) => ({
                                      ...prev,
                                      [item.key]: !prev[item.key],
                                    }))
                                  }
                                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border transition-all ${
                                    visibleLines[item.key]
                                      ? 'border-transparent shadow-sm'
                                      : 'border-border bg-transparent text-muted-foreground opacity-50'
                                  }`}
                                  style={
                                    visibleLines[item.key]
                                      ? { backgroundColor: item.color + '18', color: item.color }
                                      : {}
                                  }
                                >
                                  <span
                                    className="w-2 h-2 rounded-full"
                                    style={{
                                      backgroundColor: visibleLines[item.key]
                                        ? item.color
                                        : 'currentColor',
                                    }}
                                  />
                                  {item.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent>
                          <div className="h-[240px] w-full">
                            <ResponsiveContainer width="100%" height="100%">
                              <LineChart data={chartData} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                                <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                                <XAxis dataKey="date" stroke="currentColor" fontSize={11} tickLine={false} axisLine={false} />
                                <YAxis stroke="currentColor" fontSize={11} tickLine={false} axisLine={false} />
                                <Tooltip content={<CustomTooltip />} />
                                {visibleLines.paRTI && (
                                  <Line type="monotone" name="PaRTI" dataKey="paRTI" stroke="#3b82f6" strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} />
                                )}
                                {visibleLines.proTI && (
                                  <Line type="monotone" name="ProTI" dataKey="proTI" stroke="#10b981" strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} />
                                )}
                                {visibleLines.hcTI && (
                                  <Line type="monotone" name="HcTI" dataKey="hcTI" stroke="#f59e0b" strokeWidth={2} dot={{ r: 3 }} activeDot={{ r: 5 }} />
                                )}
                                {visibleLines.totalScore && (
                                  <Line type="monotone" name="Total" dataKey="totalScore" stroke="#ef4444" strokeWidth={2.5} strokeDasharray="5 5" dot={{ r: 3 }} activeDot={{ r: 5 }} />
                                )}
                              </LineChart>
                            </ResponsiveContainer>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  </>
                );
              })()}

              {/* Previous Reports List */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold text-foreground flex items-center gap-2 font-heading">
                    <FileText className="h-5 w-5 text-primary" />
                    Previous Reports
                    <span className="text-sm font-normal text-muted-foreground">
                      ({filteredReports.length})
                    </span>
                  </h2>
                </div>

                <div className="grid gap-3">
                  {filteredReports.map((report, index) => {
                    const patientName = formatPatientName(report.formData?.q1a_name);
                    const scores = calculateInertiaScores(report.inertiaFactors);
                    const riskMeta = getOverallRiskMeta(scores.total);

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
                                  {index === 0 && (
                                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-primary/10 text-primary shrink-0">
                                      LATEST
                                    </span>
                                  )}
                                  <span
                                    className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full shrink-0 ${riskMeta.badgeClass}`}
                                  >
                                    {riskMeta.label} • {scores.total}/30
                                  </span>
                                </div>
                                <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
                                  <span className="flex items-center gap-1">
                                    <Clock className="h-3 w-3" />
                                    {format(new Date(report.createdAt), 'p')}
                                  </span>
                                  <span>•</span>
                                  <span>
                                    <strong>{patientName}</strong>
                                  </span>
                                  <span>•</span>
                                  <span>
                                    PaRTI {scores.paRTI}/15 · ProTI {scores.proTI}/15 · HcTI {scores.hcTI}/10
                                  </span>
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
            </div>
          )}
        </div>
      </main>
    </div>
  );
}


"use client";

import { Download, RefreshCw, User, Stethoscope, Building2, Lightbulb, AlertCircle, CheckCircle2, ArrowRight, Volume2, Square, X, ZoomIn, Footprints, TrendingUp, CalendarDays, Activity } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { QuestionnaireData } from "@/lib/schema";
import { calculateInertiaScores, type InertiaScores } from "@/lib/decision-tree";
import type { WearableStepStats, WearableStepsApiResponse } from "@/lib/wearable-types";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "./ui/card";
import jsPDF from 'jspdf';
import { useRef, useState, useCallback, useEffect } from "react";
import { ReportChatbot } from "./report-chatbot";
import { Capacitor } from "@capacitor/core";

interface VisualData {
  bmi: number;
  bmiCategory: string;
  scores?: InertiaScores;
  patientName: string;
  age: number;
  diabetesDuration: string;
}

interface InertiaFactors {
  patientRelated: string[];
  providerRelated: string[];
  healthcareRelated: string[];
}

interface ResultsDisplayProps {
  results: {
    summary: string;
    recommendations: string;
    inertiaFactors?: InertiaFactors;
    visualData?: VisualData;
    createdAt?: string | Date;
  };
  formData: QuestionnaireData;
  wearableSteps?: WearableStepStats | null;
  showStartOver?: boolean;
}

const SOLUTION_MAP: Record<string, string> = {
  "Doesn't follow or partially follows a diet for Diabetes.": "Start with one small change at a time — reduce sugary foods and add more vegetables to each meal",
  "Doesn't walk or partially follows walking recommendations.": "Start with a 10-minute walk after one meal daily and gradually increase, or aim for 30 mins brisk walking per day",
  "Is unable to walk.": "Try chair exercises, stretching, or arm movements — ask your doctor or physiotherapist what activities are safe for you",
  "Doesn't take all Diabetes related medications regularly.": "Use phone alarms, pill boxes, or family reminders to help take medicines regularly",
  "Doesn't take insulin injections regularly.": "Ask your doctor whether insulin pens, smaller needles, or a simpler schedule could make injections easier",
  "Doesn't take medicines for other conditions regularly.": "Use a weekly pill organizer and set reminders to track all medications",
  "Has fear of side effects of Diabetes tablets.": "Discuss any side effects or worries with your doctor before stopping medicines — many issues can be managed safely",
  "Has fear of low blood sugars.": "Keep glucose tablets or sugary snacks nearby and discuss dose adjustments with your doctor if low sugars happen often",
  "Has fear of needles/injection.": "Modern insulin pens have very thin needles — ask your doctor about the least painful options available",
  "Believes fear contributes to non-adherence.": "Share your concerns openly with your doctor so together you can find a treatment plan that feels manageable",
  "Long duration of Diabetes is a reason for poor adherence.": "Focus on small sustainable habits — even modest improvements help over time",
  "Multiple associated illnesses are a reason for poor adherence.": "Ask whether your medication schedule can be simplified to better fit your daily routine",
  "Multiple medications are a reason for poor adherence.": "Ask whether combination medicines or fewer dosing times are possible",
  "Long-standing treatment is a reason for poor adherence.": "Although diabetes is a long-standing disease, it can be effectively controlled with a simplified and consistent medication routine",
  "Didn't follow provider's suggestion for lifestyle modification.": "Incorporate at least 30 minutes of brisk walking each day, for 5 days per week, to support blood sugar stability and general fitness",
  "Didn't follow provider's suggestion for good medication compliance.": "Take medicines at the same time each day, such as before or after meals",
  "Didn't follow provider's suggestion for treatment modifications.": "Discuss your concerns with your doctor at the next visit so adjustments can be made together",
  "Didn't follow provider's suggestion for frequent monitoring.": "Plan your next blood sugar or HbA1c test and set a reminder for the appointment",
  "Care provider did not discuss high or low blood sugar levels.": "Ask your doctor to explain what your blood sugar numbers mean and what levels to aim for",
  "Care provider did not advise on a strict Diabetes diet.": "Ask for simple diet guidance or a referral to a dietitian for a meal plan that suits your lifestyle",
  "Care provider did not advise on regular walking.": "Ask what type and amount of physical activity would be safe and helpful for you",
  "Care provider did not discuss treatment intensification for high blood sugars.": "Ask your doctor whether stronger or additional medicine is needed for better sugar control",
  "Care provider did not discuss treatment reduction for low blood sugars.": "Tell your doctor about any low blood sugar episodes so treatment can be adjusted safely",
  "Care provider discussed but did not intensify treatment due to risk of other complications.": "Ask your doctor to explain the risks, benefits, and alternative treatment options clearly",
  "Care provider suggested repeating blood sugar tests due to doubtful values.": "Get the repeat test done promptly for accurate treatment decisions",
  "Care provider did not motivate patient on diet, walking, and medication before modifying treatment.": "Ask your doctor for guidance on diet and exercise alongside medication changes",
  "Care provider did not suggest regular follow-ups before modifying treatment.": "Request follow-up appointments every 3 months to track your progress",
  "Provider did not increase strength of existing medication despite high blood sugar.": "Ask whether your current medication dose is enough to control your blood sugar safely",
  "Provider did not increase frequency of existing medication despite high blood sugar.": "Ask whether adjusting the timing or frequency of medicines may improve sugar control",
  "Provider did not add any new drug despite high blood sugar.": "Discuss whether adding or changing medication could help improve blood sugar control",
  "Provider did not decrease dose of medication despite low blood sugar episodes.": "Report low sugar episodes and ask whether your dose needs to be reduced",
  "Provider did not decrease frequency of medication despite low blood sugar episodes.": "Discuss reducing medication frequency to prevent recurring low sugar episodes",
  "Provider did not stop any medication despite low blood sugar episodes.": "Ask whether any medication should be stopped or changed to prevent low sugar",
  "Provider did not suggest annual HbA1C test.": "Request your doctor to prescribe the relevant investigation (HbA1c test), which gives your average blood sugar levels over the last 3 months",
  "Provider did not suggest annual Serum Lipid Profile.": "Request your doctor to prescribe the relevant investigation (Serum Lipid Profile), which helps assess your cholesterol levels and cardiovascular risk",
  "Provider did not suggest annual Kidney Function Test.": "Request your doctor to prescribe the relevant investigation (Kidney Function Test), which helps monitor your kidney health regularly",
  "Provider did not suggest annual Urine routine and Albumin test.": "Request your doctor to prescribe the relevant investigation (Urine routine and Albumin test), which helps check for early signs of diabetic kidney changes",
  "Provider did not suggest annual Eye examination.": "Request your doctor to prescribe the relevant investigation (annual Eye examination), which helps screen for early diabetic eye changes",
  "Provider did not suggest annual ECG.": "Request your doctor to prescribe the relevant investigation (ECG), which helps assess your cardiac health and functions",
  "Provider did not suggest annual Mono-filament test for neuropathy.": "Request your doctor to prescribe the relevant investigation (Mono-filament test for neuropathy), which helps detect early nerve involvement in your feet",
  "Facility is not equipped with required providers, labs, and pharmacy.": "As you feel the Facility is not equipped, Consider visiting a diabetes clinic with reliable lab, pharmacy, and specialist support",
  "Does not get prescribed medicine regularly from the facility.": "Try to keep a small backup supply of medicines and identify nearby alternate pharmacies",
  "Has faced an interruption in medication supply.": "Ask whether longer prescriptions or alternate brands are available to avoid interruptions",
  "Has faced an interruption in laboratory services.": "Identify a backup lab near you for uninterrupted testing",
  "Is unable to purchase medicines without financial constraints.": "Ask about lower-cost medicines, generic alternatives, insurance coverage, or assistance programs",
  "Discussed financial constraints with provider, but no alternate options were suggested.": "Ask about lower-cost treatment options, government programs, or social support services",
  "Has not discussed financial constraints with the care provider.": "Share any financial concerns with your doctor so affordable treatment options can be explored",
};

// ─── TTS Voice Setup ───
let cachedReportVoice: SpeechSynthesisVoice | null = null;
let reportVoicesLoaded = false;

function findIndianFemaleVoice(): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices();
  return voices.find(voice =>
    (voice.lang === 'en-IN' || voice.lang === 'hi-IN') &&
    (voice.name.toLowerCase().includes('female') ||
      voice.name.includes('Veena') ||
      voice.name.includes('Heera') ||
      voice.name.includes('Neerja') ||
      voice.name.includes('Aditi'))
  ) || voices.find(voice => voice.lang === 'en-IN' || voice.lang === 'hi-IN') || null;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  const loadVoices = () => {
    cachedReportVoice = findIndianFemaleVoice();
    reportVoicesLoaded = true;
  };
  window.speechSynthesis.onvoiceschanged = loadVoices;
  loadVoices();
}

function TTSReportButton({ text, label }: { text: string; label: string }) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const isNativeRef = useRef(false);

  useEffect(() => {
    import('@capacitor/core').then(({ Capacitor }) => {
      isNativeRef.current = Capacitor.isNativePlatform();
    }).catch(() => { });
    return () => {
      window.speechSynthesis?.cancel();
    };
  }, []);

  const stopSpeaking = useCallback(async () => {
    if (isNativeRef.current) {
      try {
        const { TextToSpeech } = await import('@capacitor-community/text-to-speech');
        await TextToSpeech.stop();
      } catch { }
    } else {
      window.speechSynthesis?.cancel();
    }
    setIsSpeaking(false);
  }, []);

  const toggle = useCallback(async () => {
    if (isSpeaking) {
      await stopSpeaking();
      return;
    }

    const cleanText = text.replace(/\*\*/g, '').replace(/\*/g, '').replace(/__/g, '').replace(/_/g, '').replace(/^#{1,6}\s+/gm, '').replace(/•/g, '').replace(/\n{2,}/g, '\n');

    if (isNativeRef.current) {
      try {
        const { TextToSpeech } = await import('@capacitor-community/text-to-speech');
        await TextToSpeech.stop();
        setIsSpeaking(true);
        await TextToSpeech.speak({ text: cleanText, lang: 'en-IN', rate: 1.0 });
        setIsSpeaking(false);
      } catch {
        setIsSpeaking(false);
      }
      return;
    }

    const utterance = new SpeechSynthesisUtterance(cleanText);
    utterance.lang = 'en-IN';
    utterance.rate = 1.0;

    if (!reportVoicesLoaded) {
      cachedReportVoice = findIndianFemaleVoice();
      reportVoicesLoaded = true;
    }
    if (cachedReportVoice) {
      utterance.voice = cachedReportVoice;
    }

    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    setIsSpeaking(true);
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  }, [text, isSpeaking, stopSpeaking]);

  return (
    <button
      type="button"
      onClick={toggle}
      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors focus:outline-none ${isSpeaking
        ? 'bg-red-100 text-red-700 hover:bg-red-200 dark:bg-red-900/30 dark:text-red-400'
        : 'bg-primary/10 text-primary hover:bg-primary/20'
        }`}
      title={isSpeaking ? 'Stop reading' : `Read ${label} aloud`}
    >
      {isSpeaking ? (
        <><Square className="h-3.5 w-3.5" /> Stop</>
      ) : (
        <><Volume2 className="h-3.5 w-3.5" /> Listen</>
      )}
    </button>
  );
}

// BMI Scale Component
function BMIScale({ bmi, bmiCategory }: { bmi: number; bmiCategory: string }) {
  const getPosition = () => {
    if (bmi < 15) return 0;
    if (bmi > 40) return 100;
    return ((bmi - 15) / 25) * 100;
  };

  const getCategoryColor = () => {
    switch (bmiCategory) {
      case 'Underweight': return 'text-blue-600';
      case 'Normal': return 'text-green-600';
      case 'Overweight': return 'text-yellow-600';
      case 'Obese': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex justify-between items-center">
        <h4 className="font-semibold text-sm">Body Mass Index (BMI)</h4>
        <span className={`font-bold text-lg ${getCategoryColor()}`}>{bmi} - {bmiCategory}</span>
      </div>
      <div className="relative h-6 rounded-full overflow-hidden bg-gray-100">
        <div className="absolute inset-0 flex">
          <div className="h-full bg-blue-400" style={{ width: '14%' }} />
          <div className="h-full bg-green-400" style={{ width: '26%' }} />
          <div className="h-full bg-yellow-400" style={{ width: '20%' }} />
          <div className="h-full bg-orange-400" style={{ width: '20%' }} />
          <div className="h-full bg-red-400" style={{ width: '20%' }} />
        </div>
        <div
          className="absolute top-0 w-1 h-full bg-gray-900 shadow-lg"
          style={{ left: `${getPosition()}%`, transform: 'translateX(-50%)' }}
        />
        <div
          className="absolute -top-1 w-3 h-3 bg-gray-900 rounded-full shadow-lg"
          style={{ left: `${getPosition()}%`, transform: 'translateX(-50%)' }}
        />
      </div>
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>15</span>
        <span>18.5</span>
        <span>25</span>
        <span>30</span>
        <span>35</span>
        <span>40</span>
      </div>
      <div className="flex justify-between text-xs">
        <span className="text-blue-600">Underweight</span>
        <span className="text-green-600">Normal</span>
        <span className="text-yellow-600">Overweight</span>
        <span className="text-red-600">Obese</span>
      </div>
    </div>
  );
}

// Score Gauge Component (imported from ICMR_project)
function ScoreGauge({ score, maxScore, label }: { score: number; maxScore: number; label: string }) {
  const percentage = Math.min((score / maxScore) * 100, 100);

  const getColor = () => {
    if (percentage <= 25) return { bar: 'bg-green-500', text: 'text-green-600', level: 'Low' };
    if (percentage <= 50) return { bar: 'bg-yellow-500', text: 'text-yellow-600', level: 'Moderate' };
    if (percentage <= 75) return { bar: 'bg-orange-500', text: 'text-orange-600', level: 'High' };
    return { bar: 'bg-red-500', text: 'text-red-600', level: 'Critical' };
  };

  const colors = getColor();

  return (
    <div className="space-y-2">
      <div className="flex justify-between items-center">
        <span className="text-sm font-medium">{label}</span>
        <span className={`text-sm font-bold ${colors.text}`}>{score} / {maxScore} ({colors.level})</span>
      </div>
      <div className="h-3 bg-gray-100 dark:bg-muted rounded-full overflow-hidden">
        <div
          className={`h-full ${colors.bar} rounded-full transition-all duration-500`}
          style={{ width: `${Math.max(percentage, score > 0 ? 4 : 0)}%` }}
        />
      </div>
    </div>
  );
}

// Overall Risk Meter SVG Component (imported from ICMR_project)
function RiskMeter({ totalScore }: { totalScore: number }) {
  const maxTotal = 30;
  const needleAngle = 180 + Math.min((totalScore / maxTotal) * 180, 180);

  const getSeverity = () => {
    if (totalScore <= 5) return { label: 'Minimal', color: 'text-green-600' };
    if (totalScore <= 12) return { label: 'Moderate', color: 'text-yellow-600' };
    if (totalScore <= 20) return { label: 'Significant', color: 'text-orange-600' };
    return { label: 'Critical', color: 'text-red-600' };
  };

  const severity = getSeverity();

  const describeArc = (cx: number, cy: number, r: number, startAngle: number, endAngle: number) => {
    const start = {
      x: cx + r * Math.cos((Math.PI * startAngle) / 180),
      y: cy + r * Math.sin((Math.PI * startAngle) / 180),
    };
    const end = {
      x: cx + r * Math.cos((Math.PI * endAngle) / 180),
      y: cy + r * Math.sin((Math.PI * endAngle) / 180),
    };
    const largeArcFlag = endAngle - startAngle <= 180 ? 0 : 1;
    return `M ${start.x} ${start.y} A ${r} ${r} 0 ${largeArcFlag} 1 ${end.x} ${end.y}`;
  };

  const cx = 100, cy = 90, r = 70;

  return (
    <div className="flex flex-col items-center space-y-2">
      <h4 className="font-semibold text-sm">Overall Assessment</h4>
      <svg width="200" height="120" viewBox="0 0 200 120">
        <path d={describeArc(cx, cy, r, 180, 210)} fill="none" stroke="#22c55e" strokeWidth="14" strokeLinecap="round" />
        <path d={describeArc(cx, cy, r, 210, 252)} fill="none" stroke="#eab308" strokeWidth="14" />
        <path d={describeArc(cx, cy, r, 252, 312)} fill="none" stroke="#f97316" strokeWidth="14" />
        <path d={describeArc(cx, cy, r, 312, 360)} fill="none" stroke="#ef4444" strokeWidth="14" strokeLinecap="round" />
        <line
          x1={cx}
          y1={cy}
          x2={cx + 55 * Math.cos((Math.PI * needleAngle) / 180)}
          y2={cy + 55 * Math.sin((Math.PI * needleAngle) / 180)}
          stroke="#1f2937"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <circle cx={cx} cy={cy} r="5" fill="#1f2937" />
      </svg>
      <div className={`text-lg font-bold ${severity.color}`}>{severity.label}</div>
      <div className="text-xs text-muted-foreground">Total Score: {totalScore} / 30</div>
    </div>
  );
}

export function ResultsDisplay({ results, formData, wearableSteps, showStartOver = true }: ResultsDisplayProps) {
  const visualsRef = useRef<HTMLDivElement>(null);
  const visualData = results.visualData;
  const computedScores: InertiaScores | undefined =
    visualData?.scores ??
    (results.inertiaFactors ? calculateInertiaScores(results.inertiaFactors) : undefined);
  const [activeImage, setActiveImage] = useState<{ src: string; alt: string } | null>(null);
  const [resolvedSteps, setResolvedSteps] = useState<WearableStepStats | null>(
    wearableSteps ?? null
  );

  // Sync prop updates and auto-fetch member-linked wearable steps when not passed explicitly
  useEffect(() => {
    if (wearableSteps !== undefined) {
      setResolvedSteps(wearableSteps);
      return;
    }
    const memberName = formData?.q1a_name?.trim();
    if (!memberName) return;

    let cancelled = false;
    fetch(`/api/health/steps?member=${encodeURIComponent(memberName)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: WearableStepsApiResponse | null) => {
        if (!cancelled && data?.success && data.stats?.hasWearableData) {
          setResolvedSteps(data.stats);
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [wearableSteps, formData?.q1a_name]);

  // Process recommendations to dynamically append "(refer to the image below)" at most once for eating and at most once for walking
  let hasAppendedWalk = false;
  let hasAppendedEat = false;

  const processedRecs = results.recommendations
    .split('\n')
    .map(line => {
      let updatedLine = line;
      const isWalk = /walk/i.test(line) && !/image below/i.test(line);
      const isEat = /(meal|diet|eating)/i.test(line) && !/image below/i.test(line);

      if (isWalk && !hasAppendedWalk) {
        updatedLine = line.trim() + ' (refer to the image below)';
        hasAppendedWalk = true;
      } else if (isEat && !hasAppendedEat) {
        updatedLine = line.trim() + ' (refer to the image below)';
        hasAppendedEat = true;
      }
      return updatedLine;
    })
    .join('\n');

  const loadImageAsBase64 = async (url: string): Promise<string> => {
    const response = await fetch(url);
    const blob = await response.blob();
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.readAsDataURL(blob);
    });
  };

  const handleExportPDF = async () => {
    try {
      const [icmrLogo, vitLogo, plateImg, walkImg] = await Promise.all([
        loadImageAsBase64('/icmr.png'),
        loadImageAsBase64('/vit.png'),
        loadImageAsBase64('/plate_image.png'),
        loadImageAsBase64('/walk_image.png'),
      ]);

      const reportDate = results.createdAt ? new Date(results.createdAt) : new Date();
      const reportId = Date.now().toString(36).toUpperCase();
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 20;
      const contentWidth = pageWidth - 2 * margin;
      const lineHeight = 6.5;
      const maxYPosition = pageHeight - 35;

      let yPosition = 0;

      const cleanMarkdown = (text: string) =>
        text.replace(/\*\*/g, '').replace(/\*/g, '').replace(/__/g, '').replace(/_/g, '').replace(/^#{1,6}\s+/gm, '').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');

      const addTextWithPagination = (text: string, fontSize: number, fontStyle: 'normal' | 'bold' | 'italic' = 'normal') => {
        pdf.setFontSize(fontSize);
        pdf.setFont('times', fontStyle);
        const lines = pdf.splitTextToSize(text, contentWidth);
        for (let i = 0; i < lines.length; i++) {
          if (yPosition > maxYPosition) {
            pdf.addPage();
            yPosition = 30;
          }
          pdf.text(lines[i], margin, yPosition);
          yPosition += lineHeight;
        }
      };

      const checkPageBreak = (spaceNeeded: number) => {
        if (yPosition + spaceNeeded > maxYPosition) {
          pdf.addPage();
          yPosition = 30;
        }
      };

      // ─── Branded Header Band (light gradient) ───
      const headerHeight = 40;
      const gradientSteps = 20;
      for (let s = 0; s < gradientSteps; s++) {
        const t = s / gradientSteps;
        const r = Math.round(219 + (245 - 219) * t);
        const g = Math.round(234 + (247 - 234) * t);
        const b = Math.round(254 + (255 - 254) * t);
        pdf.setFillColor(r, g, b);
        pdf.rect(0, (headerHeight / gradientSteps) * s, pageWidth, headerHeight / gradientSteps + 0.5, 'F');
      }

      // Bottom accent line
      pdf.setFillColor(59, 130, 246);
      pdf.rect(0, headerHeight, pageWidth, 0.8, 'F');
      pdf.setFillColor(147, 197, 253);
      pdf.rect(0, headerHeight + 0.8, pageWidth, 0.4, 'F');

      // App logo (rounded square with ECG)
      const logoX = margin;
      const logoY = 7;
      const logoSize = 22;
      pdf.setFillColor(37, 99, 235);
      pdf.roundedRect(logoX, logoY, logoSize, logoSize, 4, 4, 'F');
      const ecgY = logoY + logoSize / 2;
      pdf.setDrawColor(255, 255, 255);
      pdf.setLineWidth(1.0);
      pdf.line(logoX + 2, ecgY, logoX + 6, ecgY);
      pdf.line(logoX + 6, ecgY, logoX + 8, ecgY - 4);
      pdf.line(logoX + 8, ecgY - 4, logoX + 11, ecgY + 5);
      pdf.line(logoX + 11, ecgY + 5, logoX + 13, ecgY - 2);
      pdf.line(logoX + 13, ecgY - 2, logoX + 15, ecgY);
      pdf.line(logoX + 15, ecgY, logoX + 20, ecgY);

      // Title text
      pdf.setTextColor(29, 78, 216);
      pdf.setFontSize(20);
      pdf.setFont('helvetica', 'bold');
      const title = 'DiaTracker Insights';
      const titleX = logoX + logoSize + 8;
      pdf.text(title, titleX, 18);
      const titleWidth = pdf.getTextWidth(title);

      // Version number (small, near title)
      pdf.setFontSize(8.5);
      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(100, 116, 139);
      pdf.text('v1.0', titleX + titleWidth + 3, 18);
      pdf.setFontSize(9);
      pdf.setFont('helvetica', 'normal');
      pdf.setTextColor(55, 65, 81);
      pdf.text('Personalized Diabetes Assessment Report', logoX + logoSize + 8, 25);
      pdf.setFontSize(7.5);
      pdf.setFont('helvetica', 'italic');
      pdf.setTextColor(100, 116, 139);
      pdf.text('Co-developed by ICMR-NIE & VIT', logoX + logoSize + 8, 31);

      // ICMR-NIE logo on right (wide, horizontal)
      const icmrW = 30;
      const icmrH = 10;
      const vitSize = 14;
      const gap = 3;
      const vitX = pageWidth - margin - vitSize;
      const icmrX = vitX - gap - icmrW;
      pdf.addImage(icmrLogo, 'JPEG', icmrX, 5.5, icmrW, icmrH);

      // Vertical separator line between logos
      pdf.setDrawColor(147, 197, 253);
      pdf.setLineWidth(0.3);
      pdf.line(vitX - gap / 2, 5, vitX - gap / 2, 18);

      // VIT logo on right (square)
      pdf.addImage(vitLogo, 'PNG', vitX, 4.5, vitSize, vitSize);

      // Date below logos
      pdf.setTextColor(100, 116, 139);
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(7);
      pdf.text(reportDate.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }), pageWidth - margin, 23, { align: 'right' });

      pdf.setTextColor(0, 0, 0);
      yPosition = 48;

      // ─── Patient Information Card ───
      pdf.setFillColor(245, 247, 255);
      pdf.roundedRect(margin, yPosition - 4, contentWidth, 30, 3, 3, 'F');
      pdf.setDrawColor(37, 99, 235);
      pdf.setLineWidth(0.3);
      pdf.roundedRect(margin, yPosition - 4, contentWidth, 30, 3, 3, 'S');

      pdf.setFontSize(9);
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(37, 99, 235);
      pdf.text('PATIENT INFORMATION', margin + 5, yPosition + 2);

      pdf.setTextColor(60, 60, 60);
      pdf.setFontSize(9);
      pdf.setFont('helvetica', 'normal');
      const col1X = margin + 5;
      const col2X = margin + contentWidth / 2 + 5;

      pdf.setFont('helvetica', 'bold');
      const label = 'Name / Report ID:';
      pdf.text(label, col1X, yPosition + 10);
      const labelWidth = pdf.getTextWidth(label);
      pdf.setFont('helvetica', 'normal');
      pdf.text(`${formData.q1a_name} / ${reportId}`, col1X + labelWidth + 2, yPosition + 10);

      pdf.setFont('helvetica', 'bold');
      pdf.text('Age:', col2X, yPosition + 10);
      pdf.setFont('helvetica', 'normal');
      pdf.text(`${formData.q1b_age} years`, col2X + 14, yPosition + 10);

      pdf.setFont('helvetica', 'bold');
      pdf.text('Gender:', col1X, yPosition + 18);
      pdf.setFont('helvetica', 'normal');
      pdf.text(formData.q1b_gender, col1X + 20, yPosition + 18);

      pdf.setFont('helvetica', 'bold');
      pdf.text('Diabetes Duration:', col2X, yPosition + 18);
      pdf.setFont('helvetica', 'normal');
      pdf.text(formData.q2b_duration, col2X + 40, yPosition + 18);

      pdf.setTextColor(0, 0, 0);
      yPosition += 36;

      // ─── BMI Visual ───
      if (visualData) {
        checkPageBreak(50);

        pdf.setFontSize(12);
        pdf.setFont('helvetica', 'bold');
        pdf.setTextColor(37, 99, 235);
        pdf.text('BODY MASS INDEX', margin, yPosition);
        pdf.setTextColor(0, 0, 0);
        yPosition += 3;

        pdf.setFillColor(37, 99, 235);
        pdf.rect(margin, yPosition, 30, 0.5, 'F');
        yPosition += 6;

        pdf.setFontSize(11);
        pdf.setFont('helvetica', 'bold');
        pdf.text(`${visualData.bmi}`, margin, yPosition);
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(10);
        pdf.text(` — ${visualData.bmiCategory}`, margin + 10, yPosition);
        yPosition += 6;

        const barY = yPosition;
        const barHeight = 6;
        const barWidth = contentWidth;

        const zones = [
          { width: 0.14, color: [96, 165, 250] },
          { width: 0.26, color: [74, 222, 128] },
          { width: 0.20, color: [250, 204, 21] },
          { width: 0.20, color: [251, 146, 60] },
          { width: 0.20, color: [248, 113, 113] },
        ];

        let xOffset = margin;
        zones.forEach(zone => {
          const w = barWidth * zone.width;
          pdf.setFillColor(zone.color[0], zone.color[1], zone.color[2]);
          pdf.rect(xOffset, barY, w, barHeight, 'F');
          xOffset += w;
        });

        const bmiPos = Math.min(Math.max((visualData.bmi - 15) / 25, 0), 1);
        const markerX = margin + bmiPos * barWidth;
        pdf.setFillColor(30, 30, 30);
        pdf.circle(markerX, barY + barHeight / 2, 2.5, 'F');

        yPosition += barHeight + 5;

        pdf.setFontSize(7);
        pdf.setFont('helvetica', 'normal');
        pdf.setTextColor(80, 80, 80);
        pdf.text('Underweight', margin, yPosition);
        pdf.text('Normal', margin + barWidth * 0.22, yPosition);
        pdf.text('Overweight', margin + barWidth * 0.45, yPosition);
        pdf.text('Obese', margin + barWidth * 0.72, yPosition);
        pdf.setTextColor(0, 0, 0);
        yPosition += 10;

        // ─── Assessment Scores (imported from ICMR_project) ───
        if (computedScores) {
          checkPageBreak(58);
          pdf.setFontSize(12);
          pdf.setFont('helvetica', 'bold');
          pdf.setTextColor(37, 99, 235);
          pdf.text('ASSESSMENT SCORES', margin, yPosition);
          pdf.setTextColor(0, 0, 0);
          yPosition += 3;
          pdf.setFillColor(37, 99, 235);
          pdf.rect(margin, yPosition, 30, 0.5, 'F');
          yPosition += 8;

          const drawScoreBar = (label: string, score: number, maxScore: number) => {
            checkPageBreak(14);
            const percentage = Math.min(score / maxScore, 1);
            const barColor =
              percentage <= 0.25
                ? [74, 222, 128]
                : percentage <= 0.5
                ? [250, 204, 21]
                : percentage <= 0.75
                ? [251, 146, 60]
                : [248, 113, 113];
            const levelText =
              percentage <= 0.25
                ? 'Low'
                : percentage <= 0.5
                ? 'Moderate'
                : percentage <= 0.75
                ? 'High'
                : 'Critical';

            pdf.setFontSize(9);
            pdf.setFont('helvetica', 'bold');
            pdf.text(label, margin, yPosition);
            pdf.setFont('helvetica', 'normal');
            pdf.text(`${score} / ${maxScore} (${levelText})`, margin + contentWidth * 0.7 + 4, yPosition);
            yPosition += 4;

            pdf.setFillColor(229, 231, 235);
            pdf.roundedRect(margin, yPosition, contentWidth * 0.7, 4, 2, 2, 'F');
            pdf.setFillColor(barColor[0], barColor[1], barColor[2]);
            pdf.roundedRect(margin, yPosition, Math.max(contentWidth * 0.7 * percentage, 2), 4, 2, 2, 'F');
            yPosition += 10;
          };

          drawScoreBar('Patient-Related (PaRTI)', computedScores.paRTI, 15);
          drawScoreBar('Provider-Related (ProTI)', computedScores.proTI, 15);
          drawScoreBar('Healthcare System (HcTI)', computedScores.hcTI, 10);

          checkPageBreak(20);
          const totalPercentage = Math.min(computedScores.total / 30, 1);
          const overallLabel =
            totalPercentage <= 0.17
              ? 'Minimal'
              : totalPercentage <= 0.4
              ? 'Moderate'
              : totalPercentage <= 0.67
              ? 'Significant'
              : 'Critical';
          const overallColor =
            totalPercentage <= 0.17
              ? [74, 222, 128]
              : totalPercentage <= 0.4
              ? [250, 204, 21]
              : totalPercentage <= 0.67
              ? [251, 146, 60]
              : [248, 113, 113];

          pdf.setFillColor(245, 247, 255);
          pdf.roundedRect(margin, yPosition - 2, contentWidth, 16, 3, 3, 'F');
          pdf.setDrawColor(37, 99, 235);
          pdf.setLineWidth(0.3);
          pdf.roundedRect(margin, yPosition - 2, contentWidth, 16, 3, 3, 'S');

          pdf.setFontSize(10);
          pdf.setFont('helvetica', 'bold');
          pdf.text('Overall Risk Level:', margin + 5, yPosition + 7);
          pdf.setFillColor(overallColor[0], overallColor[1], overallColor[2]);
          pdf.circle(margin + 46, yPosition + 5.5, 3, 'F');
          pdf.setFontSize(12);
          pdf.text(`${overallLabel} (${computedScores.total} / 30)`, margin + 52, yPosition + 7.5);

          pdf.setDrawColor(0, 0, 0);
          yPosition += 22;
        }
      }

      // ─── Cumulative Wearable Step Activity Summary (only for linked member) ───
      if (resolvedSteps?.hasWearableData) {
        const hasTrend = resolvedSteps.recentDays && resolvedSteps.recentDays.length > 0;
        checkPageBreak(hasTrend ? 72 : 42);

        pdf.setFontSize(12);
        pdf.setFont('helvetica', 'bold');
        pdf.setTextColor(37, 99, 235);
        pdf.text('WEARABLE STEP ACTIVITY SUMMARY', margin, yPosition);
        pdf.setTextColor(0, 0, 0);
        yPosition += 3;

        pdf.setFillColor(37, 99, 235);
        pdf.rect(margin, yPosition, 30, 0.5, 'F');
        yPosition += 5;

        // Subtitle / source attribution
        pdf.setFontSize(7.5);
        pdf.setFont('helvetica', 'italic');
        pdf.setTextColor(100, 116, 139);
        const syncMetaParts = [
          `Member: ${resolvedSteps.assignedMemberName || formData.q1a_name}`,
          `Source: ${resolvedSteps.deviceSource || 'Health Connect'}`,
        ];
        if (resolvedSteps.latestSyncDate) {
          syncMetaParts.push(`Latest Sync: ${resolvedSteps.latestSyncDate}`);
        }
        pdf.text(syncMetaParts.join('  |  '), margin, yPosition);
        yPosition += 5;

        // 4 KPI Summary Cards
        const kpiGap = 3;
        const kpiWidth = (contentWidth - kpiGap * 3) / 4;
        const kpiHeight = 19;
        const kpis = [
          {
            label: 'CUMULATIVE STEPS',
            value: resolvedSteps.cumulativeSteps.toLocaleString(),
            sub: 'All-time synced',
            bg: [239, 246, 255] as [number, number, number],
            border: [147, 197, 253] as [number, number, number],
            accent: [29, 78, 216] as [number, number, number],
          },
          {
            label: 'DAILY AVERAGE',
            value: resolvedSteps.averageDailySteps.toLocaleString(),
            sub: 'steps / day',
            bg: [236, 253, 245] as [number, number, number],
            border: [110, 231, 183] as [number, number, number],
            accent: [4, 120, 87] as [number, number, number],
          },
          {
            label: 'ACTIVE DAYS',
            value: `${resolvedSteps.totalDaysTracked} ${resolvedSteps.totalDaysTracked === 1 ? 'day' : 'days'}`,
            sub: `${resolvedSteps.totalExerciseMinutes} active min`,
            bg: [240, 249, 255] as [number, number, number],
            border: [125, 211, 252] as [number, number, number],
            accent: [3, 105, 161] as [number, number, number],
          },
          {
            label: 'LAST 7 DAYS',
            value: resolvedSteps.last7DaysSteps.toLocaleString(),
            sub: `Avg ${resolvedSteps.last7DaysAverage.toLocaleString()}/day`,
            bg: [255, 251, 235] as [number, number, number],
            border: [252, 211, 77] as [number, number, number],
            accent: [180, 83, 9] as [number, number, number],
          },
        ];

        kpis.forEach((kpi, idx) => {
          const x = margin + idx * (kpiWidth + kpiGap);
          pdf.setFillColor(kpi.bg[0], kpi.bg[1], kpi.bg[2]);
          pdf.setDrawColor(kpi.border[0], kpi.border[1], kpi.border[2]);
          pdf.setLineWidth(0.3);
          pdf.roundedRect(x, yPosition, kpiWidth, kpiHeight, 2, 2, 'FD');

          pdf.setFontSize(6.5);
          pdf.setFont('helvetica', 'bold');
          pdf.setTextColor(kpi.accent[0], kpi.accent[1], kpi.accent[2]);
          pdf.text(kpi.label, x + 3, yPosition + 5);

          pdf.setFontSize(11);
          pdf.setFont('helvetica', 'bold');
          pdf.setTextColor(15, 23, 42);
          pdf.text(kpi.value, x + 3, yPosition + 12);

          pdf.setFontSize(6.5);
          pdf.setFont('helvetica', 'normal');
          pdf.setTextColor(100, 116, 139);
          pdf.text(kpi.sub, x + 3, yPosition + 16.5);
        });

        yPosition += kpiHeight + 6;

        // Recent 7-Day Step Trend Bar Chart
        if (hasTrend) {
          const days = resolvedSteps.recentDays.slice(-7);
          const chartBoxHeight = 32;
          checkPageBreak(chartBoxHeight + 8);

          pdf.setFillColor(248, 250, 252);
          pdf.setDrawColor(226, 232, 240);
          pdf.setLineWidth(0.3);
          pdf.roundedRect(margin, yPosition, contentWidth, chartBoxHeight, 2, 2, 'FD');

          pdf.setFontSize(7.5);
          pdf.setFont('helvetica', 'bold');
          pdf.setTextColor(51, 65, 85);
          pdf.text(`RECENT ${days.length}-DAY STEP TREND`, margin + 4, yPosition + 5.5);

          const maxSteps = Math.max(...days.map((d) => d.totalSteps), 1000);
          const plotX = margin + 6;
          const plotWidth = contentWidth - 12;
          const slotWidth = plotWidth / Math.max(days.length, 1);
          const barW = Math.min(slotWidth * 0.52, 16);
          const barBaseY = yPosition + chartBoxHeight - 7;
          const maxBarH = 14;

          // Baseline
          pdf.setDrawColor(203, 213, 225);
          pdf.setLineWidth(0.25);
          pdf.line(plotX, barBaseY, plotX + plotWidth, barBaseY);

          days.forEach((day, idx) => {
            const centerX = plotX + slotWidth * idx + slotWidth / 2;
            const barH = Math.max((day.totalSteps / maxSteps) * maxBarH, 1.5);
            const barX = centerX - barW / 2;
            const barY = barBaseY - barH;

            pdf.setFillColor(59, 130, 246);
            pdf.roundedRect(barX, barY, barW, barH, 1, 1, 'F');

            // Step value label above bar
            pdf.setFontSize(6.5);
            pdf.setFont('helvetica', 'bold');
            pdf.setTextColor(30, 41, 59);
            pdf.text(day.totalSteps.toLocaleString(), centerX, barY - 1.5, { align: 'center' });

            // Date label below baseline (MM-DD)
            const shortDate = day.syncDate.length >= 10 ? day.syncDate.slice(5) : day.syncDate;
            pdf.setFontSize(6.5);
            pdf.setFont('helvetica', 'normal');
            pdf.setTextColor(100, 116, 139);
            pdf.text(shortDate, centerX, barBaseY + 4, { align: 'center' });
          });

          pdf.setTextColor(0, 0, 0);
          yPosition += chartBoxHeight + 8;
        } else {
          yPosition += 4;
        }
      }

      // ─── Quick Glance: Problem → Solution ───
      if (results.inertiaFactors) {
        const pdfCategories = [
          { title: 'PATIENT-RELATED', items: results.inertiaFactors.patientRelated, color: [59, 130, 246] as [number, number, number], bgColor: [239, 246, 255] as [number, number, number] },
          { title: 'PROVIDER-RELATED', items: results.inertiaFactors.providerRelated, color: [217, 119, 6] as [number, number, number], bgColor: [255, 251, 235] as [number, number, number] },
          { title: 'HEALTHCARE SYSTEM', items: results.inertiaFactors.healthcareRelated, color: [225, 29, 72] as [number, number, number], bgColor: [255, 241, 242] as [number, number, number] },
        ];

        const hasAnyFactors = pdfCategories.some(c => c.items.length > 0);

        if (hasAnyFactors) {
          checkPageBreak(20);
          pdf.setFontSize(12);
          pdf.setFont('helvetica', 'bold');
          pdf.setTextColor(37, 99, 235);
          pdf.text('KEY AREAS & WHAT YOU CAN DO', margin, yPosition);
          pdf.setTextColor(0, 0, 0);
          yPosition += 3;
          pdf.setFillColor(37, 99, 235);
          pdf.rect(margin, yPosition, 30, 0.5, 'F');
          yPosition += 8;

          for (const cat of pdfCategories) {
            if (cat.items.length === 0) continue;

            checkPageBreak(18);

            // Category header bar
            pdf.setFillColor(cat.color[0], cat.color[1], cat.color[2]);
            pdf.roundedRect(margin, yPosition - 4, contentWidth, 8, 1.5, 1.5, 'F');
            pdf.setFontSize(8);
            pdf.setFont('helvetica', 'bold');
            pdf.setTextColor(255, 255, 255);
            pdf.text(cat.title, margin + 4, yPosition + 1);
            pdf.setTextColor(0, 0, 0);
            yPosition += 8;

            for (const item of cat.items) {
              const solution = SOLUTION_MAP[item] || 'Discuss this with your healthcare provider';
              const problemLines = pdf.splitTextToSize(item, contentWidth / 2 - 12);
              const solutionLines = pdf.splitTextToSize(solution, contentWidth / 2 - 12);
              const rowLines = Math.max(problemLines.length, solutionLines.length);
              const rowHeight = rowLines * 5 + 6;

              checkPageBreak(rowHeight + 2);

              const halfWidth = contentWidth / 2;
              const rowY = yPosition - 3;

              // Problem background
              pdf.setFillColor(cat.bgColor[0], cat.bgColor[1], cat.bgColor[2]);
              pdf.rect(margin, rowY, halfWidth - 2, rowHeight, 'F');

              // Solution background
              pdf.setFillColor(236, 253, 245);
              pdf.rect(margin + halfWidth + 2, rowY, halfWidth - 2, rowHeight, 'F');

              // Problem dot
              pdf.setFillColor(cat.color[0], cat.color[1], cat.color[2]);
              pdf.circle(margin + 4, yPosition + 1.5, 1, 'F');

              // Problem text
              pdf.setFontSize(9);
              pdf.setFont('times', 'normal');
              pdf.setTextColor(40, 40, 40);
              for (let l = 0; l < problemLines.length; l++) {
                pdf.text(problemLines[l], margin + 8, yPosition + l * 5);
              }

              // Arrow (drawn line with arrowhead)
              const arrowY = rowY + rowHeight / 2;
              const arrowStartX = margin + halfWidth - 3;
              const arrowEndX = margin + halfWidth + 1;
              pdf.setDrawColor(150, 150, 150);
              pdf.setLineWidth(0.4);
              pdf.line(arrowStartX, arrowY, arrowEndX, arrowY);
              pdf.line(arrowEndX - 1.5, arrowY - 1.2, arrowEndX, arrowY);
              pdf.line(arrowEndX - 1.5, arrowY + 1.2, arrowEndX, arrowY);

              // Solution checkmark dot
              pdf.setFillColor(22, 163, 74);
              pdf.circle(margin + halfWidth + 6, yPosition + 1.5, 1, 'F');

              // Solution text
              pdf.setFontSize(9);
              pdf.setFont('times', 'normal');
              pdf.setTextColor(60, 60, 60);
              for (let l = 0; l < solutionLines.length; l++) {
                pdf.text(solutionLines[l], margin + halfWidth + 10, yPosition + l * 5);
              }

              yPosition += rowHeight + 2;
            }

            yPosition += 4;
          }

          yPosition += 4;
        }
      }

      // ─── Recommendations ───
      checkPageBreak(20);
      pdf.setFontSize(12);
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(37, 99, 235);
      pdf.text('PERSONALIZED RECOMMENDATIONS', margin, yPosition);
      pdf.setTextColor(0, 0, 0);
      yPosition += 3;
      pdf.setFillColor(37, 99, 235);
      pdf.rect(margin, yPosition, 30, 0.5, 'F');
      yPosition += 7;

      addTextWithPagination(cleanMarkdown(processedRecs), 12, 'normal');

      // ─── Add Visual Reference Guides to PDF ───
      checkPageBreak(75);
      yPosition += 5;
      pdf.setFontSize(12);
      pdf.setFont('helvetica', 'bold');
      pdf.setTextColor(37, 99, 235);
      pdf.text('VISUAL REFERENCE GUIDES', margin, yPosition);
      pdf.setTextColor(0, 0, 0);
      yPosition += 3;
      pdf.setFillColor(37, 99, 235);
      pdf.rect(margin, yPosition, 30, 0.5, 'F');
      yPosition += 6;

      const imgWidth = contentWidth / 2 - 4;
      const imgHeight = 50;

      // Draw Plate Image
      pdf.addImage(plateImg, 'PNG', margin, yPosition, imgWidth, imgHeight);
      // Draw Walk Image
      pdf.addImage(walkImg, 'PNG', margin + imgWidth + 8, yPosition, imgWidth, imgHeight);

      yPosition += imgHeight + 3;

      pdf.setFontSize(7.5);
      pdf.setFont('helvetica', 'italic');
      pdf.setTextColor(100, 116, 139);
      pdf.text('Healthy Diet Plate Method', margin + imgWidth / 2, yPosition, { align: 'center' });
      pdf.text('Physical Exercise & Brisk Walking', margin + imgWidth + 8 + imgWidth / 2, yPosition, { align: 'center' });

      yPosition += 10;

      // ─── Branded Footer on All Pages ───
      const totalPages = pdf.internal.getNumberOfPages();
      for (let i = 1; i <= totalPages; i++) {
        pdf.setPage(i);

        // Footer divider
        pdf.setFillColor(37, 99, 235);
        pdf.rect(margin, pageHeight - 22, contentWidth, 0.3, 'F');

        // Disclaimer
        pdf.setFontSize(6.5);
        pdf.setFont('helvetica', 'italic');
        pdf.setTextColor(120, 120, 120);
        pdf.text('This report is for informational and research purposes only. It does not constitute medical advice. Please consult your healthcare provider for clinical decisions.', margin, pageHeight - 18);

        // Footer branding
        pdf.setFontSize(7.5);
        pdf.setFont('helvetica', 'bold');
        pdf.setTextColor(37, 99, 235);
        pdf.text('DiaTracker Insights', margin, pageHeight - 10);
        pdf.setFont('helvetica', 'normal');
        pdf.setTextColor(100, 100, 100);
        pdf.text('  |  Co-developed by ICMR-NIE & VIT', margin + 30, pageHeight - 10);

        // Page number
        pdf.text(`Page ${i} of ${totalPages}`, pageWidth - margin, pageHeight - 10, { align: 'right' });
      }

      // ─── Save / Share ───
      const dateStr = reportDate.toISOString().split('T')[0];
      const safeName = formData.q1a_name.replace(/[^a-zA-Z0-9\s-]/g, '').replace(/\s+/g, '_');

      // Check if running in Capacitor (native app)
      const isNative = Capacitor.isNativePlatform();

      if (isNative) {
        try {
          const { Filesystem, Directory } = await import('@capacitor/filesystem');
          const { Share } = await import('@capacitor/share');

          const pdfOutput = pdf.output('datauristring');
          const base64Data = pdfOutput.split(',')[1];
          const fileName = `DiaTracker_Report_${safeName}_${dateStr}.pdf`;

          const savedFile = await Filesystem.writeFile({
            path: fileName,
            data: base64Data,
            directory: Directory.Cache,
          });

          await Share.share({
            title: `DiaTracker Report - ${formData.q1a_name}`,
            text: 'Here is your personalized diabetes assessment report.',
            url: savedFile.uri,
            dialogTitle: 'Save or Share Report',
          });
        } catch (nativeError) {
          console.error('Native sharing failed:', nativeError);
          pdf.save(`DiaTracker_Report_${safeName}_${dateStr}.pdf`);
        }
      } else {
        pdf.save(`DiaTracker_Report_${safeName}_${dateStr}.pdf`);
      }

    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Error generating PDF. Please try again.');
    }
  };

  const handleRestart = () => {
    window.location.href = "/questionnaire";
  };

  return (
    <div className="space-y-8">
      <Card>
        <CardHeader>
          <CardTitle className="text-3xl font-bold tracking-tighter sm:text-4xl font-heading">Your Personalized Diabetes Insights</CardTitle>
          <CardDescription>Based on your responses, here is a summary of factors influencing your diabetes management and personalized recommendations.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* BMI & Therapeutic Inertia Scores Visual Section */}
          {visualData && (
            <div ref={visualsRef} className="space-y-6 p-4 rounded-xl bg-muted/30 border">
              <BMIScale bmi={visualData.bmi} bmiCategory={visualData.bmiCategory} />

              {computedScores && (
                <div className="border-t pt-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <h4 className="font-semibold text-sm">Therapeutic Inertia Score Breakdown</h4>
                      <ScoreGauge score={computedScores.paRTI} maxScore={15} label="Patient-Related (PaRTI)" />
                      <ScoreGauge score={computedScores.proTI} maxScore={15} label="Provider-Related (ProTI)" />
                      <ScoreGauge score={computedScores.hcTI} maxScore={10} label="Healthcare System (HcTI)" />
                    </div>
                    <div className="flex items-center justify-center">
                      <RiskMeter totalScore={computedScores.total} />
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Cumulative Wearable Steps Section (only shown when linked to this report's member) */}
          {resolvedSteps?.hasWearableData && (() => {
            const maxRecent = Math.max(
              ...(resolvedSteps.recentDays.map((d) => d.totalSteps) || [1]),
              1000
            );
            return (
              <div className="space-y-4 p-4 rounded-xl bg-muted/30 border">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Footprints className="h-5 w-5 text-primary" />
                    <h4 className="font-semibold text-base">Cumulative Wearable Step Activity</h4>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {resolvedSteps.deviceSource || 'Health Connect'}
                    {resolvedSteps.latestSyncDate ? ` • Last synced ${resolvedSteps.latestSyncDate}` : ''}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="rounded-lg bg-background/80 border p-3 space-y-0.5">
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                      <span>Cumulative Steps</span>
                      <TrendingUp className="h-3.5 w-3.5 text-primary" />
                    </div>
                    <p className="text-lg font-bold text-foreground">
                      {resolvedSteps.cumulativeSteps.toLocaleString()}
                    </p>
                    <p className="text-[11px] text-muted-foreground">All-time total</p>
                  </div>

                  <div className="rounded-lg bg-background/80 border p-3 space-y-0.5">
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                      <span>Daily Average</span>
                      <Footprints className="h-3.5 w-3.5 text-emerald-600" />
                    </div>
                    <p className="text-lg font-bold text-foreground">
                      {resolvedSteps.averageDailySteps.toLocaleString()}
                    </p>
                    <p className="text-[11px] text-muted-foreground">steps / day</p>
                  </div>

                  <div className="rounded-lg bg-background/80 border p-3 space-y-0.5">
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                      <span>Days Tracked</span>
                      <CalendarDays className="h-3.5 w-3.5 text-sky-600" />
                    </div>
                    <p className="text-lg font-bold text-foreground">
                      {resolvedSteps.totalDaysTracked}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {resolvedSteps.totalExerciseMinutes} active min
                    </p>
                  </div>

                  <div className="rounded-lg bg-background/80 border p-3 space-y-0.5">
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                      <span>Last 7 Days</span>
                      <Activity className="h-3.5 w-3.5 text-amber-600" />
                    </div>
                    <p className="text-lg font-bold text-foreground">
                      {resolvedSteps.last7DaysSteps.toLocaleString()}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      Avg {resolvedSteps.last7DaysAverage.toLocaleString()}/day
                    </p>
                  </div>
                </div>

                {resolvedSteps.recentDays.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-medium text-muted-foreground">
                      Recent {resolvedSteps.recentDays.length}-Day Step Trend (included in PDF)
                    </p>
                    <div className="grid grid-cols-7 gap-2 items-end h-24 pt-3 px-2 rounded-lg bg-background/70 border">
                      {resolvedSteps.recentDays.map((day) => {
                        const pct = Math.max(Math.round((day.totalSteps / maxRecent) * 100), 8);
                        return (
                          <div
                            key={day.syncDate}
                            className="flex flex-col items-center justify-end h-full gap-1"
                            title={`${day.syncDate}: ${day.totalSteps.toLocaleString()} steps`}
                          >
                            <span className="text-[10px] font-medium text-muted-foreground">
                              {day.totalSteps >= 1000
                                ? `${(day.totalSteps / 1000).toFixed(1)}k`
                                : day.totalSteps}
                            </span>
                            <div className="w-full max-w-[26px] flex-1 flex items-end">
                              <div
                                className="w-full rounded-t bg-primary/85"
                                style={{ height: `${pct}%` }}
                              />
                            </div>
                            <span className="text-[10px] text-muted-foreground pb-0.5">
                              {day.syncDate.slice(5)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          {/* Quick Glance: Problem → Solution by Inertia Category */}
          {results.inertiaFactors && (() => {
            const { patientRelated, providerRelated, healthcareRelated } = results.inertiaFactors;
            const hasAny = patientRelated.length > 0 || providerRelated.length > 0 || healthcareRelated.length > 0;
            if (!hasAny) return null;

            const categories = [
              { key: 'patient', title: 'Patient-Related', icon: User, items: patientRelated, problemBg: 'bg-blue-50 dark:bg-blue-950/30', problemText: 'text-blue-700 dark:text-blue-300', border: 'border-blue-200 dark:border-blue-800', dot: 'bg-blue-500' },
              { key: 'provider', title: 'Provider-Related', icon: Stethoscope, items: providerRelated, problemBg: 'bg-amber-50 dark:bg-amber-950/30', problemText: 'text-amber-700 dark:text-amber-300', border: 'border-amber-200 dark:border-amber-800', dot: 'bg-amber-500' },
              { key: 'healthcare', title: 'Healthcare System', icon: Building2, items: healthcareRelated, problemBg: 'bg-rose-50 dark:bg-rose-950/30', problemText: 'text-rose-700 dark:text-rose-300', border: 'border-rose-200 dark:border-rose-800', dot: 'bg-rose-500' },
            ];

            return (
              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Lightbulb className="h-5 w-5 text-primary" />
                  <h3 className="text-xl font-semibold">Quick Glance: Key Areas & What You Can Do</h3>
                </div>
                <div className="space-y-5">
                  {categories.map(({ key, title, icon: Icon, items, problemBg, problemText, border, dot }) => {
                    if (items.length === 0) return null;
                    const solutions = items.map(item => ({ problem: item, solution: SOLUTION_MAP[item] }));
                    return (
                      <div key={key} className={`rounded-xl border ${border} overflow-hidden`}>
                        {/* Category Header */}
                        <div className={`${problemBg} px-4 py-2.5 flex items-center gap-2 border-b ${border}`}>
                          <Icon className={`h-4 w-4 ${problemText}`} />
                          <h4 className={`text-sm font-bold ${problemText}`}>{title}</h4>
                        </div>

                        {/* Problem → Solution rows */}
                        <div className="divide-y divide-border/50">
                          {solutions.map((entry, i) => (
                            <div key={i} className="flex flex-col sm:flex-row">
                              {/* Problem side */}
                              <div className={`${problemBg} flex-1 px-4 py-3 flex items-start gap-2.5`}>
                                <span className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${dot}`} />
                                <p className="text-sm text-foreground leading-snug">{entry.problem}</p>
                              </div>

                              {/* Arrow */}
                              <div className="flex items-center justify-center px-1.5 py-0.5 sm:py-0 shrink-0">
                                <ArrowRight className="h-4 w-4 text-muted-foreground/60 hidden sm:block" />
                                <svg className="h-3.5 w-3.5 text-muted-foreground/60 sm:hidden" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14M5 12l7 7 7-7" /></svg>
                              </div>

                              {/* Solution side */}
                              <div className="bg-emerald-50/60 dark:bg-emerald-950/15 flex-1 px-4 py-3 flex items-start gap-2.5">
                                <CheckCircle2 className="h-4 w-4 mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                                <p className="text-sm text-foreground/80 leading-snug">
                                  {entry.solution || 'Discuss this with your healthcare provider'}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* Recommendations */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-xl font-semibold">Personalized Recommendations</h3>
              <TTSReportButton text={processedRecs} label="recommendations" />
            </div>
            <div className="text-muted-foreground leading-relaxed space-y-4">
              {processedRecs
                .replace(/\*\*/g, '')
                .split(/(?=•)/)
                .filter(Boolean)
                .map((point, index) => (
                  <div key={index} className="whitespace-pre-wrap">
                    {point.trim()}
                  </div>
                ))}
            </div>
          </div>

          {/* Visual Reference Guides Section in UI */}
          <div className="border-t pt-6 space-y-4">
            <h4 className="font-heading text-lg font-semibold text-foreground">Visual Reference Guides</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2 text-center">
                <div
                  className="border rounded-2xl overflow-hidden bg-white shadow-sm flex items-center justify-center p-4 cursor-zoom-in relative group hover:shadow-md transition-all duration-300"
                  onClick={() => setActiveImage({ src: '/plate_image.png', alt: 'Healthy Diet Plate Method' })}
                >
                  <img src="/plate_image.png" alt="Healthy Diet Plate Method" className="max-h-64 object-contain rounded-xl transition-transform duration-300 group-hover:scale-[1.02]" />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                    <span className="text-white text-xs font-semibold flex items-center gap-1.5 bg-black/60 px-3 py-1.5 rounded-full border border-white/10 shadow-lg select-none">
                      <ZoomIn className="h-3.5 w-3.5" /> Click to view
                    </span>
                  </div>
                </div>
                <span className="text-xs text-muted-foreground font-medium">Healthy Diet Plate Method</span>
              </div>

              <div className="space-y-2 text-center">
                <div
                  className="border rounded-2xl overflow-hidden bg-white shadow-sm flex items-center justify-center p-4 cursor-zoom-in relative group hover:shadow-md transition-all duration-300"
                  onClick={() => setActiveImage({ src: '/walk_image.png', alt: 'Physical Exercise & Brisk Walking' })}
                >
                  <img src="/walk_image.png" alt="Physical Exercise & Brisk Walking" className="max-h-64 object-contain rounded-xl transition-transform duration-300 group-hover:scale-[1.02]" />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                    <span className="text-white text-xs font-semibold flex items-center gap-1.5 bg-black/60 px-3 py-1.5 rounded-full border border-white/10 shadow-lg select-none">
                      <ZoomIn className="h-3.5 w-3.5" /> Click to view
                    </span>
                  </div>
                </div>
                <span className="text-xs text-muted-foreground font-medium">Physical Exercise & Brisk Walking</span>
              </div>
            </div>
          </div>
        </CardContent>

        <CardFooter className={`flex flex-col sm:flex-row gap-4 items-center ${showStartOver ? 'justify-between' : 'justify-end'}`}>
          {showStartOver && (
            <Button onClick={handleRestart} variant="outline">
              <RefreshCw className="mr-2 h-4 w-4" />
              Start Over
            </Button>
          )}
          <Button onClick={handleExportPDF} className={showStartOver ? "" : "w-full sm:w-auto"}>
            <Download className="mr-2 h-4 w-4" />
            Download PDF Report
          </Button>
        </CardFooter>
      </Card>

      {/* Chatbot */}
      <ReportChatbot
        context={{
          patientName: formData.q1a_name,
          age: typeof formData.q1b_age === 'string' ? parseInt(formData.q1b_age) : formData.q1b_age,
          gender: formData.q1b_gender,
          residence: formData.q1c_residence,
          education: formData.q1d_education,
          occupation: formData.q1e_occupation,
          bmi: visualData?.bmi ?? 0,
          bmiCategory: visualData?.bmiCategory ?? "Unknown",
          diabetesDuration: formData.q2b_duration,
          onMedications: formData.q2c_on_medicines,
          medicationSource: formData.q2c_i_med_source || "Not specified",
          followsDiet: formData.q2d_i_diet || "Not specified",
          physicalActivity: formData.q2d_ii_activities || "Not specified",
          lastBloodTest: formData.q2e_last_test,
          scores: computedScores,
          summary: results.summary,
          recommendations: processedRecs,
        }}
      />

      {/* Image Modal Preview Overlay */}
      {activeImage && (
        <div
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/85 backdrop-blur-md p-4 transition-all duration-300 cursor-zoom-out"
          onClick={() => setActiveImage(null)}
        >
          <button
            type="button"
            className="absolute top-4 right-4 bg-white/10 hover:bg-white/20 text-white rounded-full p-2.5 transition-colors focus:outline-none border border-white/10 shadow-lg cursor-pointer"
            onClick={(e) => { e.stopPropagation(); setActiveImage(null); }}
            title="Close image view"
          >
            <X className="h-6 w-6" />
          </button>

          <div
            className="relative max-w-4xl max-h-[80vh] w-full flex items-center justify-center p-2 cursor-default"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={activeImage.src}
              alt={activeImage.alt}
              className="max-w-full max-h-[75vh] object-contain rounded-2xl border border-white/15 bg-white shadow-2xl"
            />
          </div>

          <p className="text-white/90 text-sm font-semibold mt-4 text-center select-none bg-black/40 px-4 py-2 rounded-full border border-white/5">
            {activeImage.alt}
          </p>
        </div>
      )}
    </div>
  );
}

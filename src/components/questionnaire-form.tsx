
"use client";

import { useState, useTransition, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";

import { questionnaireSchema, QuestionnaireData } from "@/lib/schema";
import { submitQuestionnaire } from "@/lib/actions";
import { scheduleThreeMonthReminders, sendThankYouNotification } from "@/lib/notifications";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { Alert, AlertDescription, AlertTitle } from "./ui/alert";
import { Loader, Terminal, Volume2 } from "lucide-react";
import { ResultsDisplay } from "./results-display";

type FormData = z.infer<typeof questionnaireSchema>;

const TOTAL_STEPS = 9;

type ReportData = {
  summary: string;
  recommendations: string;
  inertiaFactors?: {
    patientRelated: string[];
    providerRelated: string[];
    healthcareRelated: string[];
  };
  visualData?: {
    bmi: number;
    bmiCategory: string;
    patientName: string;
    age: number;
    diabetesDuration: string;
  };
}

export function QuestionnaireForm() {
  const [step, setStep] = useState(1);
  const [isPending, startTransition] = useTransition();
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [reportData, setReportData] = useState<ReportData | null>(null);
  const [formData, setFormData] = useState<QuestionnaireData | null>(null);
  const { toast } = useToast();

  const form = useForm<FormData>({
    resolver: zodResolver(questionnaireSchema),
    defaultValues: {
      q1a_name: "",
      q1b_age: "" as any,
      q1b_gender: "Male",
      q1c_residence: "",
      q1d_education: undefined as any,
      q1e_occupation: "",
      q1f_height: "" as any,
      q1g_weight: "" as any,
      q2a_has_diabetes: "Yes",
      q2b_duration: "0 to 5 years",
      q2c_on_medicines: "Yes",
      q2c_i_med_source: "Public sector",
      q2d_i_diet: "Yes",
      q2d_ii_activities: "Yes",
      q2e_last_test: "Preceding 3 months",
      q3_1: "Yes",
      q3_2: "Yes",
      q3_3: "Yes",
      q3_4: "Not on Insulin",
      q3_5: "Not applicable",
      q3_61: "No",
      q3_62: "No",
      q3_63: "Not applicable",
      q3_64: "No",
      q3_71: "No",
      q3_72: "No",
      q3_73: "No",
      q3_74: "No",
      q4_1: "Yes",
      q4_2: "Yes",
      q4_3: "Yes",
      q4_4: "Not applicable",
      q4_5: "Not applicable",
      q4_6: "No",
      q4_7: "No",
      q4_8: "Yes",
      q4_9: "Yes",
      q4_101: "Yes",
      q4_102: "Yes",
      q4_103: "Yes",
      q4_111: "Yes",
      q4_112: "Yes",
      q4_113: "Yes",
      q5_1: "Yes",
      q5_2: "Yes",
      q5_3: "Yes",
      q5_4: "Yes",
      q5_5: "Yes",
      q5_6: "Yes",
      q5_7: "Yes",
      q6_1: "Yes",
      q6_2: "Yes",
      q6_3: "No",
      q6_4: "No",
      q6_6: "Yes",
      q6_7: "No, not discussed.",
      q7_1: "No",
      q7_2: "No",
      q7_3: "No",
      q7_4: "No",

    }
  });

  const onNextStep = async () => {
    const fieldsToValidate = getFieldsForStep(step);
    const isValid = await form.trigger(fieldsToValidate);

    if (isValid) {
      if (step < TOTAL_STEPS) {
        const nextStep = step + 1;
        setStep(nextStep);
        window.scrollTo({ top: 0, behavior: 'smooth' });

        // Step 9 auto-submission is handled by useEffect
      }
    } else {
      toast({
        title: "Incomplete Form",
        description: `Please fill out all required fields in Step ${step}.`,
        variant: "destructive",
      });
    }
  };

  const onPrevStep = () => {
    setStep((prev) => prev - 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const onSubmit = (data: FormData) => {
    // Only allow submission from step 9 (hidden step)
    if (step !== 9) {
      return;
    }

    if (data.q2a_has_diabetes === 'No') {
      toast({
        title: "Questionnaire Not Applicable",
        description: "This questionnaire is for individuals with Diabetes Mellitus.",
        variant: "default",
        duration: 10000,
      });
      setIsSubmitted(true); // Mark as submitted to show a thank you, but no report
      return;
    }
    if (data.q2e_last_test !== "Preceding 3 months") {
      toast({
        title: "Questionnaire Halted",
        description: "Due to recall bias risk, you cannot proceed if your last blood sugar test was not within the preceding 3 months.",
        variant: "destructive",
        duration: 10000,
      });
      return; // Stay on the page
    }

    setFormData(data);

    startTransition(async () => {
      try {
        const result = await submitQuestionnaire(data);

        if (result.success && result.results) {
          setReportData(result.results);
          toast({
            title: "Report Generated",
            description: "Your personalized report is ready.",
          });
          // Reschedule local notifications for 3 months from now
          scheduleThreeMonthReminders().catch(err => {
            console.error('[QuestionnaireForm] Error rescheduling notifications:', err);
          });
          // Send an immediate thank you notification
          sendThankYouNotification().catch(err => {
            console.error('[QuestionnaireForm] Error sending thank-you notification:', err);
          });
        } else {
          toast({
            title: "Error",
            description: result.error || "An unknown error occurred while generating your report.",
            variant: "destructive",
          });
        }
      } catch (error) {
        console.error("Error during API call:", error);
        toast({
          title: "Error",
          description: "A network error occurred while generating your report.",
          variant: "destructive",
        });
      }
      setIsSubmitted(true);
    });
  };

  // Auto-submit when reaching step 9
  useEffect(() => {
    if (step === 9 && !isSubmitted && !isPending) {
      const submitHandler = form.handleSubmit(onSubmit);
      submitHandler();
    }
  }, [step, isSubmitted, isPending, form]);

  const q4_4_value = form.watch("q4_4");
  const q4_5_value = form.watch("q4_5");

  useEffect(() => {
    if (q4_4_value === "Not applicable") {
      form.setValue("q4_101", "Not applicable");
      form.setValue("q4_102", "Not applicable");
      form.setValue("q4_103", "Not applicable");
    } else {
      if (form.getValues("q4_101") === "Not applicable") {
        form.setValue("q4_101", "Yes");
        form.setValue("q4_102", "Yes");
        form.setValue("q4_103", "Yes");
      }
    }
  }, [q4_4_value, form]);

  useEffect(() => {
    if (q4_5_value === "Not applicable") {
      form.setValue("q4_111", "Not applicable");
      form.setValue("q4_112", "Not applicable");
      form.setValue("q4_113", "Not applicable");
    } else {
      if (form.getValues("q4_111") === "Not applicable") {
        form.setValue("q4_111", "Yes");
        form.setValue("q4_112", "Yes");
        form.setValue("q4_113", "Yes");
      }
    }
  }, [q4_5_value, form]);

  const renderStep = () => {
    const hasDiabetes = form.watch("q2a_has_diabetes") === "Yes";

    if (step === 1) {
      return <Step1 form={form} />;
    }

    if (hasDiabetes) {
      switch (step) {
        case 2: return <Step2 form={form} />;
        case 3: return <Step3 form={form} />;
        case 4: return <Step4 form={form} />;
        case 5: return <Step5 form={form} />;
        case 6: return <Step6 form={form} />;
        case 7: return <Step7 form={form} />;
        case 8: return <Step8 form={form} />;
        case 9: return null; // Hidden step - no UI
        default: return null;
      }
    } else if (step === 1 && !hasDiabetes) {
      // Special case after answering "No" on step 1
      return (
        <Alert>
          <Terminal className="h-4 w-4" />
          <AlertTitle>Questionnaire Complete</AlertTitle>
          <AlertDescription>
            Thank you for your time. Since you have not been diagnosed with Diabetes Mellitus, no further questions are needed.
          </AlertDescription>
        </Alert>
      );
    }
    return null;
  };


  if (isSubmitted) {
    if (isPending) {
      return (
        <Card>
          <CardHeader>
            <CardTitle>Generating Your Report...</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center justify-center space-y-4 p-8">
            <Loader className="h-12 w-12 animate-spin text-primary" />
            <p className="text-muted-foreground">Analyzing your responses and generating personalized recommendations. Please wait...</p>
          </CardContent>
        </Card>
      );
    }
    if (reportData && formData) {
      return <ResultsDisplay results={reportData} formData={formData} />;
    }
    // Handle case where submission is done but there's no report (e.g. no diabetes)
    return (
      <Card>
        <CardHeader>
          <CardTitle>Thank You!</CardTitle>
        </CardHeader>
        <CardContent>
          <Alert>
            <Terminal className="h-4 w-4" />
            <AlertTitle>Questionnaire Complete</AlertTitle>
            <AlertDescription>
              Thank you for your responses. You can now close this page.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  const hasDiabetes = form.watch("q2a_has_diabetes") === "Yes";
  const currentTotalSteps = hasDiabetes ? TOTAL_STEPS - 1 : 1; // Hide step 9 from UI

  return (
    <Card>
      <CardHeader>
        <CardTitle>Step {step > 8 ? 8 : step} of {currentTotalSteps}: {step > 8 ? "Generating Report..." : getStepTitle(step)}</CardTitle>
        <Progress value={((step > 8 ? 8 : step) / currentTotalSteps) * 100} className="mt-2" />
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            {renderStep()}
            <div className="flex justify-between">
              {step > 1 ? (
                <Button type="button" variant="outline" onClick={onPrevStep}>
                  Back
                </Button>
              ) : <div />}

              {step < TOTAL_STEPS && hasDiabetes ? (
                (() => {
                  // Check if on step 1 and blood test timing is invalid
                  const lastBloodTest = form.watch("q2e_last_test");
                  const isStep1WithInvalidTest = step === 1 && lastBloodTest && lastBloodTest !== "Preceding 3 months";

                  if (isStep1WithInvalidTest) {
                    return null; // Hide button if blood test timing is invalid
                  }

                  if (step === 8) {
                    return (
                      <Button type="button" onClick={onNextStep}>
                        Submit Questionnaire
                      </Button>
                    );
                  } else {
                    return (
                      <Button type="button" onClick={onNextStep}>
                        Next
                      </Button>
                    );
                  }
                })()
              ) : step === 9 && hasDiabetes ? (
                <div className="flex items-center justify-center">
                  <Loader className="h-6 w-6 animate-spin text-primary" />
                  <span className="ml-2">Processing your responses...</span>
                </div>
              ) : null}
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}

const getStepTitle = (step: number) => {
  switch (step) {
    case 1: return "General & Diabetes Information";
    case 2: return "Patient-related Therapeutic inertia (PaRTI)";
    case 3: return "Provider-related Therapeutic Inertia (ProTI) - Part 1";
    case 4: return "Provider-related Therapeutic Inertia (ProTI) - Part 2";
    case 5: return "Provider-related Clinical Inertia in Annual Follow-up";
    case 6: return "Healthcare, Financial, and Support System Factors";
    case 7: return "Factors to determine treatment hesitancy";
    case 8: return "Review and Submit";
    default: return "";
  }
}

const getFieldsForStep = (step: number): (keyof FormData)[] => {
  switch (step) {
    case 1: return ['q1a_name', 'q1b_age', 'q1b_gender', 'q1c_residence', 'q1d_education', 'q1e_occupation', 'q1f_height', 'q1g_weight', 'q2a_has_diabetes', 'q2b_duration', 'q2c_on_medicines', 'q2c_i_med_source', 'q2d_i_diet', 'q2d_ii_activities', 'q2e_last_test'];
    case 2: return ['q3_1', 'q3_2', 'q3_3', 'q3_4', 'q3_5', 'q3_61', 'q3_62', 'q3_63', 'q3_64', 'q3_71', 'q3_72', 'q3_73', 'q3_74'];
    case 3: return ['q4_1', 'q4_2', 'q4_3', 'q4_4', 'q4_5', 'q4_6', 'q4_7', 'q4_8', 'q4_9'];
    case 4: return ['q4_101', 'q4_102', 'q4_103', 'q4_111', 'q4_112', 'q4_113'];
    case 5: return ['q5_1', 'q5_2', 'q5_3', 'q5_4', 'q5_5', 'q5_6', 'q5_7'];
    case 6: return ['q6_1', 'q6_2', 'q6_3', 'q6_4', 'q6_6', 'q6_7'];
    case 7: return ['q7_1', 'q7_2', 'q7_3', 'q7_4'];
    case 8: return []; // No fields to validate on review page
    case 9: return []; // Hidden step - no fields to validate
    default: return [];
  }
};


// Preload voices so they're ready on first click
let cachedVoice: SpeechSynthesisVoice | null = null;
let voicesLoaded = false;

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
    cachedVoice = findIndianFemaleVoice();
    voicesLoaded = true;
  };
  window.speechSynthesis.onvoiceschanged = loadVoices;
  loadVoices();
}

// TTS Button Component
const TTSButton = ({ text }: { text: string }) => {
  const speakText = async () => {
    const cleanText = text.replace(/^[\d\.]+\s+/, '');

    const { Capacitor } = await import('@capacitor/core');
    const { TextToSpeech } = await import('@capacitor-community/text-to-speech');

    if (Capacitor.isNativePlatform()) {
      try {
        await TextToSpeech.stop();
        await TextToSpeech.speak({
          text: cleanText,
          lang: 'en-IN',
          rate: 1.0,
          pitch: 1.0,
          volume: 1.0,
          category: 'ambient',
        });
      } catch (err) {
        console.error('Native TTS failed:', err);
      }
      return;
    }

    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();

    const msg = new SpeechSynthesisUtterance(cleanText);
    msg.rate = 1.0;

    if (!voicesLoaded) {
      cachedVoice = findIndianFemaleVoice();
      voicesLoaded = true;
    }
    if (cachedVoice) {
      msg.voice = cachedVoice;
    }

    window.speechSynthesis.speak(msg);
  };

  return (
    <button
      type="button"
      onClick={speakText}
      className="ml-2 inline-flex shrink-0 items-center justify-center rounded-full p-1.5 text-muted-foreground hover:bg-primary/10 hover:text-primary transition-colors focus:outline-none"
      title="Read question aloud"
    >
      <Volume2 className="h-4 w-4" />
    </button>
  );
};

// Step Components
const Step1 = ({ form }: { form: any }) => {
  const hasDiabetes = form.watch("q2a_has_diabetes") === "Yes";

  return (
    <div className="space-y-6">
      <h3 className="font-semibold text-lg">1. General Information</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <FormField control={form.control} name="q1a_name" render={({ field }) => <FormItem><FormLabel>Name</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>} />
        <FormField control={form.control} name="q1b_age" render={({ field }) => (
          <FormItem>
            <FormLabel>Age</FormLabel>
            <FormControl>
              <Input type="number" min={18} max={120} {...field} onChange={e => {
                const val = e.target.value === "" ? "" : parseInt(e.target.value, 10);
                field.onChange(val);
                form.trigger("q1b_age");
              }} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )} />
        <FormField control={form.control} name="q1b_gender" render={({ field }) => <FormItem><FormLabel>Gender</FormLabel><Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Select gender" /></SelectTrigger></FormControl><SelectContent><SelectItem value="Male">Male</SelectItem><SelectItem value="Female">Female</SelectItem><SelectItem value="Other">Other</SelectItem></SelectContent></Select><FormMessage /></FormItem>} />
        <FormField control={form.control} name="q1c_residence" render={({ field }) => <FormItem><FormLabel>Residence</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>} />
        <FormField control={form.control} name="q1d_education" render={({ field }) => <FormItem><FormLabel>Education</FormLabel><Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger><SelectValue placeholder="Select education level" /></SelectTrigger></FormControl><SelectContent><SelectItem value="Below 10th">Below 10th</SelectItem><SelectItem value="10th Pass">10th Pass</SelectItem><SelectItem value="12th Pass">12th Pass</SelectItem><SelectItem value="Diploma">Diploma</SelectItem><SelectItem value="Undergraduate">Undergraduate</SelectItem><SelectItem value="Postgraduate">Postgraduate</SelectItem><SelectItem value="PhD / Doctorate">PhD / Doctorate</SelectItem></SelectContent></Select><FormMessage /></FormItem>} />
        <FormField control={form.control} name="q1e_occupation" render={({ field }) => <FormItem><FormLabel>Occupation</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>} />
        <FormField control={form.control} name="q1f_height" render={({ field }) => (
          <FormItem>
            <FormLabel>Height (cm)</FormLabel>
            <FormControl>
              <Input type="number" min={50} max={250} {...field} onChange={e => {
                const val = e.target.value === "" ? "" : parseInt(e.target.value, 10);
                field.onChange(val);
                form.trigger("q1f_height");
              }} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )} />
        <FormField control={form.control} name="q1g_weight" render={({ field }) => (
          <FormItem>
            <FormLabel>Weight (kg)</FormLabel>
            <FormControl>
              <Input type="number" min={10} max={300} {...field} onChange={e => {
                const val = e.target.value === "" ? "" : parseInt(e.target.value, 10);
                field.onChange(val);
                form.trigger("q1g_weight");
              }} />
            </FormControl>
            <FormMessage />
          </FormItem>
        )} />
      </div>

      <h3 className="font-semibold text-lg mt-6">2. Diabetes Mellitus-related questions</h3>
      <div className="mt-4">
        <RadioQuestion form={form} name="q2a_has_diabetes" label="Are you an individual with a diagnosis of Diabetes Mellitus?" options={["Yes", "No"]} />
      </div>

      {hasDiabetes && (
        <div className="space-y-6 mt-6">
          <FormField control={form.control} name="q2b_duration" render={({ field }) => <FormItem className="p-5 border rounded-xl shadow-[0_2px_10px_hsl(var(--glass-shadow))] bg-card"><div className="flex items-start justify-between gap-4 mb-3"><FormLabel className="text-base font-medium">How long have you been suffering from Diabetes Mellitus?</FormLabel><TTSButton text="How long have you been suffering from Diabetes Mellitus? Options are: 0 to 5 years, 5 to 10 years, 10 to 15 years, 15 to 20 years, or More than 20 years." /></div><Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger className="h-12 text-base"><SelectValue placeholder="Select duration" /></SelectTrigger></FormControl><SelectContent><SelectItem value="0 to 5 years">0 to 5 years: Very recent Diabetes</SelectItem><SelectItem value="5 to 10 years">5 to 10 years: Recent Diabetes</SelectItem><SelectItem value="10 to 15 years">10 to 15 years: Moderate duration Diabetes</SelectItem><SelectItem value="15 to 20 years">15 to 20 years: Long-duration Diabetes</SelectItem><SelectItem value="More than 20 years">More than 20 years: Very long duration Diabetes</SelectItem></SelectContent></Select><FormMessage /></FormItem>} />

          <RadioQuestion form={form} name="q2c_on_medicines" label="Are you on medicines for the treatment of Diabetes Mellitus?" options={["Yes", "No"]} />

          {form.watch("q2c_on_medicines") === "Yes" && <FormField control={form.control} name="q2c_i_med_source" render={({ field }) => <FormItem className="p-5 border rounded-xl shadow-[0_2px_10px_hsl(var(--glass-shadow))] bg-card"><div className="flex items-start justify-between gap-4 mb-3"><FormLabel className="text-base font-medium">Where do you get your medications regularly?</FormLabel><TTSButton text="Where do you get your medications regularly? Options are: Public sector, Private sector, or Both public and private." /></div><Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger className="h-12 text-base"><SelectValue placeholder="Select source" /></SelectTrigger></FormControl><SelectContent><SelectItem value="Public sector">Public sector</SelectItem><SelectItem value="Private sector">Private sector</SelectItem><SelectItem value="Both public and private">Both public and private</SelectItem></SelectContent></Select><FormMessage /></FormItem>} />}

          {form.watch("q2c_on_medicines") === "No" && <div className="space-y-6">
            <RadioQuestion form={form} name="q2d_i_diet" label="Do you follow a strict Diabetes diet?" options={["Yes", "No"]} />
            <RadioQuestion form={form} name="q2d_ii_activities" label="Do you perform regular physical activities and walking?" options={["Yes", "No"]} />
          </div>}

          <FormField control={form.control} name="q2e_last_test" render={({ field }) => <FormItem className="p-5 border rounded-xl shadow-[0_2px_10px_hsl(var(--glass-shadow))] bg-card"><div className="flex items-start justify-between gap-4 mb-3"><FormLabel className="text-base font-medium">When was the last blood sugar test done?</FormLabel><TTSButton text="When was the last blood sugar test done? Options are: Preceding 3 months, 3 months to 6 months, 6 months to 1 year, or More than 1 year." /></div><Select onValueChange={field.onChange} defaultValue={field.value}><FormControl><SelectTrigger className="h-12 text-base"><SelectValue placeholder="Select time frame" /></SelectTrigger></FormControl><SelectContent><SelectItem value="Preceding 3 months">Preceding 3 months</SelectItem><SelectItem value="3 months to 6 months">3 months to 6 months</SelectItem><SelectItem value="6 months to 1 year">6 months to 1 year</SelectItem><SelectItem value="More than 1 year">More than 1 year</SelectItem></SelectContent></Select><FormMessage /></FormItem>} />

          {form.watch("q2e_last_test") && form.watch("q2e_last_test") !== "Preceding 3 months" && (
            <Alert variant="destructive" className="mt-4">
              <Terminal className="h-4 w-4" />
              <AlertTitle>Recall Bias Risk</AlertTitle>
              <AlertDescription>
                If your last test was not in the preceding 3 months, you cannot proceed. Please get a recent test and return to the questionnaire.
              </AlertDescription>
            </Alert>
          )}
        </div>
      )}
    </div>
  );
};

const RadioQuestion = ({ name, label, options, form }: { name: keyof FormData, label: string, options: string[], form: any }) => (
  <FormField control={form.control} name={name} render={({ field }) => (
    <FormItem className="p-5 border rounded-xl shadow-[0_2px_10px_hsl(var(--glass-shadow))] bg-card hover:shadow-md transition-all duration-200">
      <div className="flex items-start justify-between gap-4 mb-3">
        <FormLabel className="text-base leading-snug font-medium text-foreground">{label}</FormLabel>
        <TTSButton text={`${label}. Options are: ${options.join(', ')}.`} />
      </div>
      <FormControl>
        <RadioGroup
          onValueChange={field.onChange}
          defaultValue={field.value}
          className="grid grid-cols-1 sm:grid-cols-2 md:flex md:flex-row gap-3 pt-1"
        >
          {options.map(option => {
            const isSelected = field.value === option;
            const lower = option.toLowerCase();
            const isYes = option === 'Yes' || option.startsWith('Yes,');
            const isNo = option === 'No' || option.startsWith('No,') || option.startsWith('No/');
            const isWarning = lower.includes('but did not suggest');

            const base = {
              yes: 'bg-emerald-50 border-emerald-300 text-emerald-700 dark:bg-emerald-950/20 dark:border-emerald-700 dark:text-emerald-400',
              no: 'bg-red-50 border-red-300 text-red-700 dark:bg-red-950/20 dark:border-red-700 dark:text-red-400',
              warn: 'bg-amber-50 border-amber-300 text-amber-700 dark:bg-amber-950/20 dark:border-amber-700 dark:text-amber-400',
            };
            const selected = {
              yes: 'bg-emerald-200 border-emerald-600 text-emerald-900 shadow-md font-bold ring-2 ring-emerald-400/50 scale-[1.02] dark:bg-emerald-900/50 dark:border-emerald-400 dark:text-emerald-200 dark:ring-emerald-400/30',
              no: 'bg-red-200 border-red-600 text-red-900 shadow-md font-bold ring-2 ring-red-400/50 scale-[1.02] dark:bg-red-900/50 dark:border-red-400 dark:text-red-200 dark:ring-red-400/30',
              warn: 'bg-amber-200 border-amber-600 text-amber-900 shadow-md font-bold ring-2 ring-amber-400/50 scale-[1.02] dark:bg-amber-900/50 dark:border-amber-400 dark:text-amber-200 dark:ring-amber-400/30',
            };

            let colorClass: string;
            if (isWarning) colorClass = isSelected ? selected.warn : base.warn;
            else if (isYes) colorClass = isSelected ? selected.yes : base.yes;
            else if (isNo) colorClass = isSelected ? selected.no : base.no;
            else colorClass = isSelected ? 'bg-blue-200 border-blue-600 text-blue-900 shadow-md font-bold ring-2 ring-blue-400/50 scale-[1.02] dark:bg-blue-900/50 dark:border-blue-400 dark:text-blue-200 dark:ring-blue-400/30' : 'bg-blue-50 border-blue-300 text-blue-700 dark:bg-blue-950/20 dark:border-blue-700 dark:text-blue-400';
            return (
              <FormItem key={option} className="relative md:flex-1">
                <FormControl>
                  <RadioGroupItem value={option} className="sr-only" />
                </FormControl>
                <FormLabel
                  className={`
                    flex items-center justify-center px-4 py-3 md:py-4 border rounded-lg cursor-pointer transition-all w-full text-center h-full min-h-[48px]
                    ${colorClass}
                  `}
                >
                  {option}
                </FormLabel>
              </FormItem>
            );
          })}
        </RadioGroup>
      </FormControl>
      <FormMessage />
    </FormItem>
  )} />
);

const Step2 = ({ form }: { form: any }) => (
  <div className="space-y-4">
    <h3 className="font-semibold text-lg">3. Patient-related Therapeutic inertia (PaRTI)</h3>
    <p className="text-sm text-muted-foreground">This section helps understand patient-related factors in managing diabetes.</p>
    <RadioQuestion form={form} name="q3_1" label="3.1 Do you follow a diet for Diabetes?" options={["Yes", "No/Partly follow"]} />
    <RadioQuestion form={form} name="q3_2" label="3.2 Do you walk for 30 minutes daily (5 days/week)?" options={["Yes", "No/Partly follow", "Unable to walk"]} />
    <RadioQuestion form={form} name="q3_3" label="3.3 Do you take all your Diabetes related medications regularly?" options={["Yes", "No/Partly follow"]} />
    <RadioQuestion form={form} name="q3_4" label="3.4 Do you take insulin injections regularly?" options={["Yes", "No/Partly follow", "Not on Insulin"]} />
    <RadioQuestion form={form} name="q3_5" label="3.5 Do you regularly take medicines for other conditions?" options={["Yes", "No/Partly follow", "Not applicable"]} />
    <div className="p-4 border rounded-lg space-y-4">
      <div className="flex items-center justify-between">
        <FormLabel className="font-semibold text-base">3.6 Do you have a fear of the following:</FormLabel>
        <TTSButton text="Do you have a fear of the following: Side effects of Diabetes tablets, Fear of Low blood sugars, Fear of needles or Injection, and Do you think fear contributes to non-adherence. Answer Yes or No for each." />
      </div>
      <RadioQuestion form={form} name="q3_61" label="3.6.1 Side effects of Diabetes tablets" options={["Yes", "No"]} />
      <RadioQuestion form={form} name="q3_62" label="3.6.2 Fear of Low blood sugars" options={["Yes", "No"]} />
      <RadioQuestion form={form} name="q3_63" label="3.6.3 Fear of needles/Injection" options={["Yes", "No", "Not applicable"]} />
      <RadioQuestion form={form} name="q3_64" label="3.6.4 Do you think fear contributes to non-adherence?" options={["Yes", "No"]} />
    </div>
    <div className="p-4 border rounded-lg space-y-4">
      <div className="flex items-center justify-between">
        <FormLabel className="font-semibold text-base">3.7 Have the following been a reason for poor adherence?</FormLabel>
        <TTSButton text="Have the following been a reason for poor adherence: Long duration of Diabetes, Multiple associated illnesses, Multiple medications, and Long-standing treatment. Answer Yes or No for each." />
      </div>
      <RadioQuestion form={form} name="q3_71" label="3.7.1 Long duration of Diabetes" options={["Yes", "No"]} />
      <RadioQuestion form={form} name="q3_72" label="3.7.2 Multiple associated illnesses" options={["Yes", "No"]} />
      <RadioQuestion form={form} name="q3_73" label="3.7.3 Multiple medications" options={["Yes", "No"]} />
      <RadioQuestion form={form} name="q3_74" label="3.7.4 Long-standing treatment" options={["Yes", "No"]} />
    </div>
  </div>
);

const Step3 = ({ form }: { form: any }) => (
  <div className="space-y-4">
    <h3 className="font-semibold text-lg">4. Provider-related Therapeutic Inertia (ProTI) - Part 1</h3>
    <p className="text-sm text-muted-foreground">This section focuses on your interactions with your healthcare provider regarding your diabetes management.</p>
    <RadioQuestion form={form} name="q4_1" label="4.1 Did your care provider discuss your high or low blood sugar levels?" options={["Yes", "No"]} />
    <RadioQuestion form={form} name="q4_2" label="4.2 Did your care provider advise you on following a strict Diabetes diet?" options={["Yes", "No"]} />
    <RadioQuestion form={form} name="q4_3" label="4.3 Did your care provider advise you on regular walking for blood sugar control?" options={["Yes", "No"]} />
    <RadioQuestion form={form} name="q4_4" label="4.4 In case of high blood sugars, did your care provider discuss the need for treatment intensification?" options={["Yes", "No", "Not applicable"]} />
    <RadioQuestion form={form} name="q4_5" label="4.5 In case of low blood sugars, did your care provider discuss the need to reduce your Diabetes treatment?" options={["Yes", "No", "Not applicable"]} />
    <RadioQuestion form={form} name="q4_6" label="4.6 Did your care provider discuss treatment intensification, but did not do so due to the increased risk of other complications?" options={["Yes", "No"]} />
    <RadioQuestion form={form} name="q4_7" label="4.7 Did your care provider suggest repeating the blood sugar levels and review due to doubtful blood sugar values?" options={["Yes", "No"]} />
    <RadioQuestion form={form} name="q4_8" label="4.8 Did your care provider motivate you to follow a regular diabetes diet, walking and medication intake before modifying the treatment regimen?" options={["Yes", "No"]} />
    <RadioQuestion form={form} name="q4_9" label="4.9 Did your care provider suggest that you have regular follow-ups before modifying treatment?" options={["Yes", "No"]} />
  </div>
);

const Step4 = ({ form }: { form: any }) => {
  const show410 = form.watch("q4_4") !== "Not applicable";
  const show411 = form.watch("q4_5") !== "Not applicable";

  return (
    <div className="space-y-4">
      <h3 className="font-semibold text-lg">4. Provider-related Therapeutic Inertia (ProTI) - Part 2</h3>
      <p className="text-sm text-muted-foreground">This part continues with questions about your provider's actions based on your blood sugar levels.</p>

      {show410 && (
        <div className="p-4 border rounded-lg space-y-4">
          <div className="flex items-center justify-between">
            <FormLabel className="font-semibold text-base">4.10 In case of High Blood Sugar levels, did your provider make any of the following changes?</FormLabel>
            <TTSButton text="In case of High Blood Sugar levels, did your provider make any of the following changes: Increased strength of existing medication, Increased frequency of existing medication, or Added any new drug for diabetes. Answer Yes or No for each." />
          </div>
          <RadioQuestion form={form} name="q4_101" label="4.10.1 Increased strength of existing medication?" options={["Yes", "No"]} />
          <RadioQuestion form={form} name="q4_102" label="4.10.2 Increased frequency of existing medication?" options={["Yes", "No"]} />
          <RadioQuestion form={form} name="q4_103" label="4.10.3 Added any new drug for diabetes?" options={["Yes", "No"]} />
        </div>
      )}

      {show411 && (
        <div className="p-4 border rounded-lg space-y-4">
          <div className="flex items-center justify-between">
            <FormLabel className="font-semibold text-base">4.11 In case of Low Blood Sugar levels, did your provider make any of the following changes?</FormLabel>
            <TTSButton text="In case of Low Blood Sugar levels, did your provider make any of the following changes: Decreased the dose of existing medication, Decreased the frequency of medication, or Stopped any diabetes medication. Answer Yes or No for each." />
          </div>
          <RadioQuestion form={form} name="q4_111" label="4.11.1 Decreased the dose of existing medication?" options={["Yes", "No"]} />
          <RadioQuestion form={form} name="q4_112" label="4.11.2 Decreased the frequency of medication?" options={["Yes", "No"]} />
          <RadioQuestion form={form} name="q4_113" label="4.11.3 Stopped any diabetes medication?" options={["Yes", "No"]} />
        </div>
      )}

      {!show410 && !show411 && (
        <div className="p-6 text-center border rounded-xl bg-muted/20 space-y-2">
          <p className="font-medium text-foreground">No questions are required for this section based on your previous answers.</p>
          <p className="text-xs text-muted-foreground">"Not applicable" has been automatically assigned to these parameters. Please click Next to continue.</p>
        </div>
      )}
    </div>
  );
};

const Step5 = ({ form }: { form: any }) => (
  <div className="space-y-4">
    <h3 className="font-semibold text-lg">5. Provider-related Clinical Inertia in Annual Follow-up</h3>
    <p className="text-sm text-muted-foreground">This section is about the annual tests and check-ups your provider should recommend.</p>
    <div className="p-4 border rounded-lg space-y-4">
      <div className="flex items-center justify-between">
        <FormLabel className="font-semibold text-base">Did your care provider suggest the following annual investigations?</FormLabel>
        <TTSButton text="Did your care provider suggest the following annual investigations: HbA1C once in 3 months, Serum Lipid Profile once a year, Kidney Function Test once a year, Urine routine and Albumin once a year, Eye examination once a year, ECG, and Mono-filament test for neuropathy once a year. Answer Yes or No for each." />
      </div>
      <RadioQuestion form={form} name="q5_1" label="5.1 HbA1C once in 3 months" options={["Yes", "No"]} />
      <RadioQuestion form={form} name="q5_2" label="5.2 Serum Lipid Profile once a year" options={["Yes", "No"]} />
      <RadioQuestion form={form} name="q5_3" label="5.3 Kidney Function Test once a year" options={["Yes", "No"]} />
      <RadioQuestion form={form} name="q5_4" label="5.4 Urine routine and Albumin once a year" options={["Yes", "No"]} />
      <RadioQuestion form={form} name="q5_5" label="5.5 Eye examination once a year" options={["Yes", "No"]} />
      <RadioQuestion form={form} name="q5_6" label="5.6 ECG" options={["Yes", "No"]} />
      <RadioQuestion form={form} name="q5_7" label="5.7 Mono-filament test for neuropathy once a year" options={["Yes", "No"]} />
    </div>
  </div>
);


const Step6 = ({ form }: { form: any }) => {
  const canAfford = form.watch("q6_6") === "Yes";

  useEffect(() => {
    if (canAfford) {
      form.setValue("q6_7", "Not applicable");
    } else {
      if (form.getValues("q6_7") === "Not applicable") {
        form.setValue("q6_7", "No, not discussed.");
      }
    }
  }, [canAfford, form]);
  return (
    <div className="space-y-4">
      <h3 className="font-semibold text-lg">6. Healthcare, Financial, and Support System Factors</h3>
      <p className="text-sm text-muted-foreground">This section explores how the healthcare system and personal finances affect your care.</p>
      <RadioQuestion form={form} name="q6_1" label="6.1 Is the facility equipped with required providers, labs, and pharmacy?" options={["Yes", "No"]} />
      <RadioQuestion form={form} name="q6_2" label="6.2 Do you get the prescribed medicine regularly from the facility?" options={["Yes", "No", "Not applicable"]} />
      <RadioQuestion form={form} name="q6_3" label="6.3 Have you faced an interruption in medication supply?" options={["Yes", "No", "Not applicable"]} />
      <RadioQuestion form={form} name="q6_4" label="6.4 Have you faced an interruption in laboratory services?" options={["Yes", "No", "Not applicable"]} />
      <div className="p-4 border rounded-lg space-y-4">
        <div className="flex items-center justify-between">
          <FormLabel className="font-semibold text-base">6.5 Financial Implications of Treatment</FormLabel>
          <TTSButton text="Financial Implications of Treatment. Are you able to purchase medicines without financial constraints? Answer Yes or No. Have you discussed financial constraints with the care provider? Options are: Yes but did not suggest any, Yes suggested alternate options, or No not discussed." />
        </div>
        <RadioQuestion form={form} name="q6_6" label="6.5.1 Are you able to purchase medicines without financial constraints?" options={["Yes", "No"]} />
        {!canAfford && (
          <RadioQuestion form={form} name="q6_7" label="6.5.2 Have you discussed financial constraints with the care provider?" options={["Yes, but did not suggest any.", "Yes, suggested alternate options.", "No, not discussed."]} />
        )}
      </div>
    </div>
  );
};

const Step7 = ({ form }: { form: any }) => (
  <div className="space-y-4">
    <h3 className="font-semibold text-lg">7. Factors to determine treatment hesitancy</h3>
    <p className="text-sm text-muted-foreground">This section helps identify any personal hesitancy towards following treatment recommendations.</p>
    <RadioQuestion form={form} name="q7_1" label="7.1 My care provider suggested lifestyle modification, but I didn't follow" options={["Yes", "No"]} />
    <RadioQuestion form={form} name="q7_2" label="7.2 My care provider suggested good medication compliance, but I didn't follow" options={["Yes", "No"]} />
    <RadioQuestion form={form} name="q7_3" label="7.3 My care provider suggested modifications in the treatment, but I didn't follow" options={["Yes", "No"]} />
    <RadioQuestion form={form} name="q7_4" label="7.4 My care provider suggested to have frequent monitoring, but I didn't follow" options={["Yes", "No"]} />
  </div>
);

const Step8 = ({ form }: { form: any }) => {
  const formData = form.getValues();

  return (
    <div className="space-y-4">
      <h3 className="font-semibold text-lg">8. Review and Submit</h3>
      <p className="text-sm text-muted-foreground">
        Please review your responses below. Once you submit, your responses will be analyzed to generate a comprehensive report.
      </p>

      <div className="p-4 border rounded-lg space-y-4">
        <h4 className="font-medium text-base">Response Summary</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div className="space-y-2">
            <p><strong>Name:</strong> {formData.q1a_name}</p>
            <p><strong>Age:</strong> {formData.q1b_age} years</p>
            <p><strong>Gender:</strong> {formData.q1b_gender}</p>
            <p><strong>Residence:</strong> {formData.q1c_residence}</p>
            <p><strong>Education:</strong> {formData.q1d_education}</p>
            <p><strong>Occupation:</strong> {formData.q1e_occupation}</p>
          </div>
          <div className="space-y-2">
            <p><strong>Height:</strong> {formData.q1f_height} cm</p>
            <p><strong>Weight:</strong> {formData.q1g_weight} kg</p>
            <p><strong>Diabetes Duration:</strong> {formData.q2b_duration}</p>
            <p><strong>On Medications:</strong> {formData.q2c_on_medicines}</p>
            <p><strong>Last Blood Test:</strong> {formData.q2e_last_test}</p>
          </div>
        </div>
      </div>

      <div className="p-4 border rounded-lg space-y-4">
        <h4 className="font-medium text-base">Report Generation</h4>
        <p className="text-sm text-muted-foreground">
          Your responses will be analyzed to identify therapeutic inertia factors and generate personalized recommendations for diabetes management.
        </p>
        <div className="space-y-2 text-sm">
          <p><strong>Analysis includes:</strong></p>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>Patient-related therapeutic inertia factors</li>
            <li>Provider-related therapeutic inertia factors</li>
            <li>Healthcare system-related factors</li>
            <li>Personalized management recommendations</li>
          </ul>
        </div>
      </div>

      <Alert>
        <Terminal className="h-4 w-4" />
        <AlertTitle>Ready to Submit</AlertTitle>
        <AlertDescription>
          Click the button below to submit your responses and generate your personalized diabetes management report.
        </AlertDescription>
      </Alert>
    </div>
  );
};



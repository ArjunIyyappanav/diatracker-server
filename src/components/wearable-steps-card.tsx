'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Footprints,
  Watch,
  CalendarDays,
  TrendingUp,
  Flame,
  Heart,
  UserCheck,
  AlertTriangle,
  RefreshCw,
  Loader2,
  Check,
} from 'lucide-react';
import { format, parseISO } from 'date-fns';
import type {
  WearableDeviceSummary,
  WearableStepStats,
  WearableStepsApiResponse,
} from '@/lib/wearable-types';

interface PatientOption {
  key: string;
  name: string;
  count: number;
}

interface WearableStepsCardProps {
  patientsList: PatientOption[];
  selectedPatientKey: string; // 'all' or normalized patient key
}

function formatShortDate(dateStr: string): string {
  try {
    return format(parseISO(dateStr), 'MMM d');
  } catch {
    return dateStr;
  }
}

export function WearableStepsCard({
  patientsList,
  selectedPatientKey,
}: WearableStepsCardProps) {
  const [devices, setDevices] = useState<WearableDeviceSummary[]>([]);
  const [stats, setStats] = useState<WearableStepStats | null>(null);
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [isSavingLink, setIsSavingLink] = useState<boolean>(false);
  const [linkDraftMember, setLinkDraftMember] = useState<string>('');
  const [customMemberName, setCustomMemberName] = useState<string>('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [migrationRequired, setMigrationRequired] = useState<boolean>(false);

  const selectedPatient = patientsList.find((p) => p.key === selectedPatientKey);

  const fetchSteps = useCallback(
    async (silent = false) => {
      if (silent) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }

      try {
        const params = new URLSearchParams();
        if (selectedPatientKey !== 'all' && selectedPatient?.name) {
          params.set('member', selectedPatient.name);
        } else if (selectedDeviceId) {
          params.set('device_id', selectedDeviceId);
        }

        const qs = params.toString();
        const res = await fetch(`/api/health/steps${qs ? `?${qs}` : ''}`);
        const data: WearableStepsApiResponse = await res.json();
        if (!res.ok || !data.success) {
          setLoadError(data.error || `Failed to load wearable steps (HTTP ${res.status}).`);
          return;
        }
        setLoadError(null);
        setMigrationRequired(Boolean(data.migrationRequired));
        setDevices(data.devices || []);
        setStats(data.stats || null);

        if (!selectedDeviceId && data.devices && data.devices.length > 0) {
          setSelectedDeviceId(data.devices[0].deviceId);
        }
      } catch (err: any) {
        console.error('Failed to load wearable steps:', err);
        setLoadError(err?.message || 'Could not reach wearable steps API.');
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [selectedPatientKey, selectedPatient?.name, selectedDeviceId]
  );

  useEffect(() => {
    fetchSteps(false);
  }, [fetchSteps]);

  const activeDevice =
    selectedPatientKey !== 'all'
      ? devices.find((d) => d.memberKey === selectedPatientKey) || null
      : devices.find((d) => d.deviceId === selectedDeviceId) || devices[0] || null;

  useEffect(() => {
    if (activeDevice) {
      setLinkDraftMember(activeDevice.memberName || '');
    }
  }, [activeDevice?.deviceId, activeDevice?.memberName]);

  const handleAssignMember = async (deviceId: string, memberName: string) => {
    setIsSavingLink(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/health/member-link', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deviceId, memberName }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setFeedback(
          data.memberName
            ? `Wearable steps linked to ${data.memberName}.`
            : 'Wearable unassigned from member.'
        );
        setCustomMemberName('');
        await fetchSteps(true);
      } else {
        setFeedback(data.error || 'Could not update member link.');
      }
    } catch {
      setFeedback('Network error updating member link.');
    } finally {
      setIsSavingLink(false);
    }
  };

  if (isLoading) {
    return (
      <Card className="glass border-0 shadow-[0_2px_16px_hsl(var(--glass-shadow))]">
        <CardContent className="p-6 flex items-center gap-3 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
          <span className="text-sm">Loading wearable step activity...</span>
        </CardContent>
      </Card>
    );
  }

  if (migrationRequired) {
    return null;
  }

  if (loadError) {
    return (
      <Card className="border-red-200 bg-red-50/70 dark:bg-red-950/20">
        <CardContent className="p-5 flex items-center justify-between gap-4">
          <p className="text-xs md:text-sm text-red-700 dark:text-red-300">
            Wearable steps error: {loadError}
          </p>
          <Button variant="outline" size="sm" onClick={() => fetchSteps(true)}>
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  // Case 1: No wearable has ever synced to this account
  if (devices.length === 0) {
    return (
      <Card className="glass border-0 shadow-[0_2px_16px_hsl(var(--glass-shadow))]">
        <CardContent className="p-5 md:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="shrink-0 w-11 h-11 rounded-2xl bg-primary/10 flex items-center justify-center">
              <Watch className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground text-base font-heading">
                Wearable Step Sync
              </h3>
              <p className="text-xs md:text-sm text-muted-foreground mt-0.5 max-w-xl">
                No wearable steps synced yet. Sign in to the <strong>ICMR Wearable Sync</strong> Android app using this same DiaTracker account to sync daily steps from Health Connect.
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => fetchSteps(true)}
            disabled={isRefreshing}
            className="shrink-0"
          >
            <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </CardContent>
      </Card>
    );
  }

  // Case 2: Viewing a specific member pill who does NOT have a linked wearable
  if (selectedPatientKey !== 'all' && (!stats || !stats.hasWearableData)) {
    const unassignedDevice = devices.find((d) => !d.memberKey);
    const linkedSummary = devices
      .filter((d) => d.memberName)
      .map((d) => `${d.deviceLabel} → ${d.memberName}`)
      .join(', ');

    return (
      <Card className="glass border-0 shadow-[0_2px_16px_hsl(var(--glass-shadow))]">
        <CardContent className="p-5 md:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="shrink-0 w-10 h-10 rounded-xl bg-muted flex items-center justify-center">
              <Footprints className="h-5 w-5 text-muted-foreground" />
            </div>
            <div>
              <h3 className="font-semibold text-foreground text-sm md:text-base font-heading">
                No Wearable Linked to {selectedPatient?.name}
              </h3>
              <p className="text-xs md:text-sm text-muted-foreground mt-0.5">
                Step counts are tracked per wearer so one person&apos;s watch data isn&apos;t mixed into another member&apos;s reports or PDFs.
                {linkedSummary ? ` Currently linked: ${linkedSummary}.` : ''}
              </p>
            </div>
          </div>

          {unassignedDevice && selectedPatient && (
            <Button
              size="sm"
              disabled={isSavingLink}
              onClick={() => handleAssignMember(unassignedDevice.deviceId, selectedPatient.name)}
              className="shrink-0"
            >
              {isSavingLink ? (
                <Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />
              ) : (
                <UserCheck className="h-3.5 w-3.5 mr-1.5" />
              )}
              Link Watch to {selectedPatient.name}
            </Button>
          )}
        </CardContent>
      </Card>
    );
  }

  // Case 3: We have wearable step data to display (either 'all' or matched member)
  const currentStats = stats;
  const maxRecentSteps = Math.max(
    ...(currentStats?.recentDays.map((d) => d.totalSteps) || [1]),
    1000
  );

  // Build dropdown member choices (patients from reports + currently assigned name if any)
  const memberOptions = new Map<string, string>();
  patientsList.forEach((p) => memberOptions.set(p.key, p.name));
  if (activeDevice?.memberKey && activeDevice?.memberName) {
    memberOptions.set(activeDevice.memberKey, activeDevice.memberName);
  }
  const sortedMemberNames = Array.from(memberOptions.values()).sort((a, b) =>
    a.localeCompare(b)
  );

  return (
    <Card className="glass border-0 shadow-[0_4px_24px_hsl(var(--glass-shadow))] overflow-hidden">
      <CardContent className="p-5 md:p-6 space-y-5">
        {/* Top Header Row */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0">
              <Footprints className="h-5 w-5 text-primary" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-lg md:text-xl font-bold text-foreground font-heading">
                  Wearable Step Activity
                </h2>
                {activeDevice?.memberName ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                    <UserCheck className="h-3 w-3" />
                    Linked to {activeDevice.memberName}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20">
                    <AlertTriangle className="h-3 w-3" />
                    Unassigned Wearer
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                {currentStats?.deviceSource || activeDevice?.deviceLabel || 'Health Connect'}
                {currentStats?.latestSyncDate
                  ? ` • Latest data: ${formatShortDate(currentStats.latestSyncDate)}`
                  : ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Multi-device switcher if account has > 1 phone syncing */}
            {selectedPatientKey === 'all' && devices.length > 1 && (
              <select
                value={activeDevice?.deviceId || ''}
                onChange={(e) => setSelectedDeviceId(e.target.value)}
                className="h-8 rounded-lg border border-border bg-background px-2.5 text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
                aria-label="Select synced wearable device"
              >
                {devices.map((dev, idx) => (
                  <option key={dev.deviceId} value={dev.deviceId}>
                    {dev.memberName ? `${dev.memberName}'s Watch` : `Watch #${idx + 1}`} ({dev.deviceLabel})
                  </option>
                ))}
              </select>
            )}

            <Button
              variant="outline"
              size="sm"
              onClick={() => fetchSteps(true)}
              disabled={isRefreshing}
              className="h-8 text-xs"
            >
              <RefreshCw className={`h-3.5 w-3.5 mr-1.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              Sync Status
            </Button>
          </div>
        </div>

        {/* Member Assignment Bar */}
        {activeDevice && (
          <div
            className={`rounded-xl p-3.5 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              activeDevice.memberName
                ? 'bg-muted/30 border-border/60'
                : 'bg-amber-50/80 dark:bg-amber-950/25 border-amber-300/60 dark:border-amber-800/60'
            }`}
          >
            <div className="text-xs leading-relaxed">
              {activeDevice.memberName ? (
                <span className="text-muted-foreground">
                  Steps from this wearable appear in{' '}
                  <strong className="text-foreground">{activeDevice.memberName}</strong>&apos;s
                  reports and PDF downloads only.
                </span>
              ) : (
                <span className="text-amber-900 dark:text-amber-200 font-medium">
                  Assign this watch to a family member so cumulative steps are included only in
                  their reports &amp; PDFs.
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 flex-wrap shrink-0">
              {sortedMemberNames.length > 0 ? (
                <select
                  value={linkDraftMember}
                  onChange={(e) => setLinkDraftMember(e.target.value)}
                  className="h-8 rounded-lg border border-border bg-background px-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
                  aria-label="Assign wearable to member"
                >
                  <option value="">-- Unassigned --</option>
                  {sortedMemberNames.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={customMemberName || linkDraftMember}
                  onChange={(e) => {
                    setCustomMemberName(e.target.value);
                    setLinkDraftMember(e.target.value);
                  }}
                  placeholder="Enter member name"
                  className="h-8 w-40 rounded-lg border border-border bg-background px-2.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              )}

              <Button
                size="sm"
                variant={activeDevice.memberName ? 'secondary' : 'default'}
                className="h-8 text-xs px-3"
                disabled={isSavingLink || linkDraftMember === activeDevice.memberName}
                onClick={() => handleAssignMember(activeDevice.deviceId, linkDraftMember)}
              >
                {isSavingLink ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <>
                    <Check className="h-3.5 w-3.5 mr-1" />
                    Save
                  </>
                )}
              </Button>
            </div>
          </div>
        )}

        {feedback && (
          <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">{feedback}</p>
        )}

        {/* KPI Cards Grid */}
        {currentStats?.hasWearableData && (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="rounded-xl bg-primary/5 border border-primary/15 p-3.5 space-y-1">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Latest Day</span>
                  <Footprints className="h-3.5 w-3.5 text-primary" />
                </div>
                <p className="text-xl md:text-2xl font-bold text-foreground">
                  {currentStats.latestSteps.toLocaleString()}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {currentStats.latestSyncDate
                    ? formatShortDate(currentStats.latestSyncDate)
                    : 'steps'}
                </p>
              </div>

              <div className="rounded-xl bg-emerald-500/5 border border-emerald-500/15 p-3.5 space-y-1">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Cumulative Steps</span>
                  <TrendingUp className="h-3.5 w-3.5 text-emerald-600" />
                </div>
                <p className="text-xl md:text-2xl font-bold text-foreground">
                  {currentStats.cumulativeSteps.toLocaleString()}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  across {currentStats.totalDaysTracked}{' '}
                  {currentStats.totalDaysTracked === 1 ? 'day' : 'days'}
                </p>
              </div>

              <div className="rounded-xl bg-sky-500/5 border border-sky-500/15 p-3.5 space-y-1">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Daily Average</span>
                  <CalendarDays className="h-3.5 w-3.5 text-sky-600" />
                </div>
                <p className="text-xl md:text-2xl font-bold text-foreground">
                  {currentStats.averageDailySteps.toLocaleString()}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  steps / day
                </p>
              </div>

              <div className="rounded-xl bg-amber-500/5 border border-amber-500/15 p-3.5 space-y-1">
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>Last 7 Days</span>
                  {currentStats.avgHeartRateBpm ? (
                    <Heart className="h-3.5 w-3.5 text-rose-500" />
                  ) : (
                    <Flame className="h-3.5 w-3.5 text-amber-600" />
                  )}
                </div>
                <p className="text-xl md:text-2xl font-bold text-foreground">
                  {currentStats.last7DaysSteps.toLocaleString()}
                </p>
                <p className="text-[11px] text-muted-foreground">
                  {currentStats.avgHeartRateBpm
                    ? `Avg HR ${currentStats.avgHeartRateBpm} bpm`
                    : `${currentStats.totalExerciseMinutes} active min`}
                </p>
              </div>
            </div>

            {/* Recent 7-Day Trend Bars */}
            {currentStats.recentDays.length > 0 && (
              <div className="pt-1 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Recent {currentStats.recentDays.length}-Day Step Trend
                  </h3>
                  <span className="text-xs text-muted-foreground">
                    Avg {currentStats.last7DaysAverage.toLocaleString()} steps/day
                  </span>
                </div>
                <div className="grid grid-cols-7 gap-2 items-end h-28 pt-4 px-2 rounded-xl bg-muted/25 border border-border/40">
                  {currentStats.recentDays.map((day) => {
                    const heightPct = Math.max(
                      Math.round((day.totalSteps / maxRecentSteps) * 100),
                      8
                    );
                    return (
                      <div
                        key={day.syncDate}
                        className="flex flex-col items-center justify-end h-full gap-1"
                        title={`${formatShortDate(day.syncDate)}: ${day.totalSteps.toLocaleString()} steps`}
                      >
                        <span className="text-[10px] font-medium text-muted-foreground truncate max-w-full">
                          {day.totalSteps >= 1000
                            ? `${(day.totalSteps / 1000).toFixed(1)}k`
                            : day.totalSteps}
                        </span>
                        <div className="w-full max-w-[32px] flex-1 flex items-end">
                          <div
                            className="w-full rounded-t-md bg-gradient-to-t from-primary to-sky-400 transition-all duration-300"
                            style={{ height: `${heightPct}%` }}
                          />
                        </div>
                        <span className="text-[10px] text-muted-foreground pb-1">
                          {formatShortDate(day.syncDate)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

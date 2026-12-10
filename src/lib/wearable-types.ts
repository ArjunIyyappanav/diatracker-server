export interface DailyStepEntry {
  syncDate: string; // YYYY-MM-DD
  totalSteps: number;
  totalExerciseMinutes: number;
  exerciseSessionCount: number;
  avgHeartRateBpm: number | null;
  maxHeartRateBpm: number | null;
  minHeartRateBpm: number | null;
  deviceSource: string;
  syncedAt: string;
}

export interface WearableDeviceSummary {
  deviceId: string;
  deviceLabel: string;
  memberKey: string;
  memberName: string;
  totalDaysTracked: number;
  cumulativeSteps: number;
  latestSteps: number;
  latestSyncDate: string | null;
  lastSyncedAt: string | null;
}

export interface WearableStepStats {
  hasWearableData: boolean;
  assignedMemberKey: string | null;
  assignedMemberName: string | null;
  latestSteps: number;
  latestSyncDate: string | null;
  latestSyncedAt: string | null;
  deviceSource: string | null;
  cumulativeSteps: number;
  totalDaysTracked: number;
  averageDailySteps: number;
  last7DaysSteps: number;
  last7DaysAverage: number;
  totalExerciseMinutes: number;
  avgHeartRateBpm: number | null;
  recentDays: DailyStepEntry[];
}

export interface WearableStepsApiResponse {
  success: boolean;
  migrationRequired?: boolean;
  devices: WearableDeviceSummary[];
  stats: WearableStepStats;
  summaries: DailyStepEntry[];
  error?: string;
}

export function normalizeMemberKey(name?: string | null): string {
  if (!name) return '';
  return name.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function formatMemberDisplayName(name?: string | null): string {
  if (!name) return '';
  return name
    .trim()
    .replace(/\s+/g, ' ')
    .split(' ')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

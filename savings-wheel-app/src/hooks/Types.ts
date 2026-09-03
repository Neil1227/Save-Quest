export interface DayData {
  baseAmount: number;
  amount: number;
  bonus: string;
  date: string;
  envelopeNumber?: number;
}

export interface WheelOption {
  label: string;
  color: string;
}

export interface AppState {
  targetAmount: number;
  totalDays: number;
  envelopeAmounts: Record<number, number>;
  completedDays: number[];
  dayData: Record<number, DayData>;
  currentDay: number;
  drawnNumber: number | null;
  usedNumbers: number[];
  wheelResult: string | null;
  finalAmount: number | null;
  wheelAngle: number;
  wheelOptions: WheelOption[];
}

export type ModalType = 'confirm' | 'wheel-edit' | 'day-detail' | 'goal-edit' | null;
export type MobileView = 'grid' | 'spin' | 'stats' | 'settings';
export type GridViewMode = 'envelopes' | 'ledger';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import type { AppState, DayData, WheelOption } from './Types';

const STORAGE_KEY = 'savequest_savings_state_v2';
const LEGACY_STORAGE_KEYS = ['centum_savings_state_v1', 'savequest_state_v1'];
const API_BASE_URL = '/api';

export const DEFAULT_TARGET_AMOUNT = 5050;
export const DEFAULT_TOTAL_DAYS = 100;

export const DEFAULT_WHEEL_OPTIONS: WheelOption[] = [
  { label: 'Standard (+₱0)', color: '#71717a' },
  { label: '+₱10 Boost', color: '#059669' },
  { label: '+₱20 Boost', color: '#27272a' },
  { label: '+₱50 Target', color: '#047857' },
  { label: 'Round-Up', color: '#52525b' },
  { label: '+₱30 Extra', color: '#18181b' },
  { label: '1.2x Multiplier', color: '#10b981' },
  { label: '+₱100 Stretch', color: '#065f46' },
];

/**
 * Universal booster amount computation
 * Dynamically supports:
 * - Multipliers: e.g. "1.5x", "2x", "2.5x", "3x"
 * - Percentages: e.g. "+10%", "25%", "+50%"
 * - Fixed bonus: e.g. "+₱25", "+50", "+₱100"
 * - Round-Up: rounds to next 10 or 50
 * - Standard / No Bonus: base amount unchanged
 */
export const computeBoosterAmount = (base: number, booster: string | null): number => {
  if (!booster || booster === 'Standard (+₱0)' || booster === 'Standard' || booster === 'No Bonus') {
    return base;
  }
  const clean = booster.trim();
  const lower = clean.toLowerCase();

  // 1. Check for multiplier (e.g. "1.5x", "2x", "x2")
  const multMatch = lower.match(/(\d+(?:\.\d+)?)x|x(\d+(?:\.\d+)?)/);
  if (multMatch) {
    const val = parseFloat(multMatch[1] || multMatch[2]);
    if (val > 0) return Math.round(base * val);
  }

  // 2. Check for percentage (e.g. "+10%", "25%")
  const pctMatch = lower.match(/(\d+(?:\.\d+)?)%/);
  if (pctMatch) {
    const pct = parseFloat(pctMatch[1]);
    if (pct > 0) return Math.round(base * (1 + pct / 100));
  }

  // 3. Check for Round-Up
  if (lower.includes('round-up') || lower.includes('round up')) {
    const step = base >= 50 ? 50 : 10;
    const nextRound = Math.ceil(base / step) * step;
    return nextRound === base ? base + step : nextRound;
  }

  // 4. Check for fixed cash addition (e.g. "+₱50", "+50", "+₱100")
  const addMatch = clean.match(/\+?\s*(?:₱|php)?\s*(\d+)/i);
  if (addMatch) {
    const addVal = parseInt(addMatch[1], 10);
    if (addVal > 0) return base + addVal;
  }

  return base;
};

/**
 * Generates progressive envelope amounts that sum EXACTLY to targetAmount across totalDays
 */
export const generateEnvelopeAmounts = (target: number, count: number): Record<number, number> => {
  const n = Math.max(5, Math.min(365, count));
  const t = Math.max(n, target);
  const result: Record<number, number> = {};

  // Classic 100-day 5,050 challenge: 1 to 100
  if (n === 100 && t === 5050) {
    for (let i = 1; i <= 100; i++) {
      result[i] = i;
    }
    return result;
  }

  // Progressive distribution from ~25% of average to ~175% of average
  const avg = t / n;
  const minVal = Math.max(1, Math.floor(avg * 0.25));
  const maxVal = Math.max(minVal + 1, Math.round((2 * t) / n - minVal));
  const step = (maxVal - minVal) / Math.max(1, n - 1);

  let currentSum = 0;
  for (let i = 1; i <= n; i++) {
    const val = Math.max(1, Math.round(minVal + (i - 1) * step));
    result[i] = val;
    currentSum += val;
  }

  // Exact sum reconciliation down to the last peso
  let diff = t - currentSum;
  if (diff !== 0) {
    let idx = n;
    while (diff !== 0) {
      if (diff > 0) {
        result[idx] += 1;
        diff -= 1;
      } else if (diff < 0 && result[idx] > 1) {
        result[idx] -= 1;
        diff += 1;
      }
      idx--;
      if (idx < 1) idx = n;
    }
  }

  return result;
};

const createInitialState = (target = DEFAULT_TARGET_AMOUNT, days = DEFAULT_TOTAL_DAYS): AppState => ({
  targetAmount: target,
  totalDays: days,
  envelopeAmounts: generateEnvelopeAmounts(target, days),
  completedDays: [],
  dayData: {},
  currentDay: 1,
  drawnNumber: null,
  usedNumbers: [],
  wheelResult: null,
  finalAmount: null,
  wheelAngle: 0,
  wheelOptions: DEFAULT_WHEEL_OPTIONS,
});

const clampDay = (day: number, max: number) => Math.min(Math.max(day, 1), max + 1);

const normalizeDayData = (
  dayData: Partial<Record<number, Partial<DayData>>> | undefined,
  maxDays: number,
  envelopeAmounts: Record<number, number>
) => {
  const normalized: Record<number, DayData> = {};

  Object.entries(dayData ?? {}).forEach(([key, entry]) => {
    const num = Number(key);
    if (!Number.isInteger(num) || num < 1 || num > maxDays || !entry) return;

    const defaultBase = envelopeAmounts[num] ?? num;
    const amount = Number(entry.amount);
    const baseAmount = Number(entry.baseAmount ?? defaultBase);
    if (!Number.isFinite(amount) || amount <= 0) return;

    normalized[num] = {
      baseAmount: Number.isFinite(baseAmount) && baseAmount > 0 ? baseAmount : defaultBase,
      amount,
      bonus: entry.bonus || 'Standard',
      date: entry.date || '',
      envelopeNumber: Number(entry.envelopeNumber ?? num),
    };
  });

  return normalized;
};

const normalizeStoredState = (value: unknown): AppState | null => {
  if (!value || typeof value !== 'object') return null;
  const stored = value as Partial<AppState>;

  const totalDays = Number.isInteger(stored.totalDays) && (stored.totalDays as number) >= 5 && (stored.totalDays as number) <= 365
    ? (stored.totalDays as number)
    : DEFAULT_TOTAL_DAYS;

  const targetAmount = Number.isFinite(stored.targetAmount) && (stored.targetAmount as number) >= totalDays
    ? (stored.targetAmount as number)
    : (totalDays === 100 ? DEFAULT_TARGET_AMOUNT : totalDays * 50);

  const envelopeAmounts =
    stored.envelopeAmounts && Object.keys(stored.envelopeAmounts).length === totalDays
      ? (stored.envelopeAmounts as Record<number, number>)
      : generateEnvelopeAmounts(targetAmount, totalDays);

  const base = createInitialState(targetAmount, totalDays);
  const dayData = normalizeDayData(stored.dayData, totalDays, envelopeAmounts);

  // Collect used envelope numbers
  let usedNumbers = Array.isArray(stored.usedNumbers)
    ? stored.usedNumbers.filter((n) => Number.isInteger(n) && n >= 1 && n <= totalDays)
    : [];

  Object.keys(dayData).forEach((k) => {
    const n = Number(k);
    if (n >= 1 && n <= totalDays && !usedNumbers.includes(n)) {
      usedNumbers.push(n);
    }
  });
  usedNumbers = Array.from(new Set(usedNumbers)).sort((a, b) => a - b);

  const completedCount = usedNumbers.length;
  const completedDays = Array.from({ length: completedCount }, (_, i) => i + 1);
  const currentDay = clampDay(completedCount + 1, totalDays);

  const isLegacyWheel = (options: WheelOption[]) => {
    return options.some((opt) => {
      const l = (opt.label || '').toLowerCase();
      const c = (opt.color || '').toLowerCase();
      return (
        l.includes('free spin') ||
        l.includes('no bonus') ||
        c === '#00d4ff' ||
        c === '#ffcc00' ||
        c === '#ff2d78' ||
        c === '#00f593' ||
        c === '#a855f7' ||
        c === '#ff7a1a' ||
        c === '#2ec4b6' ||
        c === '#333355'
      );
    });
  };

  const cleanOptions =
    Array.isArray(stored.wheelOptions) &&
    stored.wheelOptions.length >= 2 &&
    !isLegacyWheel(stored.wheelOptions)
      ? stored.wheelOptions
      : DEFAULT_WHEEL_OPTIONS;

  const cleanResult =
    stored.wheelResult &&
    !stored.wheelResult.toLowerCase().includes('free spin') &&
    !stored.wheelResult.toLowerCase().includes('no bonus')
      ? stored.wheelResult
      : 'Standard (+₱0)';

  const activeDrawn =
    stored.drawnNumber && !usedNumbers.includes(stored.drawnNumber) && stored.drawnNumber <= totalDays
      ? stored.drawnNumber
      : null;
  const activeBase = activeDrawn ? (envelopeAmounts[activeDrawn] ?? activeDrawn) : 0;
  const activeFinal = activeDrawn ? computeBoosterAmount(activeBase, cleanResult) : null;

  return {
    ...base,
    targetAmount,
    totalDays,
    envelopeAmounts,
    completedDays,
    dayData,
    usedNumbers,
    currentDay,
    drawnNumber: activeDrawn,
    wheelResult: cleanResult,
    finalAmount: activeFinal,
    wheelAngle: stored.wheelAngle ?? 0,
    wheelOptions: cleanOptions,
  };
};

export function useAppState() {
  const hasHydratedFromApi = useRef(false);

  const [state, setState] = useState<AppState>(() => {
    try {
      const saved =
        localStorage.getItem(STORAGE_KEY) ||
        localStorage.getItem(LEGACY_STORAGE_KEYS[0]) ||
        localStorage.getItem(LEGACY_STORAGE_KEYS[1]);
      return saved ? normalizeStoredState(JSON.parse(saved)) ?? createInitialState() : createInitialState();
    } catch {
      return createInitialState();
    }
  });

  // Local storage persistence & API sync
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }

    const payload = {
      completedDays: state.completedDays,
      dayData: state.dayData,
      currentDay: state.currentDay,
      usedNumbers: state.usedNumbers,
      targetAmount: state.targetAmount,
      totalDays: state.totalDays,
      envelopeAmounts: state.envelopeAmounts,
      wheelOptions: state.wheelOptions,
      drawnNumber: state.drawnNumber,
      wheelResult: state.wheelResult,
      finalAmount: state.finalAmount,
      wheelAngle: state.wheelAngle,
    };

    fetch(`${API_BASE_URL}/challenge`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ state: payload }),
    }).catch(() => {
      // offline fallback
    });
  }, [state]);

  // Initial API hydration
  useEffect(() => {
    if (hasHydratedFromApi.current) return;

    fetch(`${API_BASE_URL}/challenge`, {
      headers: { Accept: 'application/json' },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload) => {
        if (!payload || !payload.state) return;
        const apiState = normalizeStoredState(payload.state);
        if (apiState) {
          hasHydratedFromApi.current = true;
          setState(apiState);
        }
      })
      .catch(() => {
        // offline fallback
      });
  }, []);

  // Action: Select a specific envelope from grid
  const selectEnvelope = useCallback((num: number) => {
    setState((prev) => {
      if (prev.usedNumbers.includes(num)) return prev;
      const baseAmt = prev.envelopeAmounts[num] ?? num;
      const final = computeBoosterAmount(baseAmt, prev.wheelResult);
      return {
        ...prev,
        drawnNumber: num,
        finalAmount: final,
      };
    });
  }, []);

  // Action: Draw a random available envelope
  const drawRandomEnvelope = useCallback(() => {
    setState((prev) => {
      const available = Array.from({ length: prev.totalDays }, (_, i) => i + 1).filter(
        (n) => !prev.usedNumbers.includes(n),
      );
      if (available.length === 0) return prev;
      const randomNum = available[Math.floor(Math.random() * available.length)];
      const baseAmt = prev.envelopeAmounts[randomNum] ?? randomNum;
      const final = computeBoosterAmount(baseAmt, prev.wheelResult);
      return {
        ...prev,
        drawnNumber: randomNum,
        finalAmount: final,
      };
    });
  }, []);

  // Action: Clear selection
  const clearSelection = useCallback(() => {
    setState((prev) => ({
      ...prev,
      drawnNumber: null,
      finalAmount: null,
      wheelResult: 'Standard (+₱0)',
    }));
  }, []);

  // Action: Set wheel result after spinning
  const setWheelResult = useCallback((result: string, angle: number) => {
    setState((prev) => {
      const baseAmt = prev.drawnNumber ? (prev.envelopeAmounts[prev.drawnNumber] ?? prev.drawnNumber) : null;
      const final = baseAmt ? computeBoosterAmount(baseAmt, result) : null;
      return {
        ...prev,
        wheelResult: result,
        wheelAngle: angle,
        finalAmount: final,
      };
    });
  }, []);

  // Action: Quick set booster (without spinning)
  const selectBooster = useCallback((boosterLabel: string) => {
    setState((prev) => {
      const baseAmt = prev.drawnNumber ? (prev.envelopeAmounts[prev.drawnNumber] ?? prev.drawnNumber) : null;
      const final = baseAmt ? computeBoosterAmount(baseAmt, boosterLabel) : null;
      return {
        ...prev,
        wheelResult: boosterLabel,
        finalAmount: final,
      };
    });
  }, []);

  // Action: Confirm and fund the selected envelope
  const confirmDeposit = useCallback(() => {
    setState((prev) => {
      if (!prev.drawnNumber) return prev;
      const envelopeNum = prev.drawnNumber;
      if (prev.usedNumbers.includes(envelopeNum)) return prev;

      const baseAmt = prev.envelopeAmounts[envelopeNum] ?? envelopeNum;
      const final = prev.finalAmount ?? baseAmt;
      const newUsed = Array.from(new Set([...prev.usedNumbers, envelopeNum])).sort((a, b) => a - b);
      const newCompletedDays = Array.from({ length: newUsed.length }, (_, i) => i + 1);
      const nowFormatted = new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });

      return {
        ...prev,
        usedNumbers: newUsed,
        completedDays: newCompletedDays,
        currentDay: clampDay(newUsed.length + 1, prev.totalDays),
        dayData: {
          ...prev.dayData,
          [envelopeNum]: {
            baseAmount: baseAmt,
            amount: final,
            bonus: prev.wheelResult || 'Standard',
            date: nowFormatted,
            envelopeNumber: envelopeNum,
          },
        },
        drawnNumber: null,
        wheelResult: 'Standard (+₱0)',
        finalAmount: null,
      };
    });
  }, []);

  // Action: Reopen / undo an envelope in case of mistake
  const reopenEnvelope = useCallback((envelopeNum: number) => {
    setState((prev) => {
      if (!prev.usedNumbers.includes(envelopeNum)) return prev;
      const newUsed = prev.usedNumbers.filter((n) => n !== envelopeNum);
      const newCompletedDays = Array.from({ length: newUsed.length }, (_, i) => i + 1);
      const newDayData = { ...prev.dayData };
      delete newDayData[envelopeNum];

      return {
        ...prev,
        usedNumbers: newUsed,
        completedDays: newCompletedDays,
        currentDay: clampDay(newUsed.length + 1, prev.totalDays),
        dayData: newDayData,
      };
    });
  }, []);

  // Action: Update wheel / booster options
  const updateWheelOptions = useCallback((opts: WheelOption[]) => {
    const cleanOptions = opts
      .map((opt) => ({ ...opt, label: opt.label.trim() }))
      .filter((opt) => opt.label.length > 0);
    if (cleanOptions.length < 2) return;
    setState((prev) => ({ ...prev, wheelOptions: cleanOptions }));
  }, []);

  // Action: Set custom savings target amount and number of days (envelopes)
  const setGoalAndDays = useCallback((target: number, days: number, resetProgress = false) => {
    setState((prev) => {
      const validDays = Math.max(5, Math.min(365, days));
      const validTarget = Math.max(validDays, target);
      const newEnvelopeAmounts = generateEnvelopeAmounts(validTarget, validDays);

      if (resetProgress) {
        return {
          ...prev,
          targetAmount: validTarget,
          totalDays: validDays,
          envelopeAmounts: newEnvelopeAmounts,
          usedNumbers: [],
          completedDays: [],
          dayData: {},
          currentDay: 1,
          drawnNumber: null,
          finalAmount: null,
        };
      }

      // Filter existing used numbers to valid range
      const newUsed = prev.usedNumbers.filter((n) => n <= validDays);
      const newDayData: Record<number, DayData> = {};
      Object.entries(prev.dayData).forEach(([key, val]) => {
        const num = Number(key);
        if (num <= validDays && val) {
          newDayData[num] = val;
        }
      });

      return {
        ...prev,
        targetAmount: validTarget,
        totalDays: validDays,
        envelopeAmounts: newEnvelopeAmounts,
        usedNumbers: newUsed,
        completedDays: Array.from({ length: newUsed.length }, (_, i) => i + 1),
        dayData: newDayData,
        currentDay: clampDay(newUsed.length + 1, validDays),
        drawnNumber: prev.drawnNumber && prev.drawnNumber <= validDays ? prev.drawnNumber : null,
        finalAmount: null,
      };
    });
  }, []);

  // Action: Reset entire challenge
  const resetChallenge = useCallback(() => {
    const initial = createInitialState(state.targetAmount, state.totalDays);
    setState(initial);
    try {
      localStorage.removeItem(STORAGE_KEY);
      LEGACY_STORAGE_KEYS.forEach((k) => localStorage.removeItem(k));
    } catch {
      // ignore
    }
    fetch(`${API_BASE_URL}/challenge`, { method: 'DELETE' }).catch(() => {
      // offline fallback
    });
  }, [state.targetAmount, state.totalDays]);

  // Computed metrics
  const totalSaved = useMemo(
    () => Object.values(state.dayData).reduce((sum, entry) => sum + (entry.amount || 0), 0),
    [state.dayData],
  );

  const completedCount = state.usedNumbers.length;
  const totalDays = state.totalDays;
  const targetAmount = state.targetAmount;
  const remainingCount = Math.max(0, totalDays - completedCount);
  const progress = Math.min(100, Math.round((completedCount / totalDays) * 100));
  const remainingAmount = Math.max(0, targetAmount - totalSaved);
  const avgPerEnvelope = completedCount > 0 ? Math.round(totalSaved / completedCount) : 0;
  const projectedTotal = avgPerEnvelope > 0 ? avgPerEnvelope * totalDays : targetAmount;

  return {
    state,
    selectEnvelope,
    drawRandomEnvelope,
    clearSelection,
    setWheelResult,
    selectBooster,
    confirmDeposit,
    reopenEnvelope,
    updateWheelOptions,
    setGoalAndDays,
    resetChallenge,
    totalSaved,
    completedCount,
    totalDays,
    targetAmount,
    remainingCount,
    progress,
    remainingAmount,
    avgPerEnvelope,
    projectedTotal,
  };
}

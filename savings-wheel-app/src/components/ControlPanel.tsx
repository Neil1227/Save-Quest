import React from "react";
import type { WheelOption } from "../hooks/Types";
import styles from "../styles/ControlPanel.module.css";

interface Props {
  selectedEnvelope: number | null;
  finalAmount: number | null;
  booster: string | null;
  completedCount: number;
  totalDays: number;
  targetAmount: number;
  envelopeAmounts: Record<number, number>;
  boosterOptions: WheelOption[];
  totalSaved: number;
  progress: number;
  onDrawRandom: () => void;
  onClearSelection: () => void;
  onSelectBooster: (booster: string) => void;
  onConfirm: () => void;
  onEditGoal?: () => void;
  children: React.ReactNode;
}

export const ControlPanel: React.FC<Props> = ({
  selectedEnvelope,
  finalAmount,
  booster,
  completedCount,
  totalDays,
  targetAmount,
  envelopeAmounts,
  boosterOptions,
  totalSaved,
  progress,
  onDrawRandom,
  onClearSelection,
  onSelectBooster,
  onConfirm,
  onEditGoal,
  children,
}) => {
  const isComplete = completedCount >= totalDays;
  const baseAmt = selectedEnvelope ? (envelopeAmounts[selectedEnvelope] ?? selectedEnvelope) : 0;
  const depositTotal = finalAmount ?? baseAmt;

  const quickBoosters = boosterOptions && boosterOptions.length > 0
    ? boosterOptions.map((o) => o.label)
    : ["Standard (+₱0)", "+₱10 Boost", "+₱20 Boost", "+₱50 Target", "Round-Up"];

  return (
    <aside className={styles.panel}>
      {/* ── Challenge Progress Summary Card ── */}
      <div className={styles.card}>
        <div className={styles.cardHeader}>
          <span className={styles.cardLabel}>Savings Goal Overview</span>
          <span className={styles.targetTotalLabel}>Goal: ₱{targetAmount.toLocaleString()}</span>
        </div>

        <div className={styles.progressHero}>
          <div className={styles.progressStat}>
            <span className={styles.heroAmount}>₱{totalSaved.toLocaleString()}</span>
            <span className={styles.heroSub}>
              {completedCount} of {totalDays} Envelopes Saved ({progress}%)
            </span>
          </div>
          <div className={styles.bar}>
            <div className={styles.fill} style={{ width: `${progress}%` }} />
          </div>
        </div>

        {onEditGoal && (
          <button
            type="button"
            onClick={onEditGoal}
            style={{
              width: '100%',
              padding: '7px 12px',
              borderRadius: 'var(--r-sm)',
              background: 'var(--bg-muted)',
              border: '1px solid var(--border)',
              color: 'var(--text-secondary)',
              fontSize: '0.76rem',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px'
            }}
          >
            ⚙️ Customize Goal &amp; Duration ({totalDays} Days · ₱{targetAmount.toLocaleString()})
          </button>
        )}
      </div>

      {/* ── Step 1: Envelope Selection Card ── */}
      <div className={styles.card}>
        <div className={styles.cardHeader}>
          <span className={styles.cardLabel}>Step 1: Choose Envelope</span>
          {selectedEnvelope && (
            <button
              className={styles.clearBtn}
              onClick={onClearSelection}
              aria-label="Clear selected envelope"
            >
              Clear
            </button>
          )}
        </div>

        {selectedEnvelope ? (
          <div className={styles.selectedEnvelopeBox}>
            <div className={styles.selectedBadge}>Envelope #{selectedEnvelope}</div>
            <div className={styles.selectedBaseAmt}>Base Target: ₱{baseAmt.toLocaleString()}</div>
            <p className={styles.selectedHint}>
              Spin the wheel below or pick a booster before confirming your deposit.
            </p>
          </div>
        ) : (
          <div className={styles.unselectedBox}>
            <p className={styles.unselectedText}>
              Click any envelope on the grid, or draw one at random:
            </p>
            <button
              className={styles.drawBtn}
              onClick={onDrawRandom}
              disabled={isComplete}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                <path d="M16 8h.01" />
                <path d="M8 8h.01" />
                <path d="M8 16h.01" />
                <path d="M16 16h.01" />
                <path d="M12 12h.01" />
              </svg>
              Draw Random Envelope
            </button>
          </div>
        )}
      </div>

      {/* ── Step 2: Optional Savings Booster & Rotary Wheel ── */}
      <div className={styles.card}>
        <div className={styles.cardHeader}>
          <span className={styles.cardLabel}>Step 2: Optional Booster</span>
        </div>

        <div className={styles.boosterQuickList}>
          {quickBoosters.map((b) => {
            const isSelected = (booster || "Standard (+₱0)") === b;
            return (
              <button
                key={b}
                className={`${styles.boosterChip} ${isSelected ? styles.boosterChipActive : ""}`}
                onClick={() => onSelectBooster(b)}
                disabled={!selectedEnvelope}
              >
                {b}
              </button>
            );
          })}
        </div>

        {/* Minimalist Rotary Wheel Component */}
        {children}
      </div>

      {/* ── Step 3: Deposit Summary & Confirmation Card ── */}
      <div className={`${styles.card} ${styles.depositCard}`}>
        <div className={styles.cardHeader}>
          <span className={styles.cardLabel}>Step 3: Deposit Summary</span>
        </div>

        <div className={styles.depositSummary}>
          <div className={styles.summaryRow}>
            <span className={styles.summaryLabel}>Base Envelope</span>
            <span className={styles.summaryVal}>
              {selectedEnvelope ? `₱${baseAmt.toLocaleString()}` : "—"}
            </span>
          </div>
          <div className={styles.summaryRow}>
            <span className={styles.summaryLabel}>Booster</span>
            <span className={styles.summaryValAccent}>
              {selectedEnvelope ? (booster ?? "Standard (+₱0)") : "—"}
            </span>
          </div>
          <div className={styles.divider} />
          <div className={styles.summaryTotalRow}>
            <span className={styles.summaryTotalLabel}>Total to Deposit</span>
            <span className={styles.summaryTotalVal}>
              ₱{selectedEnvelope ? depositTotal.toLocaleString() : "—"}
            </span>
          </div>
        </div>

        <button
          className={styles.confirmBtn}
          onClick={onConfirm}
          disabled={!selectedEnvelope || isComplete}
        >
          {isComplete
            ? "Challenge Complete!"
            : selectedEnvelope
            ? `Record Deposit (₱${depositTotal.toLocaleString()})`
            : "Select an Envelope First"}
        </button>
      </div>
    </aside>
  );
};

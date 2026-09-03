import React, { useState } from "react";
import type { DayData, GridViewMode } from "../hooks/Types";
import styles from "../styles/SavingGrid.module.css";

interface Props {
  usedNumbers: number[];
  dayData: Record<number, DayData>;
  selectedEnvelope: number | null;
  totalDays: number;
  targetAmount: number;
  envelopeAmounts: Record<number, number>;
  progress: number;
  totalSaved: number;
  onSelectEnvelope: (envelopeNum: number) => void;
  onInspectEnvelope: (envelopeNum: number) => void;
  onEditGoal?: () => void;
}

export const SavingsGrid: React.FC<Props> = ({
  usedNumbers,
  dayData,
  selectedEnvelope,
  totalDays,
  targetAmount,
  envelopeAmounts,
  progress,
  totalSaved,
  onSelectEnvelope,
  onInspectEnvelope,
  onEditGoal,
}) => {
  const [viewMode, setViewMode] = useState<GridViewMode>("envelopes");

  const completedList = Object.values(dayData).sort((a, b) => {
    return (a.envelopeNumber ?? a.baseAmount) - (b.envelopeNumber ?? b.baseAmount);
  });

  return (
    <section className={styles.section}>
      <div className={styles.sectionHeader}>
        <div>
          <div className={styles.eyebrow}>Envelope Tracker</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <h2 className={styles.sectionTitle} style={{ margin: 0 }}>
              {totalDays} Envelopes{" "}
              <span className={styles.targetLabel}>
                (Goal: ₱{targetAmount.toLocaleString()} · Saved: ₱{totalSaved.toLocaleString()})
              </span>
            </h2>
            {onEditGoal && (
              <button
                type="button"
                onClick={onEditGoal}
                style={{
                  padding: '4px 10px',
                  borderRadius: 'var(--r-full)',
                  background: 'var(--accent-surface)',
                  border: '1px solid var(--accent-border)',
                  color: 'var(--accent-dark)',
                  fontSize: '0.74rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px'
                }}
              >
                ✏️ Customize Goal &amp; Days
              </button>
            )}
          </div>
        </div>

        <div className={styles.headerRight}>
          <div className={styles.viewToggle}>
            <button
              className={`${styles.toggleBtn} ${viewMode === "envelopes" ? styles.toggleActive : ""}`}
              onClick={() => setViewMode("envelopes")}
            >
              Grid (1–{totalDays})
            </button>
            <button
              className={`${styles.toggleBtn} ${viewMode === "ledger" ? styles.toggleActive : ""}`}
              onClick={() => setViewMode("ledger")}
            >
              Ledger ({usedNumbers.length})
            </button>
          </div>

          <div className={styles.progressWrap}>
            <div className={styles.progressBar}>
              <div
                className={styles.progressFill}
                style={{ width: `${progress}%` }}
              />
            </div>
            <span className={styles.progressText}>{progress}%</span>
          </div>
        </div>
      </div>

      <div className={styles.legend}>
        <span className={styles.legendItem}>
          <span className={`${styles.legendDot} ${styles.dotDone}`} />
          Completed ({usedNumbers.length})
        </span>
        <span className={styles.legendItem}>
          <span className={`${styles.legendDot} ${styles.dotSelected}`} />
          Selected
        </span>
        <span className={styles.legendItem}>
          <span className={`${styles.legendDot} ${styles.dotAvailable}`} />
          Available ({Math.max(0, totalDays - usedNumbers.length)})
        </span>
      </div>

      {viewMode === "envelopes" ? (
        <div className={styles.grid}>
          {Array.from({ length: totalDays }, (_, i) => i + 1).map((envelopeNum) => {
            const isDone = usedNumbers.includes(envelopeNum);
            const isSelected = selectedEnvelope === envelopeNum;
            const data = dayData[envelopeNum];
            const baseAmt = envelopeAmounts[envelopeNum] ?? envelopeNum;

            return (
              <button
                key={envelopeNum}
                className={[
                  styles.cell,
                  isDone ? styles.done : "",
                  isSelected ? styles.selected : "",
                ].join(" ")}
                onClick={() => {
                  if (isDone) {
                    onInspectEnvelope(envelopeNum);
                  } else {
                    onSelectEnvelope(envelopeNum);
                  }
                }}
                title={
                  isDone
                    ? `Envelope #${envelopeNum}: Saved ₱${data?.amount ?? baseAmt} on ${data?.date ?? "completed"}`
                    : `Envelope #${envelopeNum}: Click to select and save ₱${baseAmt.toLocaleString()}`
                }
              >
                <span className={styles.cellNumber}>{envelopeNum}</span>
                <span className={styles.cellAmount}>
                  {isDone ? `₱${data?.amount ?? baseAmt}` : `₱${baseAmt.toLocaleString()}`}
                </span>
                {isDone && (
                  <span className={styles.cellCheckmark} aria-hidden="true">
                    ✓
                  </span>
                )}
                {isSelected && !isDone && (
                  <span className={styles.cellSelectedTag}>Ready</span>
                )}
              </button>
            );
          })}
        </div>
      ) : (
        <div className={styles.ledgerWrap}>
          {completedList.length === 0 ? (
            <div className={styles.emptyLedger}>
              <p className={styles.emptyTitle}>No deposits recorded yet</p>
              <p className={styles.emptySubtitle}>
                Select any envelope on the grid or click "Draw Random" to start your {totalDays}-day journey.
              </p>
            </div>
          ) : (
            <table className={styles.ledgerTable}>
              <thead>
                <tr>
                  <th>Envelope</th>
                  <th>Base Target</th>
                  <th>Booster Applied</th>
                  <th>Total Saved</th>
                  <th>Date Recorded</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {completedList.map((entry) => {
                  const num = entry.envelopeNumber ?? entry.baseAmount;
                  return (
                    <tr key={num}>
                      <td>
                        <strong>#{num}</strong>
                      </td>
                      <td>₱{entry.baseAmount.toLocaleString()}</td>
                      <td>
                        <span className={styles.ledgerBadge}>{entry.bonus}</span>
                      </td>
                      <td className={styles.ledgerAmount}>
                        ₱{entry.amount.toLocaleString()}
                      </td>
                      <td className={styles.ledgerDate}>{entry.date || "—"}</td>
                      <td>
                        <button
                          className={styles.ledgerInspectBtn}
                          onClick={() => onInspectEnvelope(num)}
                        >
                          View / Undo
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      )}
    </section>
  );
};

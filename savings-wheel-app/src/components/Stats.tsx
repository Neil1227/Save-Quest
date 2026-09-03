import React from "react";
import { ProgressRing } from "./ProgressRing";
import styles from "../styles/Stats.module.css";

interface Props {
  completedCount: number;
  totalSaved: number;
  progress: number;
  remainingAmount: number;
  avgPerEnvelope: number;
  projectedTotal: number;
}

export const Stats: React.FC<Props> = ({
  completedCount,
  totalSaved,
  progress,
  remainingAmount,
  avgPerEnvelope,
  projectedTotal,
}) => {
  const remainingEnvelopes = Math.max(0, 100 - completedCount);

  const milestones = [
    { label: "Quarter 1", envelopes: 25, reached: completedCount >= 25 },
    { label: "Halfway", envelopes: 50, reached: completedCount >= 50 },
    { label: "Quarter 3", envelopes: 75, reached: completedCount >= 75 },
    { label: "Goal Complete", envelopes: 100, reached: completedCount >= 100 },
  ];

  return (
    <section className={styles.section}>
      <div className={styles.card}>
        <div className={styles.cardHeader}>
          <span className={styles.cardEyebrow}>Financial Overview</span>
          <span className={styles.cardTarget}>Base Goal: ₱5,050</span>
        </div>
        <ProgressRing
          completedDays={completedCount}
          totalSaved={totalSaved}
          progress={progress}
          size="lg"
        />
      </div>

      <div className={styles.tilesGrid}>
        <div className={styles.tile}>
          <span className={styles.tileLabel}>Envelopes Saved</span>
          <span className={styles.tileValueAccent}>
            {completedCount} <span className={styles.tileTotal}>/ 100</span>
          </span>
          <span className={styles.tileSubtext}>{remainingEnvelopes} envelopes remaining</span>
        </div>

        <div className={styles.tile}>
          <span className={styles.tileLabel}>Total Saved</span>
          <span className={styles.tileValue}>₱{totalSaved.toLocaleString()}</span>
          <span className={styles.tileSubtext}>Target: ₱5,050 base</span>
        </div>

        <div className={styles.tile}>
          <span className={styles.tileLabel}>Remaining to Goal</span>
          <span className={styles.tileValue}>₱{remainingAmount.toLocaleString()}</span>
          <span className={styles.tileSubtext}>to achieve base goal</span>
        </div>

        <div className={styles.tile}>
          <span className={styles.tileLabel}>Average Deposit</span>
          <span className={styles.tileValue}>₱{avgPerEnvelope.toLocaleString()}</span>
          <span className={styles.tileSubtext}>Projected: ₱{projectedTotal.toLocaleString()}</span>
        </div>
      </div>

      {/* ── Milestones Tracker ── */}
      <div className={styles.card}>
        <div className={styles.cardHeader}>
          <span className={styles.cardEyebrow}>Challenge Milestones</span>
        </div>
        <div className={styles.milestonesList}>
          {milestones.map((m) => (
            <div
              key={m.label}
              className={`${styles.milestoneItem} ${m.reached ? styles.milestoneReached : ""}`}
            >
              <div className={styles.milestoneIcon}>
                {m.reached ? "✓" : "○"}
              </div>
              <div className={styles.milestoneContent}>
                <span className={styles.milestoneTitle}>{m.label}</span>
                <span className={styles.milestoneDesc}>{m.envelopes} Envelopes</span>
              </div>
              <span className={styles.milestoneStatus}>
                {m.reached ? "Achieved" : `${Math.max(0, m.envelopes - completedCount)} left`}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

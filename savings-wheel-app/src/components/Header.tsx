import React from "react";
import styles from "../styles/Header.module.css";

interface Props {
  totalSaved: number;
  completedCount: number;
  totalDays: number;
  targetAmount: number;
  progress: number;
  onSettingsClick: () => void;
  onGoalClick: () => void;
}

export const Header: React.FC<Props> = ({
  totalSaved,
  completedCount,
  totalDays,
  targetAmount,
  progress,
  onSettingsClick,
  onGoalClick,
}) => (
  <header className={styles.header}>
    <div className={styles.left}>
      <div
        className={styles.brand}
        onClick={onGoalClick}
        title="Click to customize Goal & Duration"
      >
        <span className={styles.brandBadge}>
          <span className={styles.brandDot} />
          {totalDays}
        </span>
        <div className={styles.brandText}>
          <span className={styles.brandTitle}>SaveQuest</span>
          <span className={styles.brandSubtitle}>
            {totalDays}-Day Challenge · ₱{targetAmount.toLocaleString()}
          </span>
        </div>
      </div>
    </div>

    <div className={styles.right}>
      <div className={styles.statGroup}>
        {/* Goal Pill: hidden on <= 860px */}
        <button
          type="button"
          onClick={onGoalClick}
          className={`${styles.statPill} ${styles.statPillGoal}`}
          title="Set target savings amount and duration"
        >
          <span className={styles.statLabel}>Goal</span>
          <span className={styles.statValue}>₱{targetAmount.toLocaleString()}</span>
        </button>

        {/* Total Saved Pill: hidden on <= 640px */}
        <div className={`${styles.statPill} ${styles.statPillSaved}`}>
          <span className={styles.statLabel}>Total Saved</span>
          <span className={styles.statValue}>₱{totalSaved.toLocaleString()}</span>
        </div>

        {/* Completed Count Pill: hidden on <= 480px */}
        <div className={`${styles.statPill} ${styles.statPillCompleted}`}>
          <span className={styles.statLabel}>Completed</span>
          <span className={styles.statValueAccent}>
            {completedCount}<span className={styles.statTotal}>/{totalDays}</span>
          </span>
        </div>

        {/* Progress percent badge */}
        <div className={styles.progressPill}>
          <span className={styles.progressPercent}>{progress}%</span>
        </div>
      </div>

      <button
        className={styles.settingsBtn}
        aria-label="Settings & Boosters"
        onClick={onSettingsClick}
        title="Settings & Boosters"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
        </svg>
      </button>
    </div>
  </header>
);

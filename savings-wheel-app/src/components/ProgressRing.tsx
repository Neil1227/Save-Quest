import React from "react";
import styles from "../styles/ProgressRing.module.css";

interface Props {
  completedDays: number;
  totalSaved: number;
  progress: number;
  size?: "sm" | "lg";
}

export const ProgressRing: React.FC<Props> = ({
  completedDays,
  totalSaved,
  progress,
  size = "sm",
}) => {
  const remainingEnvelopes = Math.max(0, 100 - completedDays);
  const avgPerDay = completedDays > 0 ? Math.round(totalSaved / completedDays) : 0;
  const projectedTotal = avgPerDay > 0 ? avgPerDay * 100 : 5050;

  const r = size === "lg" ? 54 : 38;
  const cx = size === "lg" ? 64 : 46;
  const vb = size === "lg" ? "0 0 128 128" : "0 0 92 92";
  const mainW = size === "lg" ? 8 : 6;
  const pctSize = size === "lg" ? 22 : 16;
  const lblSize = size === "lg" ? 9 : 7.5;
  const pctY = size === "lg" ? 60 : 44;
  const lblY = size === "lg" ? 78 : 58;
  const circumference = 2 * Math.PI * r;
  const dashOffset = circumference - (progress / 100) * circumference;

  return (
    <div className={styles.wrap}>
      <div className={styles.body}>
        <div className={`${styles.ringWrap} ${size === "lg" ? styles.ringLg : styles.ringSm}`}>
          <svg viewBox={vb} className={styles.ringSvg}>
            {/* Background Track */}
            <circle
              cx={cx}
              cy={cx}
              r={r}
              fill="none"
              stroke="#f4f4f5"
              strokeWidth={mainW}
            />

            {/* Progress Stroke in Forest Emerald */}
            <circle
              cx={cx}
              cy={cx}
              r={r}
              fill="none"
              stroke="#059669"
              strokeWidth={mainW}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              transform={`rotate(-90 ${cx} ${cx})`}
              style={{ transition: "stroke-dashoffset 0.6s ease" }}
            />

            <text
              x={cx}
              y={pctY}
              textAnchor="middle"
              fill="#18181b"
              fontSize={pctSize}
              fontFamily="var(--f-display)"
              fontWeight="800"
            >
              {progress}%
            </text>
            <text
              x={cx}
              y={lblY}
              textAnchor="middle"
              fill="#71717a"
              fontSize={lblSize}
              fontFamily="var(--f-body)"
              fontWeight="600"
              letterSpacing="0.05em"
            >
              SAVED
            </text>
          </svg>
        </div>

        <div className={styles.statsList}>
          <div className={styles.statRow}>
            <span className={styles.dot} style={{ background: "#059669" }} />
            <span className={styles.label}>Envelopes saved</span>
            <span className={styles.val}>{completedDays} / 100</span>
          </div>

          <div className={styles.statRow}>
            <span className={styles.dot} style={{ background: "#71717a" }} />
            <span className={styles.label}>Remaining</span>
            <span className={styles.val}>{remainingEnvelopes} envelopes</span>
          </div>

          <div className={styles.statRow}>
            <span className={styles.dot} style={{ background: "#d97706" }} />
            <span className={styles.label}>Projected total</span>
            <span className={styles.val}>₱{projectedTotal.toLocaleString()}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

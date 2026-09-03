import React, { useState, useMemo } from 'react';
import styles from '../styles/GoalModal.module.css';

interface GoalModalProps {
  open: boolean;
  currentTarget: number;
  currentDays: number;
  completedCount: number;
  onClose: () => void;
  onSave: (targetAmount: number, totalDays: number, resetProgress: boolean) => void;
}

const PRESETS = [
  { name: 'Classic 100-Day', target: 5050, days: 100 },
  { name: '10K Century', target: 10000, days: 100 },
  { name: '30-Day Sprint', target: 5000, days: 30 },
  { name: '50-Day Momentum', target: 15000, days: 50 },
  { name: 'Quarter Target', target: 25000, days: 90 },
  { name: 'Big 50K Year', target: 50000, days: 100 },
];

export const GoalModal: React.FC<GoalModalProps> = ({
  open,
  currentTarget,
  currentDays,
  completedCount,
  onClose,
  onSave,
}) => {
  const [targetStr, setTargetStr] = useState(() => currentTarget.toString());
  const [daysStr, setDaysStr] = useState(() => currentDays.toString());
  const [resetProgress, setResetProgress] = useState(false);

  // Sync with current props when opened
  React.useEffect(() => {
    if (open) {
      setTargetStr(currentTarget.toString());
      setDaysStr(currentDays.toString());
      setResetProgress(false);
    }
  }, [open, currentTarget, currentDays]);

  const target = Math.max(100, parseInt(targetStr, 10) || 5050);
  const days = Math.max(5, Math.min(365, parseInt(daysStr, 10) || 100));

  const statsPreview = useMemo(() => {
    const avg = Math.round(target / days);
    const minVal = Math.max(1, Math.floor(avg * 0.25));
    const maxVal = Math.max(minVal + 1, Math.round((2 * target) / days - minVal));
    return { avg, minVal, maxVal };
  }, [target, days]);

  if (!open) return null;

  const handleApplyPreset = (pTarget: number, pDays: number) => {
    setTargetStr(pTarget.toString());
    setDaysStr(pDays.toString());
  };

  const handleSave = () => {
    onSave(target, days, resetProgress);
    onClose();
  };

  return (
    <div className="modal-overlay" style={{
      position: 'fixed',
      inset: 0,
      zIndex: 250,
      background: 'rgba(15, 23, 42, 0.45)',
      backdropFilter: 'blur(6px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '16px'
    }}>
      <div style={{
        background: '#ffffff',
        border: '1px solid var(--border)',
        borderRadius: 'var(--r-lg)',
        padding: '24px',
        maxWidth: '480px',
        width: '100%',
        boxShadow: '0 20px 40px rgba(0,0,0,0.15)',
        animation: 'slideUp 0.2s ease',
        boxSizing: 'border-box'
      }}>
        <div className={styles.header}>
          <span className={styles.badge}>Challenge Planner</span>
          <button className={styles.closeBtn} onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        <h3 className={styles.title}>Set Target &amp; Duration</h3>
        <p className={styles.subtitle}>
          Customize your savings goal and challenge days. Envelopes will automatically recalculate and distribute to reach your exact target.
        </p>

        {/* Quick Presets */}
        <div className={styles.presetSection}>
          <span className={styles.sectionLabel}>Popular Challenge Presets</span>
          <div className={styles.presetGrid}>
            {PRESETS.map((p) => {
              const isActive = target === p.target && days === p.days;
              return (
                <button
                  key={p.name}
                  type="button"
                  className={`${styles.presetBtn} ${isActive ? styles.presetBtnActive : ''}`}
                  onClick={() => handleApplyPreset(p.target, p.days)}
                >
                  <span className={styles.presetName}>{p.name}</span>
                  <span className={styles.presetMeta}>
                    ₱{p.target.toLocaleString()} · {p.days} Days
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Custom Inputs */}
        <div className={styles.inputGrid}>
          <div className={styles.inputGroup}>
            <label className={styles.inputLabel}>Savings Goal</label>
            <div className={styles.inputWrap}>
              <span className={styles.inputPrefix}>₱</span>
              <input
                type="number"
                min="100"
                step="100"
                className={styles.inputField}
                value={targetStr}
                onChange={(e) => setTargetStr(e.target.value)}
                placeholder="5050"
              />
            </div>
          </div>

          <div className={styles.inputGroup}>
            <label className={styles.inputLabel}>Duration (Envelopes)</label>
            <div className={styles.inputWrap}>
              <input
                type="number"
                min="5"
                max="365"
                className={`${styles.inputField} ${styles.inputFieldNoPrefix}`}
                value={daysStr}
                onChange={(e) => setDaysStr(e.target.value)}
                placeholder="100"
              />
            </div>
          </div>
        </div>

        {/* Calculation Preview */}
        <div className={styles.previewBox}>
          <div className={styles.previewStat}>
            <span className={styles.previewStatLabel}>Daily Average</span>
            <span className={`${styles.previewStatVal} ${styles.previewStatValAccent}`}>
              ₱{statsPreview.avg.toLocaleString()}
            </span>
          </div>
          <div className={styles.previewStat}>
            <span className={styles.previewStatLabel}>Min Envelope</span>
            <span className={styles.previewStatVal}>
              ₱{statsPreview.minVal.toLocaleString()}
            </span>
          </div>
          <div className={styles.previewStat}>
            <span className={styles.previewStatLabel}>Max Envelope</span>
            <span className={styles.previewStatVal}>
              ₱{statsPreview.maxVal.toLocaleString()}
            </span>
          </div>
        </div>

        {/* Reset progress toggle if existing envelopes are saved */}
        {completedCount > 0 && (
          <label className={styles.checkboxWrap}>
            <input
              type="checkbox"
              className={styles.checkboxInput}
              checked={resetProgress}
              onChange={(e) => setResetProgress(e.target.checked)}
            />
            <span className={styles.checkboxLabel}>
              Clear {completedCount} recorded envelopes and start fresh
            </span>
          </label>
        )}

        <div className={styles.actions}>
          <button className={styles.cancelBtn} onClick={onClose}>
            Cancel
          </button>
          <button className={styles.saveBtn} onClick={handleSave}>
            Apply &amp; Update Envelopes
          </button>
        </div>
      </div>
    </div>
  );
};

import React, { useState, useEffect } from "react";
import type { DayData, WheelOption } from "../hooks/Types";
import styles from "../styles/Modals.module.css";

interface OverlayProps {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  maxWidth?: number;
}

const Overlay: React.FC<OverlayProps> = ({
  open,
  onClose,
  children,
  maxWidth = 440,
}) => {
  if (!open) return null;

  return (
    <div
      className={styles.overlay}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={styles.box} style={{ maxWidth }} role="dialog" aria-modal="true">
        {children}
      </div>
    </div>
  );
};

/* ── Confirm Deposit Modal ── */
interface ConfirmModalProps {
  open: boolean;
  selectedEnvelope: number | null;
  booster: string | null;
  finalAmount: number | null;
  onClose: () => void;
  onConfirm: () => void;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  open,
  selectedEnvelope,
  booster,
  finalAmount,
  onClose,
  onConfirm,
}) => {
  const base = selectedEnvelope ?? 0;
  const total = finalAmount ?? base;

  return (
    <Overlay open={open} onClose={onClose}>
      <div className={styles.header}>
        <span className={styles.badge}>Confirm Contribution</span>
        <button className={styles.closeBtn} onClick={onClose} aria-label="Close">
          ✕
        </button>
      </div>

      <h3 className={styles.title}>Record Envelope #{selectedEnvelope}</h3>
      <p className={styles.subtitle}>
        Verify your contribution details below to mark this envelope as completed.
      </p>

      <div className={styles.breakdown}>
        <div className={styles.bRow}>
          <span className={styles.bLabel}>Envelope Number</span>
          <span className={styles.bValue}>#{selectedEnvelope}</span>
        </div>
        <div className={styles.bRow}>
          <span className={styles.bLabel}>Base Amount</span>
          <span className={styles.bValue}>₱{base}</span>
        </div>
        <div className={styles.bRow}>
          <span className={styles.bLabel}>Booster Applied</span>
          <span className={`${styles.bValue} ${styles.accent}`}>
            {booster ?? "Standard (+₱0)"}
          </span>
        </div>
        <div className={styles.divider} />
        <div className={styles.bRowTotal}>
          <span className={styles.bLabelTotal}>Total Deposit</span>
          <span className={styles.bValueTotal}>₱{total.toLocaleString()}</span>
        </div>
      </div>

      <div className={styles.actions}>
        <button className={styles.cancelBtn} onClick={onClose}>
          Cancel
        </button>
        <button className={styles.confirmBtn} onClick={onConfirm}>
          Confirm Deposit (₱{total.toLocaleString()})
        </button>
      </div>
    </Overlay>
  );
};

/* ── Envelope Detail & Reopen Modal ── */
interface DayDetailModalProps {
  open: boolean;
  envelopeNum: number | null;
  dayData: Record<number, DayData>;
  onClose: () => void;
  onReopen: (envelopeNum: number) => void;
}

export const DayDetailModal: React.FC<DayDetailModalProps> = ({
  open,
  envelopeNum,
  dayData,
  onClose,
  onReopen,
}) => {
  if (!envelopeNum) return null;
  const data = dayData[envelopeNum];

  return (
    <Overlay open={open} onClose={onClose}>
      <div className={styles.header}>
        <span className={styles.badgeDone}>Completed Envelope</span>
        <button className={styles.closeBtn} onClick={onClose} aria-label="Close">
          ✕
        </button>
      </div>

      <h3 className={styles.title}>Envelope #{envelopeNum}</h3>
      <p className={styles.subtitle}>
        {data?.date ? `Recorded on ${data.date}` : "Deposit completed"}
      </p>

      <div className={styles.breakdown}>
        <div className={styles.bRow}>
          <span className={styles.bLabel}>Base Target</span>
          <span className={styles.bValue}>₱{data?.baseAmount ?? envelopeNum}</span>
        </div>
        <div className={styles.bRow}>
          <span className={styles.bLabel}>Booster</span>
          <span className={styles.bValue}>{data?.bonus ?? "Standard"}</span>
        </div>
        <div className={styles.bRow}>
          <span className={styles.bLabel}>Date Saved</span>
          <span className={styles.bValue}>{data?.date || "—"}</span>
        </div>
        <div className={styles.divider} />
        <div className={styles.bRowTotal}>
          <span className={styles.bLabelTotal}>Amount Saved</span>
          <span className={styles.bValueTotal}>₱{(data?.amount ?? envelopeNum).toLocaleString()}</span>
        </div>
      </div>

      <div className={styles.detailActions}>
        <button
          className={styles.reopenBtn}
          onClick={() => {
            const ok = window.confirm(
              `Reopen Envelope #${envelopeNum}? This will remove this ₱${data?.amount ?? envelopeNum} deposit from your challenge.`
            );
            if (ok) {
              onReopen(envelopeNum);
              onClose();
            }
          }}
        >
          Undo Deposit / Reopen Envelope
        </button>
        <button className={styles.cancelBtn} onClick={onClose}>
          Close
        </button>
      </div>
    </Overlay>
  );
};

/* ── Booster Wheel Edit Modal ── */
interface WheelEditModalProps {
  open: boolean;
  options: WheelOption[];
  onClose: () => void;
  onSave: (opts: WheelOption[]) => void;
}

// Minimalist, non-blue color palette
const CLEAN_PALETTE = [
  "#71717a",
  "#52525b",
  "#3f3f46",
  "#27272a",
  "#18181b",
  "#059669",
  "#10b981",
  "#047857",
  "#065f46",
  "#d97706",
];

export const WheelEditModal: React.FC<WheelEditModalProps> = ({
  open,
  options: initial,
  onClose,
  onSave,
}) => {
  const [opts, setOpts] = useState<WheelOption[]>(initial);

  useEffect(() => {
    if (open) {
      setOpts(initial);
    }
  }, [open, initial]);

  const addOption = () => {
    if (opts.length >= 12) return;
    const color = CLEAN_PALETTE[opts.length % CLEAN_PALETTE.length];
    setOpts([...opts, { label: "+₱25 Boost", color }]);
  };

  const removeOption = (idx: number) => {
    if (opts.length <= 2) return;
    setOpts(opts.filter((_, i) => i !== idx));
  };

  const updateLabel = (idx: number, label: string) => {
    setOpts(opts.map((o, i) => (i === idx ? { ...o, label } : o)));
  };

  const updateColor = (idx: number, color: string) => {
    setOpts(opts.map((o, i) => (i === idx ? { ...o, color } : o)));
  };

  const applyPreset = (presetOpts: WheelOption[]) => {
    setOpts(presetOpts);
  };

  return (
    <Overlay open={open} onClose={onClose} maxWidth={480}>
      <div className={styles.header}>
        <span className={styles.badge}>Customization</span>
        <button className={styles.closeBtn} onClick={onClose} aria-label="Close">
          ✕
        </button>
      </div>

      <h3 className={styles.title}>Booster Options</h3>
      <p className={styles.subtitle}>
        Customize the booster choices used by the rotary selector (2 to 12 options). Supports multipliers (e.g. 2x), percentages (+10%), additions (+₱50), and Round-Up.
      </p>

      {/* Quick Booster Presets */}
      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '14px' }}>
        <button
          type="button"
          onClick={() =>
            applyPreset([
              { label: 'Standard (+₱0)', color: '#71717a' },
              { label: '+₱10 Boost', color: '#059669' },
              { label: '+₱20 Boost', color: '#27272a' },
              { label: '+₱50 Target', color: '#047857' },
              { label: 'Round-Up', color: '#52525b' },
              { label: '1.2x Multiplier', color: '#10b981' },
            ])
          }
          style={{
            fontSize: '0.72rem',
            fontWeight: 700,
            padding: '4px 8px',
            borderRadius: 'var(--r-sm)',
            background: 'var(--bg-muted)',
            border: '1px solid var(--border)',
            cursor: 'pointer'
          }}
        >
          Balanced Default
        </button>
        <button
          type="button"
          onClick={() =>
            applyPreset([
              { label: 'Standard (+₱0)', color: '#71717a' },
              { label: '1.2x Multiplier', color: '#10b981' },
              { label: '1.5x Multiplier', color: '#059669' },
              { label: '2x Double', color: '#047857' },
              { label: 'Round-Up', color: '#52525b' },
            ])
          }
          style={{
            fontSize: '0.72rem',
            fontWeight: 700,
            padding: '4px 8px',
            borderRadius: 'var(--r-sm)',
            background: 'var(--bg-muted)',
            border: '1px solid var(--border)',
            cursor: 'pointer'
          }}
        >
          Multipliers (2x/1.5x)
        </button>
        <button
          type="button"
          onClick={() =>
            applyPreset([
              { label: 'Standard (+₱0)', color: '#71717a' },
              { label: '+₱25 Boost', color: '#059669' },
              { label: '+₱50 Target', color: '#047857' },
              { label: '+₱100 Stretch', color: '#18181b' },
              { label: '+₱200 Epic', color: '#065f46' },
            ])
          }
          style={{
            fontSize: '0.72rem',
            fontWeight: 700,
            padding: '4px 8px',
            borderRadius: 'var(--r-sm)',
            background: 'var(--bg-muted)',
            border: '1px solid var(--border)',
            cursor: 'pointer'
          }}
        >
          High Cash Boosts
        </button>
      </div>

      <div className={styles.optsList}>
        {opts.map((opt, i) => (
          <div key={i} className={styles.optRow}>
            <div className={styles.colorPickerWrap}>
              <div
                className={styles.colorSample}
                style={{ backgroundColor: opt.color }}
              />
              <select
                className={styles.colorSelect}
                value={opt.color}
                onChange={(e) => updateColor(i, e.target.value)}
                aria-label="Option color"
              >
                {CLEAN_PALETTE.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <input
              type="text"
              className={styles.optInput}
              value={opt.label}
              maxLength={20}
              onChange={(e) => updateLabel(i, e.target.value)}
              placeholder="Booster label (e.g. +₱20)"
            />

            <button
              className={styles.removeBtn}
              onClick={() => removeOption(i)}
              disabled={opts.length <= 2}
              title="Remove option"
            >
              ✕
            </button>
          </div>
        ))}
      </div>

      <div className={styles.modalFooter}>
        <button
          className={styles.addBtn}
          onClick={addOption}
          disabled={opts.length >= 12}
        >
          + Add Option
        </button>

        <div className={styles.actionsRight}>
          <button className={styles.cancelBtn} onClick={onClose}>
            Cancel
          </button>
          <button
            className={styles.confirmBtn}
            onClick={() => {
              onSave(opts);
              onClose();
            }}
          >
            Save Boosters
          </button>
        </div>
      </div>
    </Overlay>
  );
};

import React from "react";
import styles from "../styles/Celebration.module.css";

interface Props {
  visible: boolean;
  envelopeNum: number;
  amount: number;
}

export const Celebration: React.FC<Props> = ({ visible, envelopeNum, amount }) => {
  if (!visible) return null;

  return (
    <div className={styles.toastWrap} role="status" aria-live="polite">
      <div className={styles.toast}>
        <div className={styles.iconBox}>
          ✓
        </div>
        <div className={styles.toastText}>
          <div className={styles.toastTitle}>Deposit Recorded</div>
          <div className={styles.toastSub}>
            Envelope #{envelopeNum} stamped with ₱{amount.toLocaleString()}
          </div>
        </div>
      </div>
    </div>
  );
};

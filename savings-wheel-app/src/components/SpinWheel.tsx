import React, { useCallback, useEffect, useRef, useState } from "react";
import type { WheelOption } from "../hooks/Types";
import styles from "../styles/SpinWheel.module.css";

interface Props {
  options: WheelOption[];
  angle: number;
  isLocked: boolean;
  result: string | null;
  onSpinComplete: (result: string, angle: number) => void;
  onEditClick: () => void;
}

export const SpinWheel: React.FC<Props> = ({
  options,
  angle,
  isLocked,
  result,
  onSpinComplete,
  onEditClick,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const spinningRef = useRef(false);
  const currentAngleRef = useRef(angle);
  const [spinning, setSpinning] = useState(false);

  const drawWheel = useCallback(
    (a: number) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const size = canvas.width;
      const cx = size / 2;
      const cy = size / 2;
      const r = cx - 6;
      const n = options.length;
      const slice = (2 * Math.PI) / n;

      ctx.clearRect(0, 0, size, size);

      // Slices
      options.forEach((opt, i) => {
        const s = a + i * slice;
        const e = s + slice;

        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, r, s, e);
        ctx.closePath();
        ctx.fillStyle = opt.color;
        ctx.fill();

        // Subtle slice border
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Slice text
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(s + slice / 2);
        ctx.textAlign = "right";

        // Determine contrast text color
        const isDark =
          opt.color === "#18181b" ||
          opt.color === "#27272a" ||
          opt.color === "#3f3f46" ||
          opt.color === "#52525b" ||
          opt.color === "#71717a" ||
          opt.color === "#047857" ||
          opt.color === "#065f46" ||
          opt.color === "#059669";
        ctx.fillStyle = isDark ? "#ffffff" : "#09090b";
        ctx.font = `700 ${n > 8 ? 9 : 10.5}px 'Plus Jakarta Sans', system-ui, sans-serif`;
        ctx.fillText(opt.label, r - 12, 3.5);
        ctx.restore();
      });

      // Outer border
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, 2 * Math.PI);
      ctx.strokeStyle = "#e4e4e7";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Center circle
      ctx.beginPath();
      ctx.arc(cx, cy, 22, 0, 2 * Math.PI);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
      ctx.strokeStyle = "#e4e4e7";
      ctx.lineWidth = 2;
      ctx.stroke();
    },
    [options],
  );

  useEffect(() => {
    currentAngleRef.current = angle;
    drawWheel(angle);
  }, [angle, drawWheel]);

  const spin = useCallback(() => {
    if (spinningRef.current || isLocked || options.length < 2) return;
    spinningRef.current = true;
    setSpinning(true);

    const totalRotation = Math.PI * 2 * (6 + Math.random() * 4);
    const duration = 2800;
    const start = performance.now();
    const startAngle = currentAngleRef.current;
    const easeOut = (t: number) => 1 - Math.pow(1 - t, 3.5);

    const frame = (now: number) => {
      const t = Math.min((now - start) / duration, 1);
      const a = startAngle + totalRotation * easeOut(t);
      currentAngleRef.current = a;
      drawWheel(a);

      if (t < 1) {
        requestAnimationFrame(frame);
        return;
      }

      spinningRef.current = false;
      setSpinning(false);
      const finalAngle = ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
      const slice = (2 * Math.PI) / options.length;
      const pointerAngle = (Math.PI * 1.5 - finalAngle + 2 * Math.PI) % (2 * Math.PI);
      const idx = Math.floor(pointerAngle / slice) % options.length;
      onSpinComplete(options[idx].label, finalAngle);
    };

    requestAnimationFrame(frame);
  }, [isLocked, options, drawWheel, onSpinComplete]);

  return (
    <div className={styles.wheelCard}>
      <div className={styles.wheelHeader}>
        <span className={styles.wheelLabel}>Optional Savings Booster</span>
        <button className={styles.optionsLink} onClick={onEditClick}>
          Edit options
        </button>
      </div>

      <div className={styles.wheelContainer}>
        <div className={styles.pointer} aria-hidden="true">
          ▼
        </div>
        <canvas
          ref={canvasRef}
          width={210}
          height={210}
          className={styles.canvas}
        />
        <button
          className={styles.centerBtn}
          onClick={spin}
          disabled={spinning || isLocked}
          aria-label="Spin booster wheel"
        >
          {spinning ? "..." : isLocked ? "Locked" : "Spin"}
        </button>
      </div>

      <div className={styles.resultBanner}>
        <span className={styles.resultCaption}>Booster applied:</span>
        <span className={styles.resultBadge}>{result ?? "Standard (+₱0)"}</span>
      </div>
    </div>
  );
};

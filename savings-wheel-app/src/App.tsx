import React, { useState, useCallback, useEffect } from "react";
import { Header } from "./components/Header";
import { SavingsGrid } from "./components/SavingsGrid";
import { SpinWheel } from "./components/SpinWheel";
import { ControlPanel } from "./components/ControlPanel";
import { Stats } from "./components/Stats";
import { ConfirmModal, WheelEditModal, DayDetailModal } from "./components/Modals";
import { GoalModal } from "./components/GoalModal";
import { Celebration } from "./components/Celebration";
import { useAppState } from "./hooks/useAppState";
import type { MobileView, ModalType } from "./hooks/Types";
import styles from "./styles/App.module.css";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export default function App() {
  const {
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
    progress,
    remainingAmount,
    avgPerEnvelope,
    projectedTotal,
  } = useAppState();

  const [modal, setModal] = useState<ModalType>(null);
  const [inspectedEnvelope, setInspectedEnvelope] = useState<number | null>(null);
  const [activeView, setActiveView] = useState<MobileView>("grid");
  const [isSmallScreen, setIsSmallScreen] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia("(max-width: 920px)").matches : false,
  );
  const [toast, setToast] = useState<{
    visible: boolean;
    envelopeNum: number;
    amount: number;
  }>({ visible: false, envelopeNum: 0, amount: 0 });

  // PWA Install state
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [showInstallBanner, setShowInstallBanner] = useState(true);

  useEffect(() => {
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    return () => window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const choice = await deferredPrompt.userChoice;
    if (choice.outcome === "accepted") {
      setDeferredPrompt(null);
    }
  };

  useEffect(() => {
    const query = window.matchMedia("(max-width: 920px)");
    const update = (e: MediaQueryListEvent | MediaQueryList) =>
      setIsSmallScreen(e.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  // Open inspection modal for completed envelope
  const handleInspectEnvelope = useCallback((num: number) => {
    setInspectedEnvelope(num);
    setModal("day-detail");
  }, []);

  // When an envelope is selected on mobile grid, also select it cleanly
  const handleSelectEnvelope = useCallback((num: number) => {
    selectEnvelope(num);
  }, [selectEnvelope]);

  // Handle deposit confirmation
  const handleConfirm = useCallback(() => {
    if (!state.drawnNumber) return;
    const num = state.drawnNumber;
    const baseAmt = state.envelopeAmounts[num] ?? num;
    const amount = state.finalAmount ?? baseAmt;
    confirmDeposit();
    setModal(null);
    setToast({ visible: true, envelopeNum: num, amount });
    setTimeout(() => setToast((t) => ({ ...t, visible: false })), 2600);
  }, [confirmDeposit, state.drawnNumber, state.envelopeAmounts, state.finalAmount]);

  // Handle challenge reset
  const handleReset = useCallback(() => {
    const ok = window.confirm(
      "Reset the entire savings challenge? All recorded envelopes and progress will be cleared."
    );
    if (!ok) return;
    resetChallenge();
    setModal(null);
    setActiveView("grid");
  }, [resetChallenge]);

  const controlPanel = (
    <ControlPanel
      selectedEnvelope={state.drawnNumber}
      finalAmount={state.finalAmount}
      booster={state.wheelResult}
      completedCount={completedCount}
      totalDays={totalDays}
      targetAmount={targetAmount}
      envelopeAmounts={state.envelopeAmounts}
      boosterOptions={state.wheelOptions}
      totalSaved={totalSaved}
      progress={progress}
      onDrawRandom={drawRandomEnvelope}
      onClearSelection={clearSelection}
      onSelectBooster={selectBooster}
      onConfirm={() => setModal("confirm")}
      onEditGoal={() => setModal("goal-edit")}
    >
      <SpinWheel
        options={state.wheelOptions}
        angle={state.wheelAngle}
        isLocked={completedCount >= totalDays || state.drawnNumber === null}
        result={state.wheelResult}
        onSpinComplete={setWheelResult}
        onEditClick={() => setModal("wheel-edit")}
      />
    </ControlPanel>
  );

  return (
    <div className={styles.app}>
      {/* ── PWA Install Banner ── */}
      {deferredPrompt && showInstallBanner && (
        <div className={styles.installBanner}>
          <div className={styles.installInfo}>
            <span className={styles.installIcon}>📱</span>
            <div>
              <strong className={styles.installTitle}>Install SaveQuest App</strong>
              <p className={styles.installDesc}>Install to your home screen for quick offline access</p>
            </div>
          </div>
          <div className={styles.installActions}>
            <button className={styles.installBtn} onClick={handleInstallClick}>
              Install
            </button>
            <button
              className={styles.dismissBtn}
              onClick={() => setShowInstallBanner(false)}
              aria-label="Dismiss install prompt"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      <Header
        totalSaved={totalSaved}
        completedCount={completedCount}
        totalDays={totalDays}
        targetAmount={targetAmount}
        progress={progress}
        onSettingsClick={() => setModal("wheel-edit")}
        onGoalClick={() => setModal("goal-edit")}
      />

      <main className={styles.main}>
        {activeView === "grid" && (
          isSmallScreen ? (
            <div className={styles.mobileGridWrapper}>
              <SavingsGrid
                usedNumbers={state.usedNumbers}
                dayData={state.dayData}
                selectedEnvelope={state.drawnNumber}
                totalDays={totalDays}
                targetAmount={targetAmount}
                envelopeAmounts={state.envelopeAmounts}
                progress={progress}
                totalSaved={totalSaved}
                onSelectEnvelope={handleSelectEnvelope}
                onInspectEnvelope={handleInspectEnvelope}
                onEditGoal={() => setModal("goal-edit")}
              />
              {state.drawnNumber && (
                <div className={styles.mobileFloatingBar}>
                  <div className={styles.floatingBarText}>
                    <span className={styles.floatingBadge}>Envelope #{state.drawnNumber}</span>
                    <span className={styles.floatingAmt}>
                      Base: ₱{(state.envelopeAmounts[state.drawnNumber] ?? state.drawnNumber).toLocaleString()}
                    </span>
                  </div>
                  <button
                    className={styles.floatingActionBtn}
                    onClick={() => setActiveView("spin")}
                  >
                    Configure &amp; Deposit →
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              <div className={styles.primaryColumn}>
                <SavingsGrid
                  usedNumbers={state.usedNumbers}
                  dayData={state.dayData}
                  selectedEnvelope={state.drawnNumber}
                  totalDays={totalDays}
                  targetAmount={targetAmount}
                  envelopeAmounts={state.envelopeAmounts}
                  progress={progress}
                  totalSaved={totalSaved}
                  onSelectEnvelope={handleSelectEnvelope}
                  onInspectEnvelope={handleInspectEnvelope}
                  onEditGoal={() => setModal("goal-edit")}
                />
                <Stats
                  completedCount={completedCount}
                  totalSaved={totalSaved}
                  progress={progress}
                  remainingAmount={remainingAmount}
                  avgPerEnvelope={avgPerEnvelope}
                  projectedTotal={projectedTotal}
                />
              </div>
              <div className={styles.sidebarColumn}>
                {controlPanel}
              </div>
            </>
          )
        )}

        {activeView === "spin" && (
          <div className={styles.singleColumnWrap}>
            {controlPanel}
          </div>
        )}

        {activeView === "stats" && (
          <div className={styles.singleColumnWrap}>
            <Stats
              completedCount={completedCount}
              totalSaved={totalSaved}
              progress={progress}
              remainingAmount={remainingAmount}
              avgPerEnvelope={avgPerEnvelope}
              projectedTotal={projectedTotal}
            />
          </div>
        )}

        {activeView === "settings" && (
          <div className={styles.singleColumnWrap}>
            <SettingsPanel
              completedCount={completedCount}
              totalSaved={totalSaved}
              totalDays={totalDays}
              targetAmount={targetAmount}
              onReset={handleReset}
              onEditGoal={() => setModal("goal-edit")}
              onEditWheel={() => setModal("wheel-edit")}
            />
          </div>
        )}
      </main>

      <BottomNav activeView={activeView} onChange={setActiveView} />

      {/* ── Modals & Notifications ── */}
      <ConfirmModal
        open={modal === "confirm"}
        selectedEnvelope={state.drawnNumber}
        booster={state.wheelResult}
        finalAmount={state.finalAmount}
        onClose={() => setModal(null)}
        onConfirm={handleConfirm}
      />

      <WheelEditModal
        key={state.wheelOptions.map((option) => `${option.label}:${option.color}`).join("|")}
        open={modal === "wheel-edit"}
        options={state.wheelOptions}
        onClose={() => setModal(null)}
        onSave={updateWheelOptions}
      />

      <DayDetailModal
        open={modal === "day-detail"}
        envelopeNum={inspectedEnvelope}
        dayData={state.dayData}
        onClose={() => setModal(null)}
        onReopen={reopenEnvelope}
      />

      <GoalModal
        open={modal === "goal-edit"}
        currentTarget={targetAmount}
        currentDays={totalDays}
        completedCount={completedCount}
        onClose={() => setModal(null)}
        onSave={setGoalAndDays}
      />

      <Celebration
        visible={toast.visible}
        envelopeNum={toast.envelopeNum}
        amount={toast.amount}
      />
    </div>
  );
}

/* ── Mobile Bottom Navigation ── */
const NAV_ITEMS = [
  {
    view: "grid",
    label: "Envelopes",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="7" height="7" />
        <rect x="14" y="3" width="7" height="7" />
        <rect x="14" y="14" width="7" height="7" />
        <rect x="3" y="14" width="7" height="7" />
      </svg>
    ),
  },
  {
    view: "spin",
    label: "Deposit",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
        <path d="M12 8v8" />
        <path d="M8 12h8" />
      </svg>
    ),
  },
  {
    view: "stats",
    label: "Analytics",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="18" y1="20" x2="18" y2="10" />
        <line x1="12" y1="20" x2="12" y2="4" />
        <line x1="6" y1="20" x2="6" y2="14" />
      </svg>
    ),
  },
  {
    view: "settings",
    label: "Settings",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
      </svg>
    ),
  },
] satisfies Array<{ view: MobileView; label: string; icon: React.ReactNode }>;

interface BottomNavProps {
  activeView: MobileView;
  onChange: (view: MobileView) => void;
}

const BottomNav: React.FC<BottomNavProps> = ({ activeView, onChange }) => (
  <nav className={styles.bottomNav}>
    {NAV_ITEMS.map(({ view, icon, label }) => (
      <button
        key={view}
        className={`${styles.navBtn} ${activeView === view ? styles.navActive : ""}`}
        onClick={() => onChange(view)}
      >
        <span className={styles.navIcon}>{icon}</span>
        <span className={styles.navLabel}>{label}</span>
      </button>
    ))}
  </nav>
);

/* ── Settings Panel Component ── */
interface SettingsPanelProps {
  completedCount: number;
  totalSaved: number;
  totalDays: number;
  targetAmount: number;
  onReset: () => void;
  onEditGoal: () => void;
  onEditWheel: () => void;
}

const SettingsPanel: React.FC<SettingsPanelProps> = ({
  completedCount,
  totalSaved,
  totalDays,
  targetAmount,
  onReset,
  onEditGoal,
  onEditWheel,
}) => (
  <section className={styles.settingsPanel}>
    <div>
      <div className={styles.eyebrow}>Preferences &amp; Controls</div>
      <h2 className={styles.settingsTitle}>Challenge Settings</h2>
    </div>

    <div className={styles.settingsList}>
      <div className={styles.settingCard}>
        <div className={styles.settingInfo}>
          <strong>Savings Goal &amp; Duration</strong>
          <p>
            Current Target: ₱{targetAmount.toLocaleString()} across {totalDays} envelopes (Average ₱{Math.round(targetAmount / totalDays).toLocaleString()}/day).
          </p>
        </div>
        <button className={styles.settingActionBtn} onClick={onEditGoal}>
          Configure Goal
        </button>
      </div>

      <div className={styles.settingCard}>
        <div className={styles.settingInfo}>
          <strong>Booster Options</strong>
          <p>Customize the multipliers and bonus amounts offered on the rotary selector.</p>
        </div>
        <button className={styles.settingActionBtn} onClick={onEditWheel}>
          Configure Boosters
        </button>
      </div>

      <div className={styles.settingCard}>
        <div className={styles.settingInfo}>
          <strong className={styles.dangerText}>Reset Challenge</strong>
          <p>
            Clear all {completedCount} saved envelopes (₱{totalSaved.toLocaleString()} accumulated) and start fresh.
          </p>
        </div>
        <button
          className={styles.settingDangerBtn}
          onClick={onReset}
          disabled={completedCount === 0}
        >
          Reset
        </button>
      </div>
    </div>
  </section>
);

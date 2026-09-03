/* ══════════════════════════════════════════════════════
   SaveQuest · script.js
   Dynamic Savings Goal, Duration & Functional Booster Logic
══════════════════════════════════════════════════════ */

const STORAGE_KEY = 'savequest-state-v1';

const CLEAN_PALETTE = [
    '#71717a', '#52525b', '#3f3f46', '#27272a', '#18181b',
    '#059669', '#10b981', '#047857', '#065f46', '#d97706'
];

const DEFAULT_OPTIONS = [
    { label: 'Standard (+₱0)', color: '#71717a' },
    { label: '+₱10 Boost', color: '#059669' },
    { label: '+₱20 Boost', color: '#27272a' },
    { label: '+₱50 Target', color: '#047857' },
    { label: 'Round-Up', color: '#52525b' },
    { label: '+₱30 Extra', color: '#18181b' },
    { label: '1.2x Multiplier', color: '#10b981' },
    { label: '+₱100 Stretch', color: '#065f46' },
];

/**
 * Generates progressive envelope amounts that sum EXACTLY to target across days
 */
function generateEnvelopeAmounts(target, days) {
    const n = Math.max(5, Math.min(365, parseInt(days, 10) || 100));
    const t = Math.max(n, parseInt(target, 10) || 5050);
    const result = {};

    if (n === 100 && t === 5050) {
        for (let i = 1; i <= 100; i++) result[i] = i;
        return result;
    }

    const avg = t / n;
    const minVal = Math.max(1, Math.floor(avg * 0.25));
    const maxVal = Math.max(minVal + 1, Math.round((2 * t) / n - minVal));
    const step = (maxVal - minVal) / Math.max(1, n - 1);

    let currentSum = 0;
    for (let i = 1; i <= n; i++) {
        const val = Math.max(1, Math.round(minVal + (i - 1) * step));
        result[i] = val;
        currentSum += val;
    }

    let diff = t - currentSum;
    if (diff !== 0) {
        let idx = n;
        while (diff !== 0) {
            if (diff > 0) {
                result[idx] += 1;
                diff -= 1;
            } else if (diff < 0 && result[idx] > 1) {
                result[idx] -= 1;
                diff += 1;
            }
            idx--;
            if (idx < 1) idx = n;
        }
    }

    return result;
}

let state = {
    targetAmount: 5050,
    totalDays: 100,
    envelopeAmounts: generateEnvelopeAmounts(5050, 100),
    usedNumbers: [],
    dayData: {},
    selectedEnvelope: null,
    wheelResult: 'Standard (+₱0)',
    finalAmount: null,
    wheelOptions: [...DEFAULT_OPTIONS],
    wheelAngle: 0,
};

// Load from localStorage if present
try {
    const saved = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('centum-static-state-v1');
    if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.targetAmount) state.targetAmount = Number(parsed.targetAmount);
        if (parsed.totalDays) state.totalDays = Number(parsed.totalDays);
        state.envelopeAmounts = parsed.envelopeAmounts || generateEnvelopeAmounts(state.targetAmount, state.totalDays);
        if (parsed.usedNumbers) state.usedNumbers = parsed.usedNumbers.filter(n => n <= state.totalDays);
        if (parsed.dayData) state.dayData = parsed.dayData;

        if (Array.isArray(parsed.wheelOptions) && parsed.wheelOptions.length >= 2) {
            const hasLegacy = parsed.wheelOptions.some(o => 
                (o.label || '').toLowerCase().includes('free spin') ||
                (o.label || '').toLowerCase().includes('no bonus') ||
                ['#00d4ff', '#ffcc00', '#ff2d78', '#00f593', '#333355'].includes(o.color)
            );
            state.wheelOptions = hasLegacy ? [...DEFAULT_OPTIONS] : parsed.wheelOptions;
        }
    }
} catch (e) {}

function saveState() {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
            targetAmount: state.targetAmount,
            totalDays: state.totalDays,
            envelopeAmounts: state.envelopeAmounts,
            usedNumbers: state.usedNumbers,
            dayData: state.dayData,
            wheelOptions: state.wheelOptions,
        }));
    } catch (e) {}
}

/* ── DOM REFS ── */
const $ = (id) => document.getElementById(id);
const savingsGrid = $('savingsGrid');
const totalSavedEl = $('totalSaved');
const brandHeader = $('brandHeader');
const brandDaysCount = $('brandDaysCount');
const brandSubtitle = $('brandSubtitle');
const daysCompletedEl = $('daysCompleted');
const daysTotalLabel = $('daysTotalLabel');
const headerGoal = $('headerGoal');
const headerGoalPill = $('headerGoalPill');
const sectionDaysCount = $('sectionDaysCount');
const sectionGoalSummary = $('sectionGoalSummary');
const customizeGoalBtn = $('customizeGoalBtn');
const progressPillEl = $('progressPill');
const progressFillEl = $('progressFill');
const progressLabelEl = $('progressLabel');
const drawBtn = $('drawBtn');
const clearSelectionBtn = $('clearSelectionBtn');
const spinBtn = $('spinBtn');
const confirmBtn = $('confirmBtn');
const wheelCanvas = $('wheelCanvas');
const ctx = wheelCanvas.getContext('2d');
const wheelResultVal = $('wheelResultVal');
const summaryBase = $('summaryBase');
const summaryBooster = $('summaryBooster');
const finalAmountEl = $('finalAmount');

// Modals
const confirmModal = $('confirmModal');
const wheelModal = $('wheelModal');
const dayDetailModal = $('dayDetailModal');
const goalModal = $('goalModal');
const celebration = $('celebration');

// Goal Inputs
const inputGoalTarget = $('inputGoalTarget');
const inputGoalDays = $('inputGoalDays');
const previewAvg = $('previewAvg');
const previewRange = $('previewRange');
const resetProgressWrap = $('resetProgressWrap');
const checkResetProgress = $('checkResetProgress');
const saveGoalBtn = $('saveGoalBtn');

let inspectedEnvelope = null;
let isSpinning = false;
let editingOptions = [...state.wheelOptions];

/* ── UNIVERSAL BOOSTER LOGIC ── */
function computeBoosterAmount(base, booster) {
    if (!booster || booster.includes('Standard') || booster.includes('No Bonus')) return base;
    const clean = booster.trim();
    const lower = clean.toLowerCase();

    // 1. Multiplier (e.g. 1.5x, 2x)
    const multMatch = lower.match(/(\d+(?:\.\d+)?)x|x(\d+(?:\.\d+)?)/);
    if (multMatch) {
        const m = parseFloat(multMatch[1] || multMatch[2]);
        if (m > 0) return Math.round(base * m);
    }

    // 2. Percentage (e.g. +10%, 25%)
    const pctMatch = lower.match(/(\d+(?:\.\d+)?)%/);
    if (pctMatch) {
        const p = parseFloat(pctMatch[1]);
        if (p > 0) return Math.round(base * (1 + p / 100));
    }

    // 3. Round-Up
    if (lower.includes('round-up') || lower.includes('round up')) {
        const step = base >= 50 ? 50 : 10;
        const nextRound = Math.ceil(base / step) * step;
        return nextRound === base ? base + step : nextRound;
    }

    // 4. Fixed Cash Addition (e.g. +₱50, +25)
    const addMatch = clean.match(/\+?\s*(?:₱|php)?\s*(\d+)/i);
    if (addMatch) {
        const val = parseInt(addMatch[1], 10);
        if (val > 0) return base + val;
    }

    return base;
}

/* ── RENDER GRID ── */
function renderGrid() {
    savingsGrid.innerHTML = '';
    const n = state.totalDays;

    for (let i = 1; i <= n; i++) {
        const cell = document.createElement('div');
        cell.className = 'grid-cell';
        cell.dataset.envelope = i;

        const isDone = state.usedNumbers.includes(i);
        const isSelected = state.selectedEnvelope === i;
        const baseAmt = state.envelopeAmounts[i] ?? i;

        if (isDone) cell.classList.add('done');
        if (isSelected) cell.classList.add('selected');

        const dayEl = document.createElement('span');
        dayEl.className = 'cell-day';
        dayEl.textContent = i;

        const amtEl = document.createElement('span');
        amtEl.className = 'cell-amount';
        amtEl.textContent = isDone && state.dayData[i] ? '₱' + state.dayData[i].amount.toLocaleString() : '₱' + baseAmt.toLocaleString();

        cell.appendChild(dayEl);
        cell.appendChild(amtEl);

        cell.addEventListener('click', () => {
            if (isDone) {
                openDetail(i);
            } else {
                selectEnvelope(i);
            }
        });

        savingsGrid.appendChild(cell);
    }
}

/* ── UPDATE STATS & UI ── */
function updateUI() {
    const total = Object.values(state.dayData).reduce((sum, d) => sum + (d.amount || 0), 0);
    const count = state.usedNumbers.length;
    const n = state.totalDays;
    const pct = Math.min(100, Math.round((count / n) * 100));

    if (brandDaysCount) brandDaysCount.textContent = n;
    if (brandSubtitle) brandSubtitle.textContent = `${n}-Day Savings Challenge · ₱${state.targetAmount.toLocaleString()}`;
    if (totalSavedEl) totalSavedEl.textContent = '₱' + total.toLocaleString();
    if (daysCompletedEl) daysCompletedEl.innerHTML = `${count}<span class="stat-total" id="daysTotalLabel">/${n}</span>`;
    if (headerGoal) headerGoal.textContent = '₱' + state.targetAmount.toLocaleString();
    if (sectionDaysCount) sectionDaysCount.textContent = n;
    if (sectionGoalSummary) sectionGoalSummary.textContent = `(Goal: ₱${state.targetAmount.toLocaleString()} · Saved: ₱${total.toLocaleString()})`;
    if (progressPillEl) progressPillEl.textContent = pct + '%';
    if (progressFillEl) progressFillEl.style.width = pct + '%';
    if (progressLabelEl) progressLabelEl.textContent = pct + '%';

    // Summary Card
    if (state.selectedEnvelope) {
        const baseAmt = state.envelopeAmounts[state.selectedEnvelope] ?? state.selectedEnvelope;
        summaryBase.textContent = '₱' + baseAmt.toLocaleString();
        summaryBooster.textContent = state.wheelResult || 'Standard (+₱0)';
        const fin = computeBoosterAmount(baseAmt, state.wheelResult);
        state.finalAmount = fin;
        finalAmountEl.textContent = '₱' + fin.toLocaleString();
        confirmBtn.disabled = false;
        confirmBtn.textContent = `Record Deposit (₱${fin.toLocaleString()})`;
        clearSelectionBtn.style.display = 'inline-block';
    } else {
        summaryBase.textContent = '—';
        summaryBooster.textContent = '—';
        state.finalAmount = null;
        finalAmountEl.textContent = '—';
        confirmBtn.disabled = true;
        confirmBtn.textContent = 'Select an Envelope First';
        clearSelectionBtn.style.display = 'none';
    }

    renderGrid();
}

/* ── SELECTION ACTIONS ── */
function selectEnvelope(num) {
    if (state.usedNumbers.includes(num) || num > state.totalDays) return;
    state.selectedEnvelope = num;
    updateUI();
}

function drawRandom() {
    const available = Array.from({ length: state.totalDays }, (_, i) => i + 1).filter(n => !state.usedNumbers.includes(n));
    if (!available.length) return;
    const picked = available[Math.floor(Math.random() * available.length)];
    selectEnvelope(picked);
}

clearSelectionBtn.addEventListener('click', () => {
    state.selectedEnvelope = null;
    updateUI();
});

drawBtn.addEventListener('click', drawRandom);

/* ── ROTARY WHEEL CANVAS ── */
function drawWheel(angle) {
    const size = wheelCanvas.width;
    const cx = size / 2;
    const cy = size / 2;
    const r = cx - 6;
    const opts = state.wheelOptions;
    const n = opts.length;
    const slice = (2 * Math.PI) / n;

    ctx.clearRect(0, 0, size, size);

    opts.forEach((opt, i) => {
        const s = angle + i * slice;
        const e = s + slice;

        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, r, s, e);
        ctx.closePath();
        ctx.fillStyle = opt.color;
        ctx.fill();

        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(s + slice / 2);
        ctx.textAlign = 'right';
        const isDark = ['#18181b', '#27272a', '#3f3f46', '#047857', '#065f46', '#059669', '#52525b', '#71717a'].includes(opt.color);
        ctx.fillStyle = isDark ? '#ffffff' : '#09090b';
        ctx.font = `700 ${n > 8 ? 9 : 10.5}px 'Plus Jakarta Sans', sans-serif`;
        ctx.fillText(opt.label, r - 12, 3.5);
        ctx.restore();
    });

    // Center button
    ctx.beginPath();
    ctx.arc(cx, cy, 22, 0, 2 * Math.PI);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#e4e4e7';
    ctx.lineWidth = 2;
    ctx.stroke();
}

function spin() {
    if (isSpinning || state.wheelOptions.length < 2) return;
    isSpinning = true;
    spinBtn.disabled = true;

    const totalRotation = Math.PI * 2 * (6 + Math.random() * 4);
    const duration = 2800;
    const start = performance.now();
    const startAngle = state.wheelAngle;
    const easeOut = (t) => 1 - Math.pow(1 - t, 3.5);

    function frame(now) {
        const t = Math.min((now - start) / duration, 1);
        const a = startAngle + totalRotation * easeOut(t);
        state.wheelAngle = a;
        drawWheel(a);

        if (t < 1) {
            requestAnimationFrame(frame);
            return;
        }

        isSpinning = false;
        spinBtn.disabled = false;
        const finalAngle = ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
        const slice = (2 * Math.PI) / state.wheelOptions.length;
        const pointerAngle = (Math.PI * 1.5 - finalAngle + 2 * Math.PI) % (2 * Math.PI);
        const idx = Math.floor(pointerAngle / slice) % state.wheelOptions.length;

        state.wheelResult = state.wheelOptions[idx].label;
        wheelResultVal.textContent = state.wheelResult;
        updateUI();
    }

    requestAnimationFrame(frame);
}

spinBtn.addEventListener('click', spin);

/* ── CONFIRM & SAVE DEPOSIT ── */
confirmBtn.addEventListener('click', () => {
    if (!state.selectedEnvelope) return;
    const num = state.selectedEnvelope;
    const baseAmt = state.envelopeAmounts[num] ?? num;
    $('modalEnvelopeNum').textContent = '#' + num;
    $('modalDrawn').textContent = '₱' + baseAmt.toLocaleString();
    $('modalBonus').textContent = state.wheelResult;
    $('modalFinal').textContent = '₱' + (state.finalAmount || baseAmt).toLocaleString();
    confirmModal.classList.add('open');
});

$('closeModal').addEventListener('click', () => confirmModal.classList.remove('open'));
$('cancelModal').addEventListener('click', () => confirmModal.classList.remove('open'));

$('modalConfirm').addEventListener('click', () => {
    const num = state.selectedEnvelope;
    const baseAmt = state.envelopeAmounts[num] ?? num;
    const amt = state.finalAmount || baseAmt;
    const dateStr = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

    state.usedNumbers.push(num);
    state.usedNumbers.sort((a, b) => a - b);
    state.dayData[num] = {
        baseAmount: baseAmt,
        amount: amt,
        bonus: state.wheelResult,
        date: dateStr,
    };

    confirmModal.classList.remove('open');
    state.selectedEnvelope = null;
    saveState();
    updateUI();

    // Show Toast
    $('celDay').textContent = '#' + num;
    $('celAmount').textContent = amt.toLocaleString();
    celebration.style.display = 'block';
    setTimeout(() => { celebration.style.display = 'none'; }, 2600);
});

/* ── DETAIL & REOPEN MODAL ── */
function openDetail(num) {
    inspectedEnvelope = num;
    const data = state.dayData[num];
    const baseAmt = state.envelopeAmounts[num] ?? num;
    $('detailDay').textContent = '#' + num;
    $('detailDate').textContent = data ? 'Recorded on ' + data.date : 'Completed';
    $('detailBase').textContent = '₱' + (data ? data.baseAmount.toLocaleString() : baseAmt.toLocaleString());
    $('detailBonus').textContent = data ? data.bonus : 'Standard';
    $('detailAmount').textContent = '₱' + (data ? data.amount.toLocaleString() : baseAmt.toLocaleString());
    dayDetailModal.classList.add('open');
}

$('closeDayModal').addEventListener('click', () => dayDetailModal.classList.remove('open'));
$('closeDetailBtn').addEventListener('click', () => dayDetailModal.classList.remove('open'));

$('reopenEnvelopeBtn').addEventListener('click', () => {
    if (!inspectedEnvelope) return;
    const ok = confirm(`Reopen Envelope #${inspectedEnvelope}? This will remove this deposit from your total.`);
    if (!ok) return;

    state.usedNumbers = state.usedNumbers.filter(n => n !== inspectedEnvelope);
    delete state.dayData[inspectedEnvelope];
    dayDetailModal.classList.remove('open');
    saveState();
    updateUI();
});

/* ── FUNCTIONAL BOOSTER OPTIONS EDITOR ── */
function renderWheelOptionsList() {
    const list = $('wheelOptionsList');
    list.innerHTML = '';

    editingOptions.forEach((opt, idx) => {
        const row = document.createElement('div');
        row.className = 'wheel-option-row';

        const colorSelect = document.createElement('select');
        colorSelect.className = 'wheel-color-select';
        colorSelect.style.backgroundColor = opt.color;
        colorSelect.style.color = '#ffffff';

        CLEAN_PALETTE.forEach(c => {
            const op = document.createElement('option');
            op.value = c;
            op.textContent = c;
            op.style.backgroundColor = c;
            if (c === opt.color) op.selected = true;
            colorSelect.appendChild(op);
        });

        colorSelect.addEventListener('change', (e) => {
            editingOptions[idx].color = e.target.value;
            colorSelect.style.backgroundColor = e.target.value;
        });

        const labelInput = document.createElement('input');
        labelInput.type = 'text';
        labelInput.className = 'wheel-label-input';
        labelInput.value = opt.label;
        labelInput.maxLength = 20;
        labelInput.placeholder = 'e.g. +₱25 Boost or 2x';

        labelInput.addEventListener('input', (e) => {
            editingOptions[idx].label = e.target.value;
        });

        const removeBtn = document.createElement('button');
        removeBtn.type = 'button';
        removeBtn.className = 'wheel-remove-btn';
        removeBtn.textContent = '✕';
        removeBtn.disabled = editingOptions.length <= 2;

        removeBtn.addEventListener('click', () => {
            if (editingOptions.length <= 2) return;
            editingOptions.splice(idx, 1);
            renderWheelOptionsList();
        });

        row.appendChild(colorSelect);
        row.appendChild(labelInput);
        row.appendChild(removeBtn);
        list.appendChild(row);
    });
}

function openWheelModal() {
    editingOptions = state.wheelOptions.map(o => ({ ...o }));
    renderWheelOptionsList();
    wheelModal.classList.add('open');
}

$('settingsBtn').addEventListener('click', openWheelModal);
$('editWheelBtn').addEventListener('click', openWheelModal);
$('closeWheelModal').addEventListener('click', () => wheelModal.classList.remove('open'));
$('cancelWheelModal').addEventListener('click', () => wheelModal.classList.remove('open'));

$('addOptionBtn').addEventListener('click', () => {
    if (editingOptions.length >= 12) return;
    const color = CLEAN_PALETTE[editingOptions.length % CLEAN_PALETTE.length];
    editingOptions.push({ label: '+₱25 Boost', color });
    renderWheelOptionsList();
});

// Presets
$('presetBalanced').addEventListener('click', () => {
    editingOptions = [
        { label: 'Standard (+₱0)', color: '#71717a' },
        { label: '+₱10 Boost', color: '#059669' },
        { label: '+₱20 Boost', color: '#27272a' },
        { label: '+₱50 Target', color: '#047857' },
        { label: 'Round-Up', color: '#52525b' },
        { label: '1.2x Multiplier', color: '#10b981' },
    ];
    renderWheelOptionsList();
});

$('presetMultipliers').addEventListener('click', () => {
    editingOptions = [
        { label: 'Standard (+₱0)', color: '#71717a' },
        { label: '1.2x Multiplier', color: '#10b981' },
        { label: '1.5x Multiplier', color: '#059669' },
        { label: '2x Double', color: '#047857' },
        { label: 'Round-Up', color: '#52525b' },
    ];
    renderWheelOptionsList();
});

$('presetCashBoost').addEventListener('click', () => {
    editingOptions = [
        { label: 'Standard (+₱0)', color: '#71717a' },
        { label: '+₱25 Boost', color: '#059669' },
        { label: '+₱50 Target', color: '#047857' },
        { label: '+₱100 Stretch', color: '#18181b' },
        { label: '+₱200 Epic', color: '#065f46' },
    ];
    renderWheelOptionsList();
});

$('saveWheelOptions').addEventListener('click', () => {
    const valid = editingOptions.filter(o => o.label.trim().length > 0);
    if (valid.length < 2) {
        alert('Please provide at least 2 valid booster options.');
        return;
    }
    state.wheelOptions = valid;
    state.wheelAngle = 0;
    wheelModal.classList.remove('open');
    saveState();
    drawWheel(0);
    updateUI();
});

/* ── DYNAMIC GOAL & DURATION MODAL ── */
function updateGoalPreview() {
    const t = Math.max(100, parseInt(inputGoalTarget.value, 10) || 5050);
    const d = Math.max(5, Math.min(365, parseInt(inputGoalDays.value, 10) || 100));
    const avg = Math.round(t / d);
    const minVal = Math.max(1, Math.floor(avg * 0.25));
    const maxVal = Math.max(minVal + 1, Math.round((2 * t) / d - minVal));

    if (previewAvg) previewAvg.textContent = '₱' + avg.toLocaleString();
    if (previewRange) previewRange.textContent = `₱${minVal.toLocaleString()} to ₱${maxVal.toLocaleString()}`;
}

function openGoalModal() {
    inputGoalTarget.value = state.targetAmount;
    inputGoalDays.value = state.totalDays;
    updateGoalPreview();
    if (resetProgressWrap) {
        resetProgressWrap.style.display = state.usedNumbers.length > 0 ? 'flex' : 'none';
        checkResetProgress.checked = false;
    }
    goalModal.classList.add('open');
}

if (brandHeader) brandHeader.addEventListener('click', openGoalModal);
if (headerGoalPill) headerGoalPill.addEventListener('click', openGoalModal);
if (customizeGoalBtn) customizeGoalBtn.addEventListener('click', openGoalModal);
$('closeGoalModal').addEventListener('click', () => goalModal.classList.remove('open'));
$('cancelGoalModal').addEventListener('click', () => goalModal.classList.remove('open'));

inputGoalTarget.addEventListener('input', updateGoalPreview);
inputGoalDays.addEventListener('input', updateGoalPreview);

document.querySelectorAll('.goal-preset-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        inputGoalTarget.value = btn.dataset.target;
        inputGoalDays.value = btn.dataset.days;
        updateGoalPreview();
    });
});

saveGoalBtn.addEventListener('click', () => {
    const t = Math.max(100, parseInt(inputGoalTarget.value, 10) || 5050);
    const d = Math.max(5, Math.min(365, parseInt(inputGoalDays.value, 10) || 100));
    const shouldReset = checkResetProgress && checkResetProgress.checked;

    state.targetAmount = t;
    state.totalDays = d;
    state.envelopeAmounts = generateEnvelopeAmounts(t, d);

    if (shouldReset) {
        state.usedNumbers = [];
        state.dayData = {};
        state.selectedEnvelope = null;
    } else {
        state.usedNumbers = state.usedNumbers.filter(n => n <= d);
        const filteredData = {};
        Object.entries(state.dayData).forEach(([k, v]) => {
            const num = Number(k);
            if (num <= d) filteredData[num] = v;
        });
        state.dayData = filteredData;
        if (state.selectedEnvelope && state.selectedEnvelope > d) state.selectedEnvelope = null;
    }

    goalModal.classList.remove('open');
    saveState();
    updateUI();
});

/* ── BOTTOM NAVIGATION ── */
document.querySelectorAll('.bottom-nav .nav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.bottom-nav .nav-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        const view = btn.dataset.view;

        const gridSection = document.querySelector('.grid-section');
        const controlPanel = document.querySelector('.control-panel');

        if (view === 'grid') {
            if (gridSection) {
                gridSection.style.display = 'flex';
                gridSection.scrollIntoView({ behavior: 'smooth' });
            }
            if (controlPanel && window.innerWidth > 980) controlPanel.style.display = 'flex';
        } else if (view === 'deposit') {
            if (controlPanel) {
                controlPanel.style.display = 'flex';
                controlPanel.scrollIntoView({ behavior: 'smooth' });
            }
            if (window.innerWidth <= 980 && gridSection) gridSection.style.display = 'none';
        } else if (view === 'stats') {
            openGoalModal();
        } else if (view === 'settings') {
            openWheelModal();
        }
    });
});

// Initialize
drawWheel(0);
updateUI();
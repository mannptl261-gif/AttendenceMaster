import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Moon,
  RotateCcw,
  Sun,
  Undo2,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { StepperField } from './components/StepperField';

const STORAGE_KEY = 'attendance-master-state-v1';
const THEME_KEY = 'attendance-master-theme-v1';
const TARGET_PRESETS = [65, 75, 80, 85, 90];

type Theme = 'light' | 'dark';

function getInitialTheme(): Theme {
  if (typeof document !== 'undefined' && document.documentElement.classList.contains('dark')) {
    return 'dark';
  }
  try {
    const saved = window.localStorage.getItem(THEME_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

interface PersistedState {
  total: number;
  attended: number;
  target: number;
  futureTotal: number;
  futureAttend: number;
}

type MobileTab = 'current' | 'future';

const DEFAULT_STATE: PersistedState = {
  total: 0,
  attended: 0,
  target: 75,
  futureTotal: 0,
  futureAttend: 0,
};

function loadInitialState(): PersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    const total = Math.max(0, Number(parsed.total) || 0);
    const attended = Math.min(total, Math.max(0, Number(parsed.attended) || 0));
    const target = Math.min(100, Math.max(0, Number.isFinite(parsed.target) ? Number(parsed.target) : 75));
    const futureTotal = Math.max(0, Number(parsed.futureTotal) || 0);
    const futureAttend = Math.min(futureTotal, Math.max(0, Number(parsed.futureAttend) || 0));
    return { total, attended, target, futureTotal, futureAttend };
  } catch {
    return DEFAULT_STATE;
  }
}

export default function App() {
  const [initial] = useState<PersistedState>(loadInitialState);
  const [total, setTotal] = useState<number>(initial.total);
  const [attended, setAttended] = useState<number>(initial.attended);
  const [target, setTarget] = useState<number>(initial.target);
  const [futureTotal, setFutureTotal] = useState<number>(initial.futureTotal);
  const [futureAttend, setFutureAttend] = useState<number>(initial.futureAttend);
  const [activeTab, setActiveTab] = useState<MobileTab>('current');
  const [undoSnapshot, setUndoSnapshot] = useState<PersistedState | null>(null);
  const [theme, setTheme] = useState<Theme>(getInitialTheme);

  useEffect(() => {
    const isDark = theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', isDark ? '#020617' : '#F5F6FA');
    }
    try {
      window.localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Ignore storage errors (private mode / quota).
    }
  }, [theme]);

  useEffect(() => {
    try {
      const payload: PersistedState = {
        total,
        attended,
        target,
        futureTotal,
        futureAttend,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage errors (private mode / quota).
    }
  }, [total, attended, target, futureTotal, futureAttend]);

  useEffect(() => {
    if (!undoSnapshot) return;
    const timer = window.setTimeout(() => setUndoSnapshot(null), 5000);
    return () => window.clearTimeout(timer);
  }, [undoSnapshot]);

  const handleTotalChange = (nextTotal: number) => {
    const clampedTotal = Math.max(0, nextTotal);
    setTotal(clampedTotal);
    setAttended((prev) => Math.min(prev, clampedTotal));
    if (undoSnapshot) setUndoSnapshot(null);
  };

  const handleAttendedChange = (nextAttended: number) => {
    setAttended(Math.min(total, Math.max(0, nextAttended)));
    if (undoSnapshot) setUndoSnapshot(null);
  };

  const handleFutureTotalChange = (nextTotal: number) => {
    const clampedTotal = Math.max(0, nextTotal);
    setFutureTotal(clampedTotal);
    setFutureAttend((prev) => Math.min(prev, clampedTotal));
    if (undoSnapshot) setUndoSnapshot(null);
  };

  const handleFutureAttendChange = (nextAttend: number) => {
    setFutureAttend(Math.min(futureTotal, Math.max(0, nextAttend)));
    if (undoSnapshot) setUndoSnapshot(null);
  };

  const handleReset = () => {
    if (total === 0 && attended === 0 && futureTotal === 0 && futureAttend === 0) return;
    setUndoSnapshot({ total, attended, target, futureTotal, futureAttend });
    setTotal(0);
    setAttended(0);
    setFutureTotal(0);
    setFutureAttend(0);
  };

  const handleUndo = () => {
    if (!undoSnapshot) return;
    setTotal(undoSnapshot.total);
    setAttended(undoSnapshot.attended);
    setTarget(undoSnapshot.target);
    setFutureTotal(undoSnapshot.futureTotal);
    setFutureAttend(undoSnapshot.futureAttend);
    setUndoSnapshot(null);
  };

  const missed = Math.max(0, total - attended);
  const hasCurrentData = total > 0;
  const percentage = hasCurrentData ? (attended / total) * 100 : 0;
  const isOnTrack = hasCurrentData && percentage >= target;
  const cannotReachHundred = hasCurrentData && target === 100 && attended < total;

  const needed = (() => {
    if (!hasCurrentData || percentage >= target || target === 100) return 0;
    return Math.max(0, Math.ceil((target * total - 100 * attended) / (100 - target)));
  })();

  const canMiss = (() => {
    if (!hasCurrentData || percentage < target || target === 0) return 0;
    return Math.max(0, Math.floor((100 * attended - target * total) / target));
  })();

  const futureTotalLectures = total + futureTotal;
  const futureAttendedLectures = attended + futureAttend;
  const futureMissed = Math.max(0, futureTotal - futureAttend);
  const hasFutureInput = futureTotal > 0;
  const hasFutureData = futureTotalLectures > 0;
  const futurePercentage = hasFutureData
    ? (futureAttendedLectures / futureTotalLectures) * 100
    : 0;
  const futureDelta = hasCurrentData && hasFutureInput ? futurePercentage - percentage : 0;
  const isFutureSafe = hasFutureData && futurePercentage >= target;

  const hasAnyValues = total > 0 || attended > 0 || futureTotal > 0 || futureAttend > 0;

  const simulateNeeded = () => {
    if (needed <= 0) return;
    setFutureTotal(needed);
    setFutureAttend(needed);
    setActiveTab('future');
  };

  const simulateSkipping = () => {
    if (canMiss <= 0) return;
    setFutureTotal(canMiss);
    setFutureAttend(0);
    setActiveTab('future');
  };

  const heroBgClass = !hasCurrentData
    ? 'bg-slate-900 dark:bg-slate-800 dark:ring-1 dark:ring-slate-700/80'
    : isOnTrack
      ? 'bg-emerald-700 dark:bg-emerald-800 dark:ring-1 dark:ring-emerald-600/40'
      : 'bg-rose-700 dark:bg-rose-800 dark:ring-1 dark:ring-rose-600/40';

  const progressScale = Math.min(100, Math.max(0, percentage)) / 100;
  const isDark = theme === 'dark';

  const summaryCard = (
    <div className={`rounded-3xl p-5 sm:p-6 text-white transition-colors duration-200 ${heroBgClass}`}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-sm font-medium text-white/85">
            {hasCurrentData ? (
              isOnTrack ? (
                <>
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>On track</span>
                </>
              ) : (
                <>
                  <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Below target</span>
                </>
              )
            ) : (
              <span>Current attendance</span>
            )}
            <span aria-hidden="true" className="text-white/50">·</span>
            <span className="tabular-nums text-white/80">Target {target}%</span>
          </div>

          <p className="mt-2 font-mono text-5xl font-semibold tracking-tight tabular-nums sm:text-6xl">
            {hasCurrentData ? `${percentage.toFixed(1)}%` : '—'}
          </p>
        </div>

        <div className="text-right font-mono text-xs text-white/80 tabular-nums shrink-0 pt-1">
          {hasCurrentData ? (
            <>
              <div className="text-lg font-semibold text-white">{attended}/{total}</div>
              <div>{missed} missed</div>
            </>
          ) : (
            <div className="text-white/65">0 lectures</div>
          )}
        </div>
      </div>

      {/* Progress bar with target marker */}
      <div className="relative mt-6 h-2.5 w-full rounded-full bg-white/20">
        <motion.div
          initial={false}
          animate={{ scaleX: progressScale }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="h-full w-full origin-left rounded-full bg-white"
        />
        {target > 0 && target < 100 && (
          <div
            aria-hidden="true"
            style={{ left: `${target}%` }}
            className="absolute -top-1 h-4.5 w-0.5 -translate-x-1/2 rounded-full bg-white/90"
          />
        )}
      </div>

      {/* Goal analysis inline message */}
      <div className="mt-5 pt-4 border-t border-white/15 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm leading-relaxed text-white/95">
          {!hasCurrentData ? (
            'Enter your total and attended lectures below to see where you stand.'
          ) : cannotReachHundred ? (
            '100% is no longer reachable after missing a lecture.'
          ) : !isOnTrack ? (
            <>
              Attend the next{' '}
              <span className="font-mono font-semibold tabular-nums underline decoration-white/60 underline-offset-4">
                {needed}
              </span>{' '}
              {needed === 1 ? 'lecture' : 'lectures'} in a row to hit {target}%.
            </>
          ) : target === 0 ? (
            'Target is 0%, so any number of lectures can be missed.'
          ) : canMiss === 0 ? (
            `Right on the ${target}% line. Attend the next lecture to stay safe.`
          ) : (
            <>
              You can miss{' '}
              <span className="font-mono font-semibold tabular-nums underline decoration-white/60 underline-offset-4">
                {canMiss}
              </span>{' '}
              more {canMiss === 1 ? 'lecture' : 'lectures'} and stay at or above {target}%.
            </>
          )}
        </p>

        {hasCurrentData && !cannotReachHundred && !isOnTrack && needed > 0 && (
          <button
            type="button"
            onClick={simulateNeeded}
            className="touch-btn inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-white/15 px-4 py-2 text-xs font-semibold text-white hover:bg-white/25 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            Preview +{needed}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}

        {hasCurrentData && isOnTrack && target > 0 && canMiss > 0 && (
          <button
            type="button"
            onClick={simulateSkipping}
            className="touch-btn inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-white/15 px-4 py-2 text-xs font-semibold text-white hover:bg-white/25 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            Test skipping {canMiss}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );

  const futureProjectionCard = (
    <div className="rounded-3xl bg-white dark:bg-slate-900 p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 transition-colors duration-200">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Future Estimated Attendance
        </h3>
        {hasFutureData && (
          <span
            className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
              isFutureSafe
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-rose-700 dark:text-rose-400'
            }`}
          >
            {isFutureSafe ? (
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {isFutureSafe ? 'Safe' : 'Below target'}
          </span>
        )}
      </div>

      <div className="mt-4 flex items-baseline gap-3">
        <span className="font-mono text-4xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 tabular-nums">
          {hasFutureData ? `${futurePercentage.toFixed(1)}%` : '—'}
        </span>
        {hasCurrentData && hasFutureInput && (
          <span
            className={`font-mono text-sm font-medium tabular-nums ${
              futureDelta > 0.04
                ? 'text-emerald-700 dark:text-emerald-400'
                : futureDelta < -0.04
                  ? 'text-rose-700 dark:text-rose-400'
                  : 'text-slate-500 dark:text-slate-400'
            }`}
          >
            {futureDelta >= 0 ? `+${futureDelta.toFixed(1)}%` : `${futureDelta.toFixed(1)}%`}
          </span>
        )}
      </div>

      <div className="mt-4 h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 relative">
        <motion.div
          initial={false}
          animate={{ scaleX: hasFutureData ? Math.min(100, Math.max(0, futurePercentage)) / 100 : 0 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className={`h-full w-full origin-left rounded-full ${
            isFutureSafe ? 'bg-emerald-600 dark:bg-emerald-500' : 'bg-rose-600 dark:bg-rose-500'
          }`}
        />
        {target > 0 && target < 100 && (
          <div
            aria-hidden="true"
            style={{ left: `${target}%` }}
            className="absolute -top-1 h-4 w-0.5 -translate-x-1/2 rounded-full bg-slate-500/70 dark:bg-slate-400/80"
          />
        )}
      </div>

      <dl className="mt-5 grid grid-cols-3 gap-3 border-t border-slate-100 dark:border-slate-800 pt-4 text-sm">
        <div>
          <dt className="text-xs text-slate-500 dark:text-slate-400">Upcoming</dt>
          <dd className="mt-0.5 font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
            {futureAttend}/{futureTotal}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-slate-500 dark:text-slate-400">Will miss</dt>
          <dd className="mt-0.5 font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
            {futureMissed}
          </dd>
        </div>
        <div className="text-right">
          <dt className="text-xs text-slate-500 dark:text-slate-400">Overall</dt>
          <dd className="mt-0.5 font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
            {futureAttendedLectures}/{futureTotalLectures}
          </dd>
        </div>
      </dl>

      {!hasFutureInput && (
        <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
          Add upcoming lectures to preview how your attendance changes.
        </p>
      )}
    </div>
  );

  const currentInputsCard = (
    <div className="rounded-3xl bg-white dark:bg-slate-900 p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 space-y-6 transition-colors duration-200">
      <div>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Current Status</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Tap plus or minus, or type directly.
        </p>
      </div>

      <div className="space-y-5">
        <StepperField
          id="total-lectures"
          label="Total Lectures Conducted"
          value={total}
          onChange={handleTotalChange}
        />

        <StepperField
          id="attended-lectures"
          label="Lectures Attended"
          hint={hasCurrentData ? `${missed} missed` : undefined}
          value={attended}
          max={total}
          onChange={handleAttendedChange}
        />
      </div>

      <div className="border-t border-slate-100 dark:border-slate-800 pt-5 space-y-4">
        <div className="flex items-baseline justify-between gap-2">
          <label htmlFor="target-slider" className="text-sm font-medium text-slate-800 dark:text-slate-200">
            Target Percentage
          </label>
          <span className="font-mono text-lg font-semibold text-indigo-700 dark:text-indigo-400 tabular-nums">
            {target}%
          </span>
        </div>

        <input
          id="target-slider"
          type="range"
          min={0}
          max={100}
          step={1}
          value={target}
          onChange={(e) => setTarget(parseInt(e.target.value, 10))}
          style={{
            background: `linear-gradient(to right, ${isDark ? '#6366f1' : '#4338ca'} 0%, ${isDark ? '#6366f1' : '#4338ca'} ${target}%, ${isDark ? '#334155' : '#e2e8f0'} ${target}%, ${isDark ? '#334155' : '#e2e8f0'} 100%)`,
          }}
          className="target-slider w-full"
        />

        <div className="grid grid-cols-5 gap-1.5" role="group" aria-label="Target percentage presets">
          {TARGET_PRESETS.map((preset) => {
            const active = target === preset;
            return (
              <button
                key={preset}
                type="button"
                onClick={() => setTarget(preset)}
                className={`touch-btn min-h-[44px] rounded-xl font-mono text-xs font-semibold tabular-nums transition-all duration-150 active:scale-[0.97] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 dark:focus-visible:ring-indigo-400 ${
                  active
                    ? 'bg-indigo-700 dark:bg-indigo-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200/80 dark:hover:bg-slate-700'
                }`}
              >
                {preset}%
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  const futureInputsCard = (
    <div className="rounded-3xl bg-white dark:bg-slate-900 p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 space-y-6 transition-colors duration-200">
      <div>
        <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Future Scenarios</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Set upcoming lectures and how many you plan to attend.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <StepperField
          id="future-total"
          label="Number of Lectures"
          value={futureTotal}
          onChange={handleFutureTotalChange}
        />

        <StepperField
          id="future-attend"
          label="Will Attend"
          hint={hasFutureInput ? `${futureAttend} / ${futureTotal}` : undefined}
          value={futureAttend}
          max={futureTotal}
          onChange={handleFutureAttendChange}
        />
      </div>

      {hasFutureInput && (
        <div className="flex items-center justify-between gap-3 border-t border-slate-100 dark:border-slate-800 pt-4">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Quick fill</span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setFutureAttend(0)}
              className={`touch-btn min-h-[44px] rounded-xl px-3.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 dark:focus-visible:ring-indigo-400 ${
                futureAttend === 0
                  ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200/80 dark:hover:bg-slate-700'
              }`}
            >
              Skip all
            </button>
            {futureTotal >= 2 && (
              <button
                type="button"
                onClick={() => setFutureAttend(Math.round(futureTotal / 2))}
                className={`touch-btn min-h-[44px] rounded-xl px-3.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 dark:focus-visible:ring-indigo-400 ${
                  futureAttend === Math.round(futureTotal / 2)
                    ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200/80 dark:hover:bg-slate-700'
                }`}
              >
                Half
              </button>
            )}
            <button
              type="button"
              onClick={() => setFutureAttend(futureTotal)}
              className={`touch-btn min-h-[44px] rounded-xl px-3.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 dark:focus-visible:ring-indigo-400 ${
                futureAttend === futureTotal
                  ? 'bg-indigo-700 dark:bg-indigo-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200/80 dark:hover:bg-slate-700'
              }`}
            >
              Attend all
            </button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-dvh bg-[#F5F6FA] dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col transition-colors duration-200">
      {/* Compact Sticky Top Bar (56px on mobile, well under 15% viewport cap) */}
      <header className="sticky top-0 z-30 border-b border-slate-200/70 dark:border-slate-800 bg-[#F5F6FA]/85 dark:bg-slate-950/85 backdrop-blur-md pt-safe transition-colors duration-200">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6 lg:h-16">
          <span className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0">
            Attendance Master
          </span>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="touch-btn inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 dark:focus-visible:ring-indigo-400"
            >
              {isDark ? (
                <Sun className="h-[18px] w-[18px]" aria-hidden="true" />
              ) : (
                <Moon className="h-[18px] w-[18px]" aria-hidden="true" />
              )}
            </button>

            {undoSnapshot ? (
              <button
                type="button"
                onClick={handleUndo}
                className="touch-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-indigo-700 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/60 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 dark:focus-visible:ring-indigo-400"
              >
                <Undo2 className="h-4 w-4" aria-hidden="true" />
                Undo reset
              </button>
            ) : (
              <button
                type="button"
                onClick={handleReset}
                disabled={!hasAnyValues}
                className="touch-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-50 transition-colors disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 dark:focus-visible:ring-indigo-400"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Reset
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pt-5 pb-10 sm:px-6 lg:pt-8 pb-safe">
        {/* Desktop layout: all sections visible side by side */}
        <div className="hidden lg:grid lg:grid-cols-12 lg:items-start lg:gap-8">
          <section className="space-y-6 lg:col-span-7">
            {currentInputsCard}
            {futureInputsCard}
          </section>

          <aside className="space-y-6 lg:col-span-5 lg:sticky lg:top-24">
            {summaryCard}
            {futureProjectionCard}
          </aside>
        </div>

        {/* Mobile / tablet layout: live summary always visible + thumb-friendly Current/Future tabs */}
        <div className="space-y-4 lg:hidden">
          {summaryCard}

          <div
            role="tablist"
            aria-label="Calculator sections"
            className="grid grid-cols-2 gap-1 rounded-2xl bg-slate-200/70 dark:bg-slate-900 dark:ring-1 dark:ring-slate-800 p-1 transition-colors duration-200"
          >
            {(['current', 'future'] as const).map((tab) => {
              const selected = activeTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveTab(tab)}
                  className={`relative touch-btn min-h-[44px] rounded-xl text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 dark:focus-visible:ring-indigo-400 ${
                    selected
                      ? 'text-slate-900 dark:text-slate-50'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {selected && (
                    <motion.span
                      layoutId="mobile-tab-indicator"
                      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                      className="absolute inset-0 rounded-xl bg-white dark:bg-slate-800 shadow-xs"
                    />
                  )}
                  <span className="relative z-10">
                    {tab === 'current' ? 'Current' : 'Future'}
                    {tab === 'future' && hasFutureInput && (
                      <span className="ml-1.5 font-mono text-xs text-indigo-700 dark:text-indigo-400 tabular-nums">
                        {futurePercentage.toFixed(0)}%
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          <AnimatePresence mode="wait" initial={false}>
            {activeTab === 'current' ? (
              <motion.div
                key="tab-current"
                role="tabpanel"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                className="space-y-4"
              >
                {currentInputsCard}
              </motion.div>
            ) : (
              <motion.div
                key="tab-future"
                role="tabpanel"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                className="space-y-4"
              >
                {futureProjectionCard}
                {futureInputsCard}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}

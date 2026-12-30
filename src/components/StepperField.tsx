import { Minus, Plus } from 'lucide-react';

interface StepperFieldProps {
  id: string;
  label: string;
  hint?: string;
  value: number;
  min?: number;
  max?: number;
  onChange: (next: number) => void;
}

export function StepperField({
  id,
  label,
  hint,
  value,
  min = 0,
  max,
  onChange,
}: StepperFieldProps) {
  const canDecrement = value > min;
  const canIncrement = max === undefined || value < max;

  const handleInputChange = (raw: string) => {
    const digitsOnly = raw.replace(/\D/g, '');
    if (digitsOnly === '') {
      onChange(min);
      return;
    }
    const parsed = parseInt(digitsOnly, 10);
    const clampedMin = Math.max(min, parsed);
    onChange(max !== undefined ? Math.min(max, clampedMin) : clampedMin);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-sm font-medium text-slate-800 dark:text-slate-200">
          {label}
        </label>
        {hint && (
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap shrink-0">
            {hint}
          </span>
        )}
      </div>

      <div className="flex items-center gap-2 rounded-2xl bg-slate-100/90 dark:bg-slate-800/80 p-1.5 ring-1 ring-inset ring-slate-200/70 dark:ring-slate-700/80 focus-within:ring-2 focus-within:ring-indigo-600 dark:focus-within:ring-indigo-400 focus-within:bg-white dark:focus-within:bg-slate-800 transition-all duration-150">
        <button
          type="button"
          aria-label={`Decrease ${label}`}
          disabled={!canDecrement}
          onClick={() => onChange(Math.max(min, value - 1))}
          className="touch-btn flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-100 shadow-xs transition-transform duration-100 active:scale-95 hover:bg-slate-50 dark:hover:bg-slate-600 disabled:opacity-35 disabled:shadow-none disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 dark:focus-visible:ring-indigo-400"
        >
          <Minus className="h-5 w-5" strokeWidth={2.25} />
        </button>

        <input
          id={id}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          value={value === 0 ? '' : String(value)}
          placeholder="0"
          onChange={(e) => handleInputChange(e.target.value)}
          aria-label={label}
          className="h-11 w-full min-w-0 bg-transparent text-center font-mono text-xl font-semibold text-slate-900 dark:text-slate-50 tabular-nums placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none"
        />

        <button
          type="button"
          aria-label={`Increase ${label}`}
          disabled={!canIncrement}
          onClick={() => {
            const next = value + 1;
            onChange(max !== undefined ? Math.min(max, next) : next);
          }}
          className="touch-btn flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white dark:bg-slate-700 text-slate-700 dark:text-slate-100 shadow-xs transition-transform duration-100 active:scale-95 hover:bg-slate-50 dark:hover:bg-slate-600 disabled:opacity-35 disabled:shadow-none disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 dark:focus-visible:ring-indigo-400"
        >
          <Plus className="h-5 w-5" strokeWidth={2.25} />
        </button>
      </div>
    </div>
  );
}

export type CalculatorMode = 'compound' | 'cc' | 'emi';

export interface CalculatorModeOption {
    id: CalculatorMode;
    label: string;
}

export const CALCULATOR_MODES: CalculatorModeOption[] = [
    { id: 'compound', label: 'Compound Loan' },
    { id: 'cc', label: 'CC Loan' },
    { id: 'emi', label: 'EMI Calculator' },
];

interface CalculatorNavProps {
    activeMode: CalculatorMode;
    onChange: (mode: CalculatorMode) => void;
}

export function CalculatorNav({ activeMode, onChange }: CalculatorNavProps) {
    return (
        <nav
            aria-label="Calculator modes"
            className="inline-flex flex-wrap rounded-xl border border-slate-200 bg-slate-100 p-1"
        >
            {CALCULATOR_MODES.map((mode) => {
                const active = activeMode === mode.id;
                return (
                    <button
                        key={mode.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onChange(mode.id)}
                        className={`whitespace-nowrap rounded-lg px-3.5 py-1.5 text-sm font-medium transition ${active
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                            }`}
                    >
                        {mode.label}
                    </button>
                );
            })}
        </nav>
    );
}
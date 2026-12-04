import type {
    CalculatorFormDraft,
    RepaymentDraft,
    ValidationErrors,
} from '../utils/formatters';

interface FieldErrorProps {
    message?: string;
}

function FieldError({ message }: FieldErrorProps) {
    return (
        <p
            aria-live="polite"
            // role={message ? 'alert' : undefined}
            className="mt-1 min-h-5 truncate text-xs leading-5 text-rose-600"
            title={message}
        >
            {message ?? ''}
        </p>
    );
}

function getInputClassName(hasError: boolean): string {
    return [
        'mt-1 block w-full rounded-lg border px-3 py-2 text-sm shadow-2xs outline-none transition',
        hasError
            ? 'border-rose-500 text-rose-950 focus:border-rose-500 focus:ring-2 focus:ring-rose-500/20'
            : 'border-slate-300 text-slate-900 focus:border-slate-500 focus:ring-2 focus:ring-slate-500/20',
    ].join(' ');
}

interface LoanCalculatorFormProps {
    draft: CalculatorFormDraft;
    errors: ValidationErrors | null;
    onFieldChange: (
        field: keyof Omit<CalculatorFormDraft, 'repayments'>,
        value: string
    ) => void;
    onAddRepayment: () => void;
    onRepaymentChange: (
        id: string,
        field: keyof Omit<RepaymentDraft, 'id'>,
        value: string
    ) => void;
    onRemoveRepayment: (id: string) => void;
    onReset: () => void;
}

export function LoanCalculatorForm({
    draft,
    errors,
    onFieldChange,
    onAddRepayment,
    onRepaymentChange,
    onRemoveRepayment,
    onReset,
}: LoanCalculatorFormProps) {
    return (
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-5 flex items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                    <h2 className="text-lg font-semibold text-slate-900">
                        Loan &amp; Accrual Parameters
                    </h2>
                    <p className="text-sm text-slate-500">
                        Actual/365 day count, inclusive dates, and annual June 30 interest
                        capitalization.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={onReset}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                >
                    Reset
                </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                    <label
                        htmlFor="principal"
                        className="mb-1.5 block text-sm font-medium text-slate-700"
                    >
                        Opening Principal (BDT)
                    </label>
                    <input
                        id="principal"
                        type="text"
                        inputMode="decimal"
                        value={draft.principal}
                        onChange={(e) => onFieldChange('principal', e.target.value)}
                        placeholder="e.g., 1,00,000"
                        aria-invalid={Boolean(errors?.principal)}
                        className={getInputClassName(Boolean(errors?.principal))}
                    />
                    <FieldError message={errors?.principal} />
                </div>

                <div>
                    <label
                        htmlFor="annual-rate"
                        className="mb-1.5 block text-sm font-medium text-slate-700"
                    >
                        Annual Interest Rate (%)
                    </label>
                    <input
                        id="annual-rate"
                        type="text"
                        inputMode="decimal"
                        value={draft.annualRatePercent}
                        onChange={(e) => onFieldChange('annualRatePercent', e.target.value)}
                        placeholder="e.g., 12.50"
                        aria-invalid={Boolean(errors?.annualRatePercent)}
                        className={getInputClassName(Boolean(errors?.annualRatePercent))}
                    />
                    <FieldError message={errors?.annualRatePercent} />
                </div>

                <div>
                    <label
                        htmlFor="opening-date"
                        className="mb-1.5 block text-sm font-medium text-slate-700"
                    >
                        Opening Date (Inclusive)
                    </label>
                    <input
                        id="opening-date"
                        type="date"
                        value={draft.openingDate}
                        onChange={(e) => onFieldChange('openingDate', e.target.value)}
                        aria-invalid={Boolean(errors?.openingDate)}
                        className={getInputClassName(Boolean(errors?.openingDate))}
                    />
                    <FieldError message={errors?.openingDate} />
                </div>

                <div>
                    <label
                        htmlFor="current-date"
                        className="mb-1.5 block text-sm font-medium text-slate-700"
                    >
                        Current / As-Of Date (Inclusive)
                    </label>
                    <input
                        id="current-date"
                        type="date"
                        value={draft.currentDate}
                        onChange={(e) => onFieldChange('currentDate', e.target.value)}
                        aria-invalid={Boolean(errors?.currentDate)}
                        className={getInputClassName(Boolean(errors?.currentDate))}
                    />
                    <FieldError message={errors?.currentDate} />
                </div>
            </div>

            <div className="mt-6 border-t border-slate-100 pt-5">
                <div className="mb-3 flex items-center justify-between gap-2">
                    <div>
                        <h3 className="text-sm font-semibold text-slate-800">
                            Mid-Period Repayments
                        </h3>
                        <p className="text-xs text-slate-500">
                            Applied to accrued interest first, then principal. June 30 payments
                            apply before capitalization.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onAddRepayment}
                        className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-slate-800"
                    >
                        + Add Repayment
                    </button>
                </div>

                {draft.repayments.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-500">
                        No repayments added. Interest will accrue continuously and capitalize
                        on June 30.
                    </p>
                ) : (
                    <div className="space-y-3">
                        {draft.repayments.map((rep, index) => {
                            const repErr = errors?.repayments[rep.id];
                            return (
                                <div
                                    key={rep.id}
                                    className="rounded-lg border border-slate-200 bg-slate-50/60 p-3"
                                >
                                    <div>
                                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                                            <div>
                                                <label
                                                    htmlFor={`rep-date-${rep.id}`}
                                                    className="mb-1 block text-xs font-medium text-slate-700"
                                                >
                                                    Repayment #{index + 1} Date
                                                </label>
                                                <input
                                                    id={`rep-date-${rep.id}`}
                                                    type="date"
                                                    value={rep.date}
                                                    onChange={(e) =>
                                                        onRepaymentChange(rep.id, 'date', e.target.value)
                                                    }
                                                    aria-invalid={Boolean(errors?.repayments[rep.id]?.date)}
                                                    className={getInputClassName(Boolean(errors?.repayments[rep.id]?.date))}
                                                />
                                            </div>

                                            <div>
                                                <label
                                                    htmlFor={`rep-amount-${rep.id}`}
                                                    className="mb-1 block text-xs font-medium text-slate-700"
                                                >
                                                    Amount (BDT)
                                                </label>
                                                <input
                                                    id={`rep-amount-${rep.id}`}
                                                    type="text"
                                                    inputMode="decimal"
                                                    value={rep.amount}
                                                    onChange={(e) =>
                                                        onRepaymentChange(rep.id, 'amount', e.target.value)
                                                    }
                                                    placeholder="e.g., 15,000"
                                                    aria-invalid={Boolean(errors?.repayments[rep.id]?.amount)}
                                                    className={getInputClassName(Boolean(errors?.repayments[rep.id]?.amount))}
                                                />
                                            </div>

                                            <button
                                                type="button"
                                                onClick={() => onRemoveRepayment(rep.id)}
                                                className="h-10 rounded-lg border border-red-200 bg-white px-3 text-xs font-medium text-red-600 transition hover:bg-red-50"
                                            >
                                                Remove
                                            </button>
                                        </div>

                                        {(repErr?.date || repErr?.amount) && (
                                            <div className="mt-1 grid grid-cols-1 gap-4 sm:grid-cols-[1fr_1fr_auto]">
                                                <div>
                                                    <FieldError message={repErr?.date} />
                                                </div>
                                                <div>
                                                    <FieldError message={repErr?.amount} />
                                                </div>
                                                <div className="hidden sm:block" />
                                            </div>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div >
                )}
            </div >
        </section >
    );
}
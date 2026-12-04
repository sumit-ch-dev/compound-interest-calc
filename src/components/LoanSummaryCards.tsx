import type { CompoundInterestResult } from '../utils/compoundInterest';
import { formatBdt } from '../utils/formatters';

interface LoanSummaryCardsProps {
    result: CompoundInterestResult | null;
}

function SummaryCardSkeleton() {
    return (
        <div
            aria-hidden="true"
            className="animate-pulse rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
        >
            <div className="h-3 w-24 rounded bg-slate-400" />
            <div className="mt-3 h-7 w-36 rounded bg-slate-400" />
            <div className="mt-2 h-3 w-20 rounded bg-slate-400" />
        </div>
    );
}

export function LoanSummaryCards({ result }: LoanSummaryCardsProps) {
    if (!result) {
        return (
            <section
                aria-label="Loan summary loading"
                className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
            >
                <SummaryCardSkeleton />
                <SummaryCardSkeleton />
                <SummaryCardSkeleton />
                <SummaryCardSkeleton />
            </section>
        );
    }

    return (
        <section className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                        Total Balance
                    </p>
                    <p className="mt-2 text-2xl font-bold text-slate-900">
                        {formatBdt(result.totalBalance)}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                        Principal + uncapitalized interest
                    </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                        Current Principal
                    </p>
                    <p className="mt-2 text-2xl font-bold text-slate-900">
                        {formatBdt(result.principalBalance)}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                        Includes June 30 capitalizations
                    </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                        Accrued Interest (Uncapitalized)
                    </p>
                    <p className="mt-2 text-2xl font-bold text-slate-900">
                        {formatBdt(result.unappliedAccruedInterest)}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                        Awaiting next June 30 or settlement
                    </p>
                </div>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-4">
                <div>
                    <p className="text-xs text-slate-500">Total Interest Accrued</p>
                    <p className="mt-1 text-sm font-semibold text-slate-900">
                        {formatBdt(result.totalInterestAccrued)}
                    </p>
                </div>

                <div>
                    <p className="text-xs text-slate-500">Total Interest Paid</p>
                    <p className="mt-1 text-sm font-semibold text-slate-900">
                        {formatBdt(result.totalInterestPaid)}
                    </p>
                </div>

                <div>
                    <p className="text-xs text-slate-500">Total Principal Repaid</p>
                    <p className="mt-1 text-sm font-semibold text-slate-900">
                        {formatBdt(result.totalPrincipalRepaid)}
                    </p>
                </div>

                <div>
                    <p className="text-xs text-slate-500">Inclusive Accrual Days</p>
                    <p className="mt-1 text-sm font-semibold text-slate-900">
                        {result.totalAccrualDays} days (Actual/365)
                    </p>
                </div>
            </div>
        </section>
    );
}
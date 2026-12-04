import type { LedgerEvent } from '../utils/compoundInterest';
import { formatBdt } from '../utils/formatters';

interface LoanLedgerTableProps {
    events: LedgerEvent[] | null;
}

export function LoanLedgerTable({ events }: LoanLedgerTableProps) {
    if (!events) {
        return null;
    }

    return (
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4">
                <h2 className="text-lg font-semibold text-slate-900">
                    Repayment &amp; Capitalization Ledger
                </h2>
                <p className="text-sm text-slate-500">
                    Chronological record of repayments (interest first, then principal)
                    and annual June 30 interest capitalizations.
                </p>
            </div>

            {events.length === 0 ? (
                <p className="rounded-lg border border-dashed border-slate-200 bg-slate-50 px-4 py-4 text-sm text-slate-500">
                    No repayments or June 30 capitalizations occurred within this inclusive
                    date range.
                </p>
            ) : (
                <div className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                        <thead>
                            <tr className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                                <th className="px-3 py-2.5">Date</th>
                                <th className="px-3 py-2.5">Event</th>
                                <th className="px-3 py-2.5 text-right">Payment / Capitalized</th>
                                <th className="px-3 py-2.5 text-right">To Interest</th>
                                <th className="px-3 py-2.5 text-right">To Principal</th>
                                <th className="px-3 py-2.5 text-right">
                                    Accrued Interest After
                                </th>
                                <th className="px-3 py-2.5 text-right">Principal After</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {events.map((event, index) => {
                                const isRepayment = event.type === 'REPAYMENT';
                                const primaryAmount = isRepayment
                                    ? event.repaymentAmount ?? '0.00'
                                    : event.capitalizedInterest ?? '0.00';

                                return (
                                    <tr
                                        key={`${event.date}-${event.type}-${index}`}
                                        className="hover:bg-slate-50/70"
                                    >
                                        <td className="whitespace-nowrap px-3 py-2.5 font-mono text-xs text-slate-800">
                                            {event.date}
                                        </td>
                                        <td className="whitespace-nowrap px-3 py-2.5">
                                            {isRepayment ? (
                                                <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                                                    Repayment
                                                </span>
                                            ) : (
                                                <span className="inline-flex rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                                                    June 30 Capitalization
                                                </span>
                                            )}
                                        </td>
                                        <td className="whitespace-nowrap px-3 py-2.5 text-right font-medium text-slate-900">
                                            {formatBdt(primaryAmount)}
                                        </td>
                                        <td className="whitespace-nowrap px-3 py-2.5 text-right text-slate-700">
                                            {isRepayment
                                                ? formatBdt(event.appliedToInterest ?? '0.00')
                                                : '—'}
                                        </td>
                                        <td className="whitespace-nowrap px-3 py-2.5 text-right text-slate-700">
                                            {isRepayment
                                                ? formatBdt(event.appliedToPrincipal ?? '0.00')
                                                : formatBdt(event.capitalizedInterest ?? '0.00')}
                                        </td>
                                        <td className="whitespace-nowrap px-3 py-2.5 text-right text-slate-700">
                                            {formatBdt(event.accruedInterestAfter)}
                                        </td>
                                        <td className="whitespace-nowrap px-3 py-2.5 text-right font-semibold text-slate-900">
                                            {formatBdt(event.principalAfter)}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}
        </section>
    );
}
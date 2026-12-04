import type { LedgerEvent } from '../utils/compoundInterest';
import { formatBdt } from '../utils/formatters';

interface LoanLedgerTableProps {
    events: LedgerEvent[] | null;
}

function LedgerSkeletonRows() {
    return (
        <>
            {Array.from({ length: 4 }).map((_, idx) => (
                <tr key={idx} className="animate-pulse border-t border-slate-100">
                    <td className="px-4 py-3">
                        <div className="h-4 w-24 rounded bg-slate-200" />
                    </td>
                    <td className="px-4 py-3">
                        <div className="h-4 w-32 rounded bg-slate-200" />
                    </td>
                    <td className="px-4 py-3">
                        <div className="ml-auto h-4 w-20 rounded bg-slate-200" />
                    </td>
                    <td className="px-4 py-3">
                        <div className="ml-auto h-4 w-24 rounded bg-slate-200" />
                    </td>
                </tr>
            ))}
        </>
    );
}

// export function LoanLedgerTable({ events }: LoanLedgerTableProps) {
//     if (!events) {
//         return null;
//     }

//     return (
//         <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
//             <div className="mb-4">
//                 <h2 className="text-lg font-semibold text-slate-900">
//                     Repayment &amp; Capitalization Ledger
//                 </h2>
//                 <p className="text-sm text-slate-500">
//                     Chronological record of repayments (interest first, then principal)
//                     and annual June 30 interest capitalizations.
//                 </p>
//             </div>

//             {events.length === 0 ? (
//                 <p className="rounded-lg border border-dashed border-slate-200 bg-slate-50 px-4 py-4 text-sm text-slate-500">
//                     No repayments or June 30 capitalizations occurred within this inclusive
//                     date range.
//                 </p>
//             ) : (
//                 <div className="overflow-x-auto">
//                     <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
//                         <thead>
//                             <tr className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
//                                 <th className="px-3 py-2.5">Date</th>
//                                 <th className="px-3 py-2.5">Event</th>
//                                 <th className="px-3 py-2.5 text-right">Payment / Capitalized</th>
//                                 <th className="px-3 py-2.5 text-right">To Interest</th>
//                                 <th className="px-3 py-2.5 text-right">To Principal</th>
//                                 <th className="px-3 py-2.5 text-right">
//                                     Accrued Interest After
//                                 </th>
//                                 <th className="px-3 py-2.5 text-right">Principal After</th>
//                             </tr>
//                         </thead>
//                         <tbody className="divide-y divide-slate-100">
//                             {events.map((event, index) => {
//                                 const isRepayment = event.type === 'REPAYMENT';
//                                 const primaryAmount = isRepayment
//                                     ? event.repaymentAmount ?? '0.00'
//                                     : event.capitalizedInterest ?? '0.00';

//                                 return (
//                                     <tr
//                                         key={`${event.date}-${event.type}-${index}`}
//                                         className="hover:bg-slate-50/70"
//                                     >
//                                         <td className="whitespace-nowrap px-3 py-2.5 font-mono text-xs text-slate-800">
//                                             {event.date}
//                                         </td>
//                                         <td className="whitespace-nowrap px-3 py-2.5">
//                                             {isRepayment ? (
//                                                 <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
//                                                     Repayment
//                                                 </span>
//                                             ) : (
//                                                 <span className="inline-flex rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800">
//                                                     June 30 Capitalization
//                                                 </span>
//                                             )}
//                                         </td>
//                                         <td className="whitespace-nowrap px-3 py-2.5 text-right font-medium text-slate-900">
//                                             {formatBdt(primaryAmount)}
//                                         </td>
//                                         <td className="whitespace-nowrap px-3 py-2.5 text-right text-slate-700">
//                                             {isRepayment
//                                                 ? formatBdt(event.appliedToInterest ?? '0.00')
//                                                 : '—'}
//                                         </td>
//                                         <td className="whitespace-nowrap px-3 py-2.5 text-right text-slate-700">
//                                             {isRepayment
//                                                 ? formatBdt(event.appliedToPrincipal ?? '0.00')
//                                                 : formatBdt(event.capitalizedInterest ?? '0.00')}
//                                         </td>
//                                         <td className="whitespace-nowrap px-3 py-2.5 text-right text-slate-700">
//                                             {formatBdt(event.accruedInterestAfter)}
//                                         </td>
//                                         <td className="whitespace-nowrap px-3 py-2.5 text-right font-semibold text-slate-900">
//                                             {formatBdt(event.principalAfter)}
//                                         </td>
//                                     </tr>
//                                 );
//                             })}
//                         </tbody>
//                     </table>
//                 </div>
//             )}
//         </section>
//     );
// }
export function LoanLedgerTable({ events }: LoanLedgerTableProps) {
    return (
        <section
            aria-label="Loan ledger events"
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
        >
            <h2 className="mb-3 text-base font-semibold text-slate-900">
                Ledger Events
            </h2>

            <div className="max-h-96 overflow-y-auto overflow-x-auto [overflow-anchor:none]">
                <table className="min-w-full divide-y divide-slate-200 text-sm">
                    <thead className="sticky top-0 bg-slate-50 text-left text-xs font-medium uppercase tracking-wider text-slate-500">
                        <tr>
                            <th className="px-4 py-2.5">Date</th>
                            <th className="px-4 py-2.5">Event</th>
                            <th className="px-4 py-2.5 text-right">Interest / Amount</th>
                            <th className="px-4 py-2.5 text-right">Principal After</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 bg-white">
                        {events === null ? (
                            <LedgerSkeletonRows />
                        ) : events.length === 0 ? (
                            <tr>
                                <td
                                    colSpan={4}
                                    className="px-4 py-8 text-center text-sm text-slate-500"
                                >
                                    No capitalization or repayment events in this date range.
                                </td>
                            </tr>
                        ) : (
                            events.map((ev, idx) => (
                                <tr key={`${ev.date}-${ev.type}-${idx}`} className="h-11">
                                    <td className="whitespace-nowrap px-4 py-3 font-mono text-xs text-slate-700">
                                        {ev.date}
                                    </td>
                                    <td className="whitespace-nowrap px-4 py-3 text-amber-800">
                                        {ev.type === 'JUNE_30_CAPITALIZATION'
                                            ? 'June 30 Capitalization'
                                            : 'Repayment'}
                                    </td>
                                    <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-xs text-slate-800">
                                        {ev.type === 'JUNE_30_CAPITALIZATION'
                                            ? ev.capitalizedInterest
                                            : ev.repaymentAmount}
                                    </td>
                                    <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-xs text-slate-900">
                                        {ev.principalAfter}
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </section>
    );
}
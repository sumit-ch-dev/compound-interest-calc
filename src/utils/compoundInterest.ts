import Decimal from 'decimal.js';

export interface LoanRepayment {
    /** ISO date string in YYYY-MM-DD format */
    date: string;
    amount: number | string;
}

/** Reserved hook for future penal interest rules (not active yet). */
export interface FuturePenalInterestConfig {
    enabled?: boolean;
    annualPenalRatePercent?: number | string;
    dueDate?: string;
}

export interface CompoundInterestInput {
    principal: number | string;
    /** Annual nominal interest rate as a percentage (e.g., 9 for 9%) */
    annualRatePercent: number | string;
    /** Inclusive start date in YYYY-MM-DD format */
    openingDate: string;
    /** Inclusive end / as-of date in YYYY-MM-DD format */
    currentDate: string;
    repayments?: LoanRepayment[];
    /** Optional placeholder for upcoming penal interest support */
    penalConfig?: FuturePenalInterestConfig;
}

export interface LedgerEvent {
    date: string;
    type: 'REPAYMENT' | 'JUNE_30_CAPITALIZATION';
    repaymentAmount?: string;
    appliedToInterest?: string;
    appliedToPrincipal?: string;
    capitalizedInterest?: string;
    accruedInterestAfter: string;
    principalAfter: string;
}

export interface CompoundInterestResult {
    totalAccrualDays: number;
    principalBalance: string;
    unappliedAccruedInterest: string;
    totalBalance: string;
    totalInterestAccrued: string;
    totalInterestPaid: string;
    totalPrincipalRepaid: string;
    events: LedgerEvent[];
}

const ZERO = new Decimal(0);
const DAYS_IN_YEAR = new Decimal(365);
const MS_PER_DAY = 86_400_000;

function parseUtcDate(isoDate: string): Date {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
    if (!match) {
        throw new Error(`Invalid date "${isoDate}". Expected YYYY-MM-DD.`);
    }
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);

    const utcDate = new Date(Date.UTC(year, month - 1, day));
    if (
        utcDate.getUTCFullYear() !== year ||
        utcDate.getUTCMonth() !== month - 1 ||
        utcDate.getUTCDate() !== day
    ) {
        throw new Error(`Non-existent calendar date "${isoDate}".`);
    }
    return utcDate;
}

function formatUtcDate(utcDate: Date): string {
    const y = String(utcDate.getUTCFullYear()).padStart(4, '0');
    const m = String(utcDate.getUTCMonth() + 1).padStart(2, '0');
    const d = String(utcDate.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

function isJune30(utcDate: Date): boolean {
    return utcDate.getUTCMonth() === 5 && utcDate.getUTCDate() === 30;
}

function toMoney(value: Decimal): string {
    return value.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toFixed(2);
}

export function calculateCompoundInterest(
    input: CompoundInterestInput
): CompoundInterestResult {
    const start = parseUtcDate(input.openingDate);
    const end = parseUtcDate(input.currentDate);

    if (end.getTime() < start.getTime()) {
        throw new Error('currentDate cannot be earlier than openingDate.');
    }

    const initialPrincipal = new Decimal(input.principal || 0);
    if (initialPrincipal.lt(ZERO)) {
        throw new Error('Initial principal cannot be negative.');
    }

    const annualRate = new Decimal(input.annualRatePercent || 0).div(100);
    if (annualRate.lt(ZERO)) {
        throw new Error('Annual interest rate cannot be negative.');
    }

    const dailyRate = annualRate.div(DAYS_IN_YEAR);

    // Group valid repayments within [openingDate, currentDate] by YYYY-MM-DD
    const repaymentsByDate = new Map<string, Decimal[]>();
    for (const rep of input.repayments ?? []) {
        const repDate = parseUtcDate(rep.date);
        const amount = new Decimal(rep.amount || 0);
        if (amount.lt(ZERO)) {
            throw new Error(`Repayment amount on ${rep.date} cannot be negative.`);
        }
        if (amount.isZero()) continue;

        // Ignore repayments outside the inclusive [openingDate, currentDate] window
        if (repDate.getTime() < start.getTime() || repDate.getTime() > end.getTime()) {
            continue;
        }

        const key = formatUtcDate(repDate);
        const existing = repaymentsByDate.get(key) ?? [];
        existing.push(amount);
        repaymentsByDate.set(key, existing);
    }

    let principal = initialPrincipal;
    let accruedInterest = ZERO;
    let totalInterestAccrued = ZERO;
    let totalInterestPaid = ZERO;
    let totalPrincipalRepaid = ZERO;
    let totalAccrualDays = 0;
    const events: LedgerEvent[] = [];

    for (let ms = start.getTime(); ms <= end.getTime(); ms += MS_PER_DAY) {
        const currentDay = new Date(ms);
        const isoDay = formatUtcDate(currentDay);
        totalAccrualDays += 1;

        // 1. Daily accrual on active principal (Actual/365, inclusive day)
        const dayInterest = principal.times(dailyRate);
        accruedInterest = accruedInterest.plus(dayInterest);
        totalInterestAccrued = totalInterestAccrued.plus(dayInterest);

        // 2. Apply repayments on this date BEFORE June 30 capitalization
        const dayRepayments = repaymentsByDate.get(isoDay);
        if (dayRepayments) {
            for (const payment of dayRepayments) {
                const paidInterest = Decimal.min(accruedInterest, payment);
                accruedInterest = accruedInterest.minus(paidInterest);
                totalInterestPaid = totalInterestPaid.plus(paidInterest);

                const remainingAfterInterest = payment.minus(paidInterest);
                // Guard against negative principal
                const paidPrincipal = Decimal.min(principal, remainingAfterInterest);
                principal = principal.minus(paidPrincipal);
                if (principal.lt(ZERO)) {
                    principal = ZERO;
                }
                totalPrincipalRepaid = totalPrincipalRepaid.plus(paidPrincipal);

                events.push({
                    date: isoDay,
                    type: 'REPAYMENT',
                    repaymentAmount: toMoney(payment),
                    appliedToInterest: toMoney(paidInterest),
                    appliedToPrincipal: toMoney(paidPrincipal),
                    accruedInterestAfter: toMoney(accruedInterest),
                    principalAfter: toMoney(principal),
                });
            }
        }

        // 3. Capitalize accrued interest into principal on June 30
        if (isJune30(currentDay)) {
            const capitalized = accruedInterest;
            principal = principal.plus(capitalized);
            accruedInterest = ZERO;

            events.push({
                date: isoDay,
                type: 'JUNE_30_CAPITALIZATION',
                capitalizedInterest: toMoney(capitalized),
                accruedInterestAfter: toMoney(accruedInterest),
                principalAfter: toMoney(principal),
            });
        }
    }

    return {
        totalAccrualDays,
        principalBalance: toMoney(principal),
        unappliedAccruedInterest: toMoney(accruedInterest),
        totalBalance: toMoney(principal.plus(accruedInterest)),
        totalInterestAccrued: toMoney(totalInterestAccrued),
        totalInterestPaid: toMoney(totalInterestPaid),
        totalPrincipalRepaid: toMoney(totalPrincipalRepaid),
        events,
    };
}
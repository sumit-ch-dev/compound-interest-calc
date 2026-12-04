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

type CheckpointKind = 'REPAYMENT' | 'JUNE_30';

interface Checkpoint {
    date: Date;
    iso: string;
    ms: number;
    kind: CheckpointKind;
    order: number;
    amount?: Decimal;
}

const ZERO = new Decimal(0);
const DAYS_IN_YEAR = new Decimal(365);
const MS_PER_DAY = 86_400_000;
const MIN_YEAR = 1900;
const MAX_YEAR = 2100;
const MAX_SPAN_YEARS = 100;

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

function validateYearGuard(start: Date, end: Date): void {
    const startYear = start.getUTCFullYear();
    const endYear = end.getUTCFullYear();

    if (
        startYear < MIN_YEAR ||
        startYear > MAX_YEAR ||
        endYear < MIN_YEAR ||
        endYear > MAX_YEAR
    ) {
        throw new Error(
            `Dates must have a year between ${MIN_YEAR} and ${MAX_YEAR}.`
        );
    }

    if (Math.abs(endYear - startYear) > MAX_SPAN_YEARS) {
        throw new Error(
            `Date span cannot exceed ${MAX_SPAN_YEARS} years.`
        );
    }
}

function buildCheckpoints(
    start: Date,
    end: Date,
    repayments: LoanRepayment[]
): Checkpoint[] {
    const checkpoints: Checkpoint[] = [];

    // 1. Repayments within inclusive [start, end] (order = 0: runs before June 30)
    for (const rep of repayments) {
        const repDate = parseUtcDate(rep.date);
        const amount = new Decimal(rep.amount || 0);
        if (amount.lt(ZERO)) {
            throw new Error(`Repayment amount on ${rep.date} cannot be negative.`);
        }
        if (amount.isZero()) continue;

        if (repDate.getTime() < start.getTime() || repDate.getTime() > end.getTime()) {
            continue;
        }

        checkpoints.push({
            date: repDate,
            iso: formatUtcDate(repDate),
            ms: repDate.getTime(),
            kind: 'REPAYMENT',
            order: 0,
            amount,
        });
    }

    // 2. June 30 capitalization dates within inclusive [start, end] (order = 1)
    for (let year = start.getUTCFullYear(); year <= end.getUTCFullYear(); year += 1) {
        const june30 = new Date(Date.UTC(year, 5, 30)); // Month 5 = June
        const ms = june30.getTime();
        if (ms >= start.getTime() && ms <= end.getTime()) {
            checkpoints.push({
                date: june30,
                iso: formatUtcDate(june30),
                ms,
                kind: 'JUNE_30',
                order: 1,
            });
        }
    }

    // Sort chronologically; on the same date, REPAYMENT (0) comes before JUNE_30 (1)
    checkpoints.sort((a, b) => a.ms - b.ms || a.order - b.order);
    return checkpoints;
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

    validateYearGuard(start, end);

    const initialPrincipal = new Decimal(input.principal || 0);
    if (initialPrincipal.lt(ZERO)) {
        throw new Error('Initial principal cannot be negative.');
    }

    const annualRate = new Decimal(input.annualRatePercent || 0).div(100);
    if (annualRate.lt(ZERO)) {
        throw new Error('Annual interest rate cannot be negative.');
    }

    const dailyRate = annualRate.div(DAYS_IN_YEAR);
    const checkpoints = buildCheckpoints(start, end, input.repayments ?? []);

    let principal = initialPrincipal;
    let accruedInterest = ZERO;
    let totalInterestAccrued = ZERO;
    let totalInterestPaid = ZERO;
    let totalPrincipalRepaid = ZERO;

    // Inclusive window [start, end] always includes start itself as 1 day
    let totalAccrualDays = 1;
    let cursorMs = start.getTime();
    const events: LedgerEvent[] = [];

    const accrueDays = (days: number) => {
        if (days <= 0) return;
        totalAccrualDays += days;
        const intervalInterest = principal.times(dailyRate).times(days);
        accruedInterest = accruedInterest.plus(intervalInterest);
        totalInterestAccrued = totalInterestAccrued.plus(intervalInterest);
    };

    for (const cp of checkpoints) {
        // Advance from cursorMs up to cp.ms (days between the two dates)
        const deltaDays = Math.round((cp.ms - cursorMs) / MS_PER_DAY);
        accrueDays(deltaDays);
        cursorMs = cp.ms;

        if (cp.kind === 'REPAYMENT' && cp.amount) {
            const payment = cp.amount;
            const paidInterest = Decimal.min(accruedInterest, payment);
            accruedInterest = accruedInterest.minus(paidInterest);
            totalInterestPaid = totalInterestPaid.plus(paidInterest);

            const remainingAfterInterest = payment.minus(paidInterest);
            const paidPrincipal = Decimal.min(principal, remainingAfterInterest);
            principal = principal.minus(paidPrincipal);
            if (principal.lt(ZERO)) {
                principal = ZERO;
            }
            totalPrincipalRepaid = totalPrincipalRepaid.plus(paidPrincipal);

            events.push({
                date: cp.iso,
                type: 'REPAYMENT',
                repaymentAmount: toMoney(payment),
                appliedToInterest: toMoney(paidInterest),
                appliedToPrincipal: toMoney(paidPrincipal),
                accruedInterestAfter: toMoney(accruedInterest),
                principalAfter: toMoney(principal),
            });
        } else if (cp.kind === 'JUNE_30') {
            const capitalized = accruedInterest;
            principal = principal.plus(capitalized);
            accruedInterest = ZERO;

            events.push({
                date: cp.iso,
                type: 'JUNE_30_CAPITALIZATION',
                capitalizedInterest: toMoney(capitalized),
                accruedInterestAfter: toMoney(accruedInterest),
                principalAfter: toMoney(principal),
            });
        }
    }

    // Accrue remaining days from the last checkpoint to inclusive end
    const trailingDays = Math.round((end.getTime() - cursorMs) / MS_PER_DAY);
    accrueDays(trailingDays);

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
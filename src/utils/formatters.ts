import Decimal from 'decimal.js';
import type { CompoundInterestInput, LoanRepayment } from './compoundInterest';

export interface RepaymentDraft {
    id: string;
    date: string;
    amount: string;
}

export interface CalculatorFormDraft {
    principal: string;
    annualRatePercent: string;
    openingDate: string;
    currentDate: string;
    repayments: RepaymentDraft[];
}

export interface ValidationErrors {
    principal?: string;
    annualRatePercent?: string;
    openingDate?: string;
    currentDate?: string;
    repayments: Record<string, { date?: string; amount?: string }>;
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isValidIsoDate(value: string): boolean {
    const match = ISO_DATE_RE.exec(value.trim());
    if (!match) return false;

    const year = Number(value.slice(0, 4));
    const month = Number(value.slice(5, 7));
    const day = Number(value.slice(8, 10));

    const utcDate = new Date(Date.UTC(year, month - 1, day));
    return (
        utcDate.getUTCFullYear() === year &&
        utcDate.getUTCMonth() === month - 1 &&
        utcDate.getUTCDate() === day
    );
}

export function isValidRepaymentDate(value: string, openingDate: string, currentDate: string): boolean {
    if (!isValidIsoDate(value)) return false;

    const date = new Date(value);
    const opening = new Date(openingDate);
    const current = new Date(currentDate);

    return date >= opening && date <= current;
}

/**
 * Parses a user-entered numeric string into a finite Decimal without throwing.
 * Returns null when empty or non-numeric.
 */
export function parseDecimalInput(raw: string): Decimal | null {
    const cleaned = raw.replace(/[,\s৳]/g, '').trim();
    if (!cleaned) return null;

    try {
        const value = new Decimal(cleaned);
        if (!value.isFinite()) return null;
        return value;
    } catch {
        return null;
    }
}

/**
 * Formats a two-decimal numeric string (or Decimal) in Bangladeshi Taka (৳)
 * using South Asian digit grouping (e.g., 1,25,000.00).
 */
export function formatBdt(amount: string | Decimal, includeSymbol = true): string {
    const dec = amount instanceof Decimal ? amount : new Decimal(amount || 0);
    const rounded = dec.toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
    const isNegative = rounded.isNegative();
    const absFixed = rounded.abs().toFixed(2);
    const [integerPart, fractionPart] = absFixed.split('.');

    let groupedInteger = integerPart;
    if (integerPart.length > 3) {
        const lastThree = integerPart.slice(-3);
        const remaining = integerPart.slice(0, -3);
        const groupedRemaining = remaining.replace(/\B(?=(\d{2})+(?!\d))/g, ',');
        groupedInteger = `${groupedRemaining},${lastThree}`;
    }

    const sign = isNegative ? '-' : '';
    const symbol = includeSymbol ? '৳' : '';
    return `${sign}${symbol}${groupedInteger}.${fractionPart}`;
}

export function formatPercent(rate: string | number | Decimal): string {
    const dec = rate instanceof Decimal ? rate : new Decimal(rate || 0);
    return `${dec.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toFixed(2)}%`;
}

export function validateCalculatorDraft(draft: CalculatorFormDraft): {
    isValid: boolean;
    errors: ValidationErrors;
    parsedInput: CompoundInterestInput | null;
} {
    const errors: ValidationErrors = { repayments: {} };

    const principalDec = parseDecimalInput(draft.principal);
    if (!principalDec) {
        errors.principal = 'Enter a valid principal amount.';
    } else if (principalDec.lt(0)) {
        errors.principal = 'Principal cannot be negative.';
    }

    const rateDec = parseDecimalInput(draft.annualRatePercent);
    if (!rateDec) {
        errors.annualRatePercent = 'Enter a valid annual interest rate.';
    } else if (rateDec.lt(0)) {
        errors.annualRatePercent = 'Interest rate cannot be negative.';
    }

    const openingValid = isValidIsoDate(draft.openingDate);
    if (!openingValid) {
        errors.openingDate = 'Select or enter a valid opening date (YYYY-MM-DD).';
    }

    const currentValid = isValidIsoDate(draft.currentDate);
    if (!currentValid) {
        errors.currentDate = 'Select or enter a valid current/as-of date (YYYY-MM-DD).';
    }

    if (openingValid && currentValid && draft.currentDate < draft.openingDate) {
        errors.currentDate = 'Current date cannot be earlier than opening date.';
    }

    const validRepayments: LoanRepayment[] = [];
    for (const rep of draft.repayments) {
        const repErrors: { date?: string; amount?: string } = {};
        const repDateValid = isValidRepaymentDate(rep.date, draft.openingDate, draft.currentDate);
        const repAmountDec = parseDecimalInput(rep.amount);

        if (!repDateValid) {
            repErrors.date = 'Enter a valid repayment date.';
        }
        if (!repAmountDec) {
            repErrors.amount = 'Enter a valid repayment amount.';
        } else if (repAmountDec.lte(0)) {
            repErrors.amount = 'Repayment amount must be greater than 0.';
        }

        if (Object.keys(repErrors).length > 0) {
            errors.repayments[rep.id] = repErrors;
        } else if (repAmountDec) {
            validRepayments.push({
                date: rep.date.trim(),
                amount: repAmountDec.toFixed(),
            });
        }
    }

    const hasTopLevelError = Boolean(
        errors.principal ||
        errors.annualRatePercent ||
        errors.openingDate ||
        errors.currentDate
    );
    const hasRepaymentError = Object.keys(errors.repayments).length > 0;

    if (
        hasTopLevelError ||
        hasRepaymentError ||
        !principalDec ||
        !rateDec
    ) {
        return { isValid: false, errors, parsedInput: null };
    }

    return {
        isValid: true,
        errors,
        parsedInput: {
            principal: principalDec.toFixed(),
            annualRatePercent: rateDec.toFixed(),
            openingDate: draft.openingDate.trim(),
            currentDate: draft.currentDate.trim(),
            repayments: validRepayments,
        },
    };
}
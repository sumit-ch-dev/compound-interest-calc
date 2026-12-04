import { describe, expect, it } from 'vitest';
import {
    formatBdt,
    formatPercent,
    isValidIsoDate,
    parseDecimalInput,
    validateCalculatorDraft,
    type CalculatorFormDraft,
} from './formatters';

describe('formatters and validation helpers', () => {
    describe('isValidIsoDate', () => {
        it('accepts valid YYYY-MM-DD calendar dates including leap days', () => {
            expect(isValidIsoDate('2026-06-30')).toBe(true);
            expect(isValidIsoDate('2024-02-29')).toBe(true);
        });

        it('rejects non-existent dates and malformed strings', () => {
            expect(isValidIsoDate('2026-02-29')).toBe(false);
            expect(isValidIsoDate('2026-13-01')).toBe(false);
            expect(isValidIsoDate('30-06-2026')).toBe(false);
            expect(isValidIsoDate('2026/06/30')).toBe(false);
            expect(isValidIsoDate('')).toBe(false);
        });
    });

    describe('parseDecimalInput', () => {
        it('strips commas, whitespace, and BDT symbols while preserving precision', () => {
            expect(parseDecimalInput('1,25,000.50')?.toString()).toBe('125000.5');
            expect(parseDecimalInput('  ৳ 50,000 ')?.toString()).toBe('50000');
        });

        it('returns null for empty or non-numeric values', () => {
            expect(parseDecimalInput('')).toBeNull();
            expect(parseDecimalInput('   ')).toBeNull();
            expect(parseDecimalInput('abc')).toBeNull();
            expect(parseDecimalInput('NaN')).toBeNull();
            expect(parseDecimalInput('Infinity')).toBeNull();
        });
    });

    describe('formatBdt and formatPercent', () => {
        it('formats BDT amounts using South Asian grouping and two decimal places', () => {
            expect(formatBdt('999.5')).toBe('৳999.50');
            expect(formatBdt('1000')).toBe('৳1,000.00');
            expect(formatBdt('125000')).toBe('৳1,25,000.00');
            expect(formatBdt('10000000')).toBe('৳1,00,00,000.00');
        });

        it('supports negative values and omitting the currency symbol', () => {
            expect(formatBdt('-12500')).toBe('-৳12,500.00');
            expect(formatBdt('12500', false)).toBe('12,500.00');
        });

        it('formats percentages to two decimal places', () => {
            expect(formatPercent(9)).toBe('9.00%');
            expect(formatPercent('10.256')).toBe('10.26%');
        });
    });

    describe('validateCalculatorDraft', () => {
        const validDraft: CalculatorFormDraft = {
            principal: '1,00,000',
            annualRatePercent: '9.5',
            openingDate: '2025-07-01',
            currentDate: '2026-06-30',
            repayments: [
                { id: 'rep-1', date: '2025-12-15', amount: '10,000' },
            ],
        };

        it('returns parsedInput when all fields and repayments are valid', () => {
            const result = validateCalculatorDraft(validDraft);

            expect(result.isValid).toBe(true);
            expect(result.errors).toEqual({ repayments: {} });
            expect(result.parsedInput).toEqual({
                principal: '100000',
                annualRatePercent: '9.5',
                openingDate: '2025-07-01',
                currentDate: '2026-06-30',
                repayments: [{ date: '2025-12-15', amount: '10000' }],
            });
        });

        it('flags negative principal, negative rate, inverted dates, and invalid repayments', () => {
            const result = validateCalculatorDraft({
                principal: '-100',
                annualRatePercent: '-2',
                openingDate: '2026-08-01',
                currentDate: '2026-07-01',
                repayments: [
                    { id: 'bad-1', date: '2026-02-29', amount: '0' },
                    { id: 'bad-2', date: '2026-07-15', amount: '-500' },
                ],
            });

            expect(result.isValid).toBe(false);
            expect(result.parsedInput).toBeNull();
            expect(result.errors.principal).toBe('Principal cannot be negative.');
            expect(result.errors.annualRatePercent).toBe(
                'Interest rate cannot be negative.'
            );
            expect(result.errors.currentDate).toBe(
                'Current date cannot be earlier than opening date.'
            );
            expect(result.errors.repayments['bad-1']).toEqual({
                date: 'Enter a valid repayment date.',
                amount: 'Repayment amount must be greater than 0.',
            });
            expect(result.errors.repayments['bad-2']).toEqual({
                amount: 'Repayment amount must be greater than 0.',
            });
        });
    });
});
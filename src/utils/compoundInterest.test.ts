import { describe, expect, it } from 'vitest';
import { calculateCompoundInterest } from './compoundInterest';

describe('calculateCompoundInterest', () => {
    it('accrues inclusively on openingDate and currentDate using Actual/365', () => {
        // Same-day range: 2026-07-01 to 2026-07-01 -> 1 inclusive day
        // 100,000 * (0.10 / 365) * 1 = 27.39726... -> 27.40
        const sameDay = calculateCompoundInterest({
            principal: 100_000,
            annualRatePercent: 10,
            openingDate: '2026-07-01',
            currentDate: '2026-07-01',
        });

        expect(sameDay.totalAccrualDays).toBe(1);
        expect(sameDay.principalBalance).toBe('100000.00');
        expect(sameDay.unappliedAccruedInterest).toBe('27.40');
        expect(sameDay.totalBalance).toBe('100027.40');
        expect(sameDay.events).toHaveLength(0);
    });

    it('uses 365 days in a leap year including Feb 29', () => {
        // 2024 is a leap year; 2024-02-28 to 2024-03-01 inclusive = 3 days (Feb 28, Feb 29, Mar 1)
        // 365,000 * (0.10 / 365) * 3 = 100 * 3 = 300.00
        const leapRange = calculateCompoundInterest({
            principal: 365_000,
            annualRatePercent: 10,
            openingDate: '2024-02-28',
            currentDate: '2024-03-01',
        });

        expect(leapRange.totalAccrualDays).toBe(3);
        expect(leapRange.unappliedAccruedInterest).toBe('300.00');
        expect(leapRange.totalBalance).toBe('365300.00');
    });

    it('capitalizes accrued interest on June 30 and keeps post-June-30 interest uncapitalized', () => {
        // 2025-07-01 to 2025-07-05 inclusive = 5 days
        // 365,000 * (0.10 / 365) = 100/day -> 500.00 over 5 days
        // 2026-06-30 is 365 days from 2025-07-01 inclusive: 365 * 100 = 36,500.00 capitalized
        const fullFiscalYear = calculateCompoundInterest({
            principal: 365_000,
            annualRatePercent: 10,
            openingDate: '2025-07-01',
            currentDate: '2026-06-30',
        });

        expect(fullFiscalYear.totalAccrualDays).toBe(365);
        expect(fullFiscalYear.principalBalance).toBe('401500.00');
        expect(fullFiscalYear.unappliedAccruedInterest).toBe('0.00');
        expect(fullFiscalYear.events).toHaveLength(1);
        expect(fullFiscalYear.events[0]).toMatchObject({
            date: '2026-06-30',
            type: 'JUNE_30_CAPITALIZATION',
            capitalizedInterest: '36500.00',
            accruedInterestAfter: '0.00',
            principalAfter: '401500.00',
        });

        // Extending one extra day to 2026-07-01 accrues on the newly capitalized 401,500.00:
        // 401,500 * (0.10 / 365) * 1 = 110.00 uncapitalized interest
        const afterJune30 = calculateCompoundInterest({
            principal: 365_000,
            annualRatePercent: 10,
            openingDate: '2025-07-01',
            currentDate: '2026-07-01',
        });

        expect(afterJune30.principalBalance).toBe('401500.00');
        expect(afterJune30.unappliedAccruedInterest).toBe('110.00');
        expect(afterJune30.totalBalance).toBe('401610.00');
    });

    it('applies repayment to accrued interest first, then reduces principal', () => {
        // 2025-07-01 to 2025-07-03 inclusive = 3 days at 100/day = 300.00 accrued interest
        // Repayment of 500.00 on 2025-07-03: 300.00 clears interest, 200.00 reduces principal from 365,000 to 364,800
        const result = calculateCompoundInterest({
            principal: 365_000,
            annualRatePercent: 10,
            openingDate: '2025-07-01',
            currentDate: '2025-07-03',
            repayments: [{ date: '2025-07-03', amount: 500 }],
        });

        expect(result.totalInterestPaid).toBe('300.00');
        expect(result.totalPrincipalRepaid).toBe('200.00');
        expect(result.unappliedAccruedInterest).toBe('0.00');
        expect(result.principalBalance).toBe('364800.00');
        expect(result.events).toEqual([
            {
                date: '2025-07-03',
                type: 'REPAYMENT',
                repaymentAmount: '500.00',
                appliedToInterest: '300.00',
                appliedToPrincipal: '200.00',
                accruedInterestAfter: '0.00',
                principalAfter: '364800.00',
            },
        ]);
    });

    it('processes a repayment on June 30 before June 30 capitalization', () => {
        // 2026-06-29 to 2026-06-30 inclusive = 2 days
        // 365,000 * (0.10 / 365) = 100/day -> 200.00 accrued by end of 2026-06-30
        // Repayment of 150.00 on 2026-06-30 reduces accrued interest from 200.00 to 50.00,
        // then June 30 capitalization capitalizes the remaining 50.00 into principal (365,050.00)
        const result = calculateCompoundInterest({
            principal: 365_000,
            annualRatePercent: 10,
            openingDate: '2026-06-29',
            currentDate: '2026-06-30',
            repayments: [{ date: '2026-06-30', amount: 150 }],
        });

        expect(result.events).toHaveLength(2);
        expect(result.events[0]).toMatchObject({
            date: '2026-06-30',
            type: 'REPAYMENT',
            repaymentAmount: '150.00',
            appliedToInterest: '150.00',
            appliedToPrincipal: '0.00',
            accruedInterestAfter: '50.00',
            principalAfter: '365000.00',
        });
        expect(result.events[1]).toMatchObject({
            date: '2026-06-30',
            type: 'JUNE_30_CAPITALIZATION',
            capitalizedInterest: '50.00',
            accruedInterestAfter: '0.00',
            principalAfter: '365050.00',
        });
        expect(result.principalBalance).toBe('365050.00');
        expect(result.unappliedAccruedInterest).toBe('0.00');
    });

    it('guards against negative principal on overpayment and ignores out-of-range repayments', () => {
        // 2026-07-01 to 2026-07-01 = 1 day at 0% rate -> 0.00 interest
        // Repayment of 5,000 on principal of 1,000 caps principal reduction at 1,000.00 (floor 0.00)
        // Repayments before openingDate or after currentDate are ignored
        const result = calculateCompoundInterest({
            principal: 1_000,
            annualRatePercent: 0,
            openingDate: '2026-07-01',
            currentDate: '2026-07-01',
            repayments: [
                { date: '2026-06-30', amount: 900 },
                { date: '2026-07-01', amount: 5_000 },
                { date: '2026-07-02', amount: 900 },
            ],
        });

        expect(result.principalBalance).toBe('0.00');
        expect(result.totalPrincipalRepaid).toBe('1000.00');
        expect(result.totalBalance).toBe('0.00');
        expect(result.events).toHaveLength(1);
        expect(result.events[0].date).toBe('2026-07-01');
    });

    it('throws clear errors for invalid dates or negative inputs', () => {
        expect(() =>
            calculateCompoundInterest({
                principal: 10_000,
                annualRatePercent: 10,
                openingDate: '2026-08-01',
                currentDate: '2026-07-01',
            })
        ).toThrow('currentDate cannot be earlier than openingDate.');

        expect(() =>
            calculateCompoundInterest({
                principal: -500,
                annualRatePercent: 10,
                openingDate: '2026-07-01',
                currentDate: '2026-07-10',
            })
        ).toThrow('Initial principal cannot be negative.');

        expect(() =>
            calculateCompoundInterest({
                principal: 10_000,
                annualRatePercent: 10,
                openingDate: '2026-02-29',
                currentDate: '2026-03-01',
            })
        ).toThrow('Non-existent calendar date "2026-02-29".');
    });
});
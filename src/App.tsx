import { useMemo, useState } from 'react';
import { LoanCalculatorForm } from './components/LoanCalculatorForm';
import { LoanLedgerTable } from './components/LoanLedgerTable';
import { LoanSummaryCards } from './components/LoanSummaryCards';
import { calculateCompoundInterest } from './utils/compoundInterest';
import {
  validateCalculatorDraft,
  type CalculatorFormDraft,
  type RepaymentDraft,
} from './utils/formatters';

function createInitialDraft(): CalculatorFormDraft {
  return {
    principal: '1,00,000',
    annualRatePercent: '9.00',
    openingDate: '2025-07-01',
    currentDate: '2026-12-04',
    repayments: [],
  };
}

export function App() {
  const [draft, setDraft] = useState<CalculatorFormDraft>(createInitialDraft);

  const evaluation = useMemo(() => {
    const validation = validateCalculatorDraft(draft);
    if (!validation.isValid || !validation.parsedInput) {
      return {
        errors: validation.errors,
        result: null,
      };
    }

    return {
      errors: null,
      result: calculateCompoundInterest(validation.parsedInput),
    };
  }, [draft]);

  const handleFieldChange = (
    field: keyof Omit<CalculatorFormDraft, 'repayments'>,
    value: string
  ) => {
    setDraft((prev) => ({ ...prev, [field]: value }));
  };

  const handleAddRepayment = () => {
    const nextRepayment: RepaymentDraft = {
      id: crypto.randomUUID(),
      date: draft.currentDate || draft.openingDate,
      amount: '',
    };
    setDraft((prev) => ({
      ...prev,
      repayments: [...prev.repayments, nextRepayment],
    }));
  };

  const handleRepaymentChange = (
    id: string,
    field: keyof Omit<RepaymentDraft, 'id'>,
    value: string
  ) => {
    setDraft((prev) => ({
      ...prev,
      repayments: prev.repayments.map((rep) =>
        rep.id === id ? { ...rep, [field]: value } : rep
      ),
    }));
  };

  const handleRemoveRepayment = (id: string) => {
    setDraft((prev) => ({
      ...prev,
      repayments: prev.repayments.filter((rep) => rep.id !== id),
    }));
  };

  const handleReset = () => {
    setDraft(createInitialDraft());
  };

  return (
    <div className="min-h-screen no-scrollbar overflow-y-auto bg-slate-50 py-8 text-slate-900">
      <main className="mx-auto max-w-5xl space-y-6 px-4 sm:px-6">
        <header className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Loan Compound Interest Calculator
          </h1>
          <p className="text-sm text-slate-600">
            Annual June 30 interest capitalization with Actual/365 day count,
            inclusive dates, and interest-first repayments.
          </p>
        </header>

        <LoanCalculatorForm
          draft={draft}
          errors={evaluation.errors}
          onFieldChange={handleFieldChange}
          onAddRepayment={handleAddRepayment}
          onRepaymentChange={handleRepaymentChange}
          onRemoveRepayment={handleRemoveRepayment}
          onReset={handleReset}
        />

        <LoanSummaryCards result={evaluation.result} />

        <LoanLedgerTable events={evaluation.result?.events ?? null} />
      </main>
    </div>
  );
}

export default App;
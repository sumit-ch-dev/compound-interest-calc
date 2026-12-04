import { useMemo, useState } from 'react';
import { LoanCalculatorForm } from './components/LoanCalculatorForm';
import { LoanLedgerTable } from './components/LoanLedgerTable';
import { LoanSummaryCards } from './components/LoanSummaryCards';
import { CalculatorNav, type CalculatorMode } from './components/CalculatorNav';
import { calculateCompoundInterest } from './utils/compoundInterest';
import {
  validateCalculatorDraft,
  type CalculatorFormDraft,
  type RepaymentDraft,
} from './utils/formatters';

function createInitialDraft(): CalculatorFormDraft {
  return {
    principal: '1,00,000',
    annualRatePercent: '12.50',
    openingDate: '2025-07-01',
    currentDate: '2026-12-04',
    repayments: [],
  };
}

export function App() {
  const [draft, setDraft] = useState<CalculatorFormDraft>(createInitialDraft);
  const [activeMode, setActiveMode] = useState<CalculatorMode>('compound');

  const evaluation = useMemo(() => {
    const validation = validateCalculatorDraft(draft);
    if (!validation.isValid || !validation.parsedInput) {
      return {
        errors: validation.errors,
        result: null,
      };
    }

    try {
      return {
        errors: null,
        result: calculateCompoundInterest(validation.parsedInput),
      };
    } catch (error) {
      return {
        errors: { general: (error as Error).message },
        result: null,
      };
    }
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
    <div className="min-h-screen bg-slate-50 py-8 text-slate-900">
      <main className="mx-auto max-w-5xl space-y-6 px-4 [overflow-anchor:none] sm:px-6">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Loan Interest Calculator
            </h1>
            <p className="text-sm text-slate-600">
              Local-first banking calculation &amp; schedule verification tool.
            </p>
          </div>

          <CalculatorNav activeMode={activeMode} onChange={setActiveMode} />
        </header>

        {activeMode === 'compound' && (
          <>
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
          </>
        )}

        {activeMode === 'cc' && (
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">
              CC Loan Calculator
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Revolving limit, daily debit/credit ledger, and periodic interest
              posting coming next.
            </p>
          </section>
        )}

        {activeMode === 'emi' && (
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">
              EMI Calculator
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Monthly installment schedule and 1-year expiry payoff solver
              coming next.
            </p>
          </section>
        )}
      </main>
    </div>
  );
}

export default App;
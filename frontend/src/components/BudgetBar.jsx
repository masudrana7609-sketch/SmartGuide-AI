import React from 'react';
import { AlertTriangle, TrendingUp } from 'lucide-react';

export default function BudgetBar({ spent, budget, currency = 'GBP', compact = false }) {
  const percentage = budget > 0 ? Math.min(100, (spent / budget) * 100) : 0;
  const remaining = budget - spent;
  const isOver = spent > budget;
  const isWarning = percentage >= 80;

  const barColor = isOver ? 'bg-red-500' : isWarning ? 'bg-amber-400' : 'bg-primary-500';
  const currencySymbol = currency === 'USD' ? '$' : currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : '$';

  if (compact) {
    return (
      <div className="space-y-1">
        <div className="flex justify-between text-xs text-slate-500">
          <span>{currencySymbol}{spent.toFixed(0)} spent</span>
          <span>{currencySymbol}{budget.toFixed(0)} limit</span>
        </div>
        <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
          <div className={`h-full rounded-full transition-all duration-500 ${barColor}`} style={{ width: `${percentage}%` }} />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-sm text-slate-500 font-medium">Today's Spending</p>
          <p className="text-3xl font-bold text-slate-900">
            {currencySymbol}{spent.toFixed(2)}
            <span className="text-base font-normal text-slate-400"> / {currencySymbol}{budget.toFixed(2)}</span>
          </p>
        </div>
        <div className="text-right">
          {isOver ? (
            <div>
              <p className="text-sm font-semibold text-red-600">Over budget!</p>
              <p className="text-xl font-bold text-red-500">-{currencySymbol}{Math.abs(remaining).toFixed(2)}</p>
            </div>
          ) : (
            <div>
              <p className="text-sm font-medium text-slate-500">Remaining</p>
              <p className={`text-xl font-bold ${isWarning ? 'text-amber-600' : 'text-green-600'}`}>
                {currencySymbol}{remaining.toFixed(2)}
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full transition-all duration-700 ${barColor}`} style={{ width: `${percentage}%` }} />
      </div>

      <div className="flex justify-between text-xs text-slate-400">
        <span className="flex items-center gap-1">
          <TrendingUp size={11} /> {percentage.toFixed(0)}% used
        </span>
        {isWarning && !isOver && (
          <span className="text-amber-500 font-medium flex items-center gap-1">
            <AlertTriangle size={11} /> Getting close to limit
          </span>
        )}
        {isOver && (
          <span className="text-red-500 font-medium flex items-center gap-1">
            <AlertTriangle size={11} /> Budget exceeded!
          </span>
        )}
      </div>
    </div>
  );
}

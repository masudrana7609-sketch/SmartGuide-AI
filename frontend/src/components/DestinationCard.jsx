import React from 'react';
import { CheckCircle, AlertTriangle } from 'lucide-react';

const budgetColors = {
  budget: 'bg-green-900/40 text-green-400',
  moderate: 'bg-yellow-900/40 text-yellow-400',
  splurge: 'bg-red-900/40 text-red-400',
};

export default function DestinationCard({ destination, dailyBudget, currency }) {
  const { name, description, estimated_daily_cost, highlights, best_for, budget_rating, emoji } = destination;
  const fitsbudget = estimated_daily_cost <= dailyBudget;
  const currencySymbol = currency === 'GBP' ? '£' : currency === 'EUR' ? '€' : '$';

  return (
    <div className="card hover:shadow-md transition-all duration-300 animate-slide-up group">
      <div className="p-5">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-3">
            <span className="text-4xl">{emoji || '🌍'}</span>
            <div>
              <h3 className="font-bold text-slate-900 text-lg leading-tight">{name}</h3>
              <span className={`badge text-xs mt-1 ${budgetColors[budget_rating] || budgetColors.moderate}`}>
                {budget_rating}
              </span>
            </div>
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold text-primary-600">
              {currencySymbol}{estimated_daily_cost}
            </p>
            <p className="text-xs text-slate-500">per day</p>
          </div>
        </div>

        <p className="text-slate-600 text-sm leading-relaxed mb-3">{description}</p>

        <div className="flex flex-wrap gap-1 mb-3">
          {highlights?.map((h, i) => (
            <span key={i} className="badge bg-slate-100 text-slate-600 text-xs">{h}</span>
          ))}
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-slate-100">
          <span className="text-xs text-slate-500">Best for: <span className="font-medium text-slate-700">{best_for}</span></span>
          {fitsbudget ? (
            <span className="flex items-center gap-1 text-xs font-medium text-green-400 bg-green-900/30 px-2 py-1 rounded-full">
              <CheckCircle size={11} /> Fits your budget
            </span>
          ) : (
            <span className="flex items-center gap-1 text-xs font-medium text-amber-400 bg-amber-900/30 px-2 py-1 rounded-full">
              <AlertTriangle size={11} /> Over budget
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

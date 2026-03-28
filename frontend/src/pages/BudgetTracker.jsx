import React, { useState, useEffect } from 'react';
import axios from 'axios';
import BudgetBar from '../components/BudgetBar.jsx';
import {
  Wallet, Receipt, Utensils, Bus, Building2, Ticket,
  ShoppingBag, CreditCard, Trash2, Plus, Loader2, BarChart3, PieChart
} from 'lucide-react';

const CATEGORIES = ['Food', 'Transport', 'Accommodation', 'Activities', 'Shopping', 'Other'];

const CATEGORY_ICONS = {
  Food: Utensils,
  Transport: Bus,
  Accommodation: Building2,
  Activities: Ticket,
  Shopping: ShoppingBag,
  Other: CreditCard,
};

const CATEGORY_COLORS = {
  Food: 'bg-orange-900/40 text-orange-400',
  Transport: 'bg-blue-900/40 text-blue-400',
  Accommodation: 'bg-purple-900/40 text-purple-400',
  Activities: 'bg-pink-900/40 text-pink-400',
  Shopping: 'bg-yellow-900/40 text-yellow-400',
  Other: 'bg-slate-300 text-slate-700',
};

export default function BudgetTracker() {
  const [budgetData, setBudgetData] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ category: 'Food', description: '', amount: '' });
  const [formError, setFormError] = useState('');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [editBudget, setEditBudget] = useState(false);
  const [newBudget, setNewBudget] = useState('');
  const [updating, setUpdating] = useState(false);

  useEffect(() => { loadData(); }, [selectedDate]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [budRes, histRes] = await Promise.all([
        axios.get(`/budget?date=${selectedDate}`),
        axios.get('/budget/history'),
      ]);
      setBudgetData(budRes.data);
      setHistory(histRes.data.history || []);
      setNewBudget(String(budRes.data.daily_budget || ''));
    } catch { /* fail silently */ } finally { setLoading(false); }
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!form.amount || isNaN(form.amount) || parseFloat(form.amount) <= 0)
      return setFormError('Enter a valid amount');
    setAdding(true); setFormError('');
    try {
      await axios.post('/budget', { ...form, amount: parseFloat(form.amount), date: selectedDate });
      setForm({ category: 'Food', description: '', amount: '' });
      await loadData();
    } catch (err) {
      setFormError(err.response?.data?.error || 'Failed to add expense');
    } finally { setAdding(false); }
  };

  const handleDelete = async (id) => {
    try { await axios.delete(`/budget/${id}`); await loadData(); } catch { /* fail silently */ }
  };

  const handleUpdateBudget = async () => {
    if (!newBudget || isNaN(newBudget) || parseFloat(newBudget) <= 0) return;
    setUpdating(true);
    try {
      await axios.patch('/budget/limit', { daily_budget: parseFloat(newBudget), currency: budgetData?.currency || 'GBP' });
      setEditBudget(false); await loadData();
    } catch { /* fail silently */ } finally { setUpdating(false); }
  };

  const currencySymbol = budgetData?.currency === 'EUR' ? '€' : budgetData?.currency === 'GBP' ? '£' : '$';

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 size={32} className="animate-spin text-primary-500" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="mb-8 animate-fade-in">
          <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl flex items-center justify-center">
              <Wallet size={20} strokeWidth={2} className="text-white" />
            </div>
            Budget Tracker
          </h1>
          <p className="text-slate-500 mt-1 ml-[52px]">Track every penny, travel smarter</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          <div className="lg:col-span-3 space-y-6">
            {/* Daily Budget Card */}
            <div className="card p-6 animate-slide-up">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="font-bold text-slate-900 flex items-center gap-2">
                    <BarChart3 size={16} className="text-primary-500" /> Daily Budget
                  </h2>
                  {editBudget ? (
                    <div className="flex items-center gap-2 mt-2">
                      <input type="number" className="input-field w-32 text-sm" value={newBudget}
                        onChange={(e) => setNewBudget(e.target.value)} min="1" autoFocus />
                      <button onClick={handleUpdateBudget} className="btn-primary text-sm py-2 px-3 flex items-center gap-1" disabled={updating}>
                        {updating ? <Loader2 size={12} className="animate-spin" /> : null} Save
                      </button>
                      <button onClick={() => setEditBudget(false)} className="btn-secondary text-sm py-2 px-3">Cancel</button>
                    </div>
                  ) : (
                    <button onClick={() => setEditBudget(true)} className="text-xs text-primary-600 hover:underline mt-0.5">
                      Edit limit
                    </button>
                  )}
                </div>
                <input type="date" className="input-field text-sm w-auto"
                  value={selectedDate} onChange={(e) => setSelectedDate(e.target.value)}
                  max={new Date().toISOString().split('T')[0]} />
              </div>
              {budgetData && <BudgetBar spent={budgetData.total_spent} budget={budgetData.daily_budget} currency={budgetData.currency} />}
            </div>

            {/* Add Expense */}
            <div className="card p-6 animate-slide-up">
              <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
                <Plus size={16} className="text-primary-500" /> Add Expense
              </h3>
              <form onSubmit={handleAdd} className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">Category</label>
                    <select className="input-field text-sm" value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}>
                      {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">Amount ({currencySymbol})</label>
                    <input type="number" className="input-field text-sm" placeholder="0.00"
                      value={form.amount} onChange={(e) => { setFormError(''); setForm({ ...form, amount: e.target.value }); }}
                      min="0.01" step="0.01" />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">Description (optional)</label>
                  <input type="text" className="input-field text-sm" placeholder="What did you spend on?"
                    value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                </div>
                {formError && <p className="text-red-500 text-xs">{formError}</p>}
                <button type="submit" className="btn-primary w-full text-sm flex items-center justify-center gap-2" disabled={adding}>
                  {adding ? <><Loader2 size={14} className="animate-spin" /> Adding...</> : <><Plus size={14} /> Add Expense</>}
                </button>
              </form>
            </div>

            {/* Expense List */}
            <div className="card animate-slide-up">
              <div className="p-5 border-b border-slate-100">
                <h3 className="font-bold text-slate-900 flex items-center gap-2">
                  <Receipt size={16} className="text-slate-500" /> Today's Expenses
                </h3>
              </div>
              {budgetData?.logs?.length === 0 ? (
                <div className="p-8 text-center text-slate-400">
                  <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-3">
                    <Receipt size={22} strokeWidth={1.5} className="text-slate-300" />
                  </div>
                  <p>No expenses logged for this date</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {budgetData?.logs?.map((log) => {
                    const Icon = CATEGORY_ICONS[log.category] || CreditCard;
                    const colorClass = CATEGORY_COLORS[log.category] || CATEGORY_COLORS.Other;
                    return (
                      <div key={log.id} className="flex items-center gap-3 p-4 hover:bg-slate-50 transition-colors">
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center flex-none ${colorClass}`}>
                          <Icon size={16} strokeWidth={2} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-slate-800 truncate">{log.description || log.category}</p>
                          <p className="text-xs text-slate-400">
                            {log.category} · {new Date(log.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                        <p className="font-bold text-slate-900">{currencySymbol}{parseFloat(log.amount).toFixed(2)}</p>
                        <button onClick={() => handleDelete(log.id)}
                          className="text-slate-300 hover:text-red-400 transition-colors ml-1 p-1 rounded-lg hover:bg-red-950/30">
                          <Trash2 size={14} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-2 space-y-6">
            {/* 7-Day Overview */}
            <div className="card p-5 animate-slide-up">
              <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
                <BarChart3 size={16} className="text-primary-500" /> 7-Day Overview
              </h3>
              {history.length === 0 ? (
                <p className="text-slate-400 text-sm text-center py-4">No data yet</p>
              ) : (
                <div className="space-y-3">
                  {history.map((day) => (
                    <div key={day.date}>
                      <div className="flex justify-between text-xs text-slate-500 mb-1">
                        <span>{new Date(day.date + 'T00:00:00').toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' })}</span>
                        <span className="font-medium">{currencySymbol}{parseFloat(day.total_spent).toFixed(2)}</span>
                      </div>
                      <BudgetBar spent={parseFloat(day.total_spent)} budget={budgetData?.daily_budget || 50}
                        currency={budgetData?.currency} compact />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Category Breakdown */}
            {budgetData?.logs?.length > 0 && (
              <div className="card p-5 animate-slide-up">
                <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
                  <PieChart size={16} className="text-accent-500" /> Today's Breakdown
                </h3>
                {CATEGORIES.filter((cat) => budgetData.logs.some((l) => l.category === cat)).map((cat) => {
                  const Icon = CATEGORY_ICONS[cat];
                  const colorClass = CATEGORY_COLORS[cat];
                  const total = budgetData.logs.filter((l) => l.category === cat).reduce((s, l) => s + parseFloat(l.amount), 0);
                  return (
                    <div key={cat} className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0">
                      <span className="flex items-center gap-2 text-sm">
                        <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${colorClass}`}>
                          <Icon size={13} strokeWidth={2} />
                        </div>
                        <span className="text-slate-700">{cat}</span>
                      </span>
                      <span className="font-semibold text-slate-800">{currencySymbol}{total.toFixed(2)}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

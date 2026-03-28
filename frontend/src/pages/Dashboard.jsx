import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import DestinationCard from '../components/DestinationCard.jsx';
import BudgetBar from '../components/BudgetBar.jsx';
import MapView from '../components/MapView.jsx';
import { Camera, Globe, Wallet, Sparkles, Map, Loader2, SlidersHorizontal, UtensilsCrossed } from 'lucide-react';

export default function Dashboard() {
  const { user } = useAuth();
  const [destinations, setDestinations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [budget, setBudget] = useState(null);
  const [filter, setFilter] = useState('all');

  useEffect(() => { loadBudget(); }, []);

  const loadBudget = async () => {
    try {
      const res = await axios.get('/budget');
      setBudget(res.data);
    } catch { /* non-critical */ }
  };

  const fetchRecommendations = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await axios.post('/recommendations');
      setDestinations(res.data.destinations || []);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to fetch recommendations');
    } finally {
      setLoading(false);
    }
  };

  const filtered = destinations.filter((d) => {
    if (filter === 'fits') return d.estimated_daily_cost <= (user?.daily_budget || Infinity);
    if (filter === 'budget') return d.budget_rating === 'budget';
    return true;
  });

  const greeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const currencySymbol = user?.currency === 'GBP' ? '£' : user?.currency === 'EUR' ? '€' : '$';

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="mb-8 animate-fade-in">
          <h1 className="text-3xl font-bold text-slate-900">
            {greeting()}, {user?.name?.split(' ')[0]}! 👋
          </h1>
          <p className="text-slate-500 mt-1">
            {user?.travel_style ? `${user.travel_style} traveler` : 'Ready to explore?'} ·{' '}
            Budget: <span className="font-semibold text-primary-600">{currencySymbol}{user?.daily_budget}/day</span>
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Budget Card */}
          <div className="card p-5">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-8 h-8 bg-green-900/40 rounded-lg flex items-center justify-center">
                <Wallet size={16} className="text-green-600" />
              </div>
              <span className="font-semibold text-slate-800 text-sm">Today's Budget</span>
            </div>
            {budget ? (
              <BudgetBar spent={budget.total_spent} budget={budget.daily_budget} currency={budget.currency} />
            ) : (
              <p className="text-slate-400 text-sm text-center py-2">No spending logged today</p>
            )}
            <Link to="/budget" className="btn-secondary w-full mt-4 text-sm flex items-center justify-center gap-2">
              <Wallet size={14} /> Track Spending
            </Link>
          </div>

          {/* Scan Card */}
          <div className="card p-5 flex flex-col items-center justify-center text-center">
            <div className="w-14 h-14 bg-gradient-to-br from-primary-800/50 to-primary-700/50 rounded-2xl flex items-center justify-center mb-3">
              <Camera size={26} strokeWidth={1.5} className="text-primary-600" />
            </div>
            <h3 className="font-bold text-slate-900 mb-1">Scan a Landmark</h3>
            <p className="text-slate-500 text-sm mb-4">Upload a photo to identify places and get travel info</p>
            <Link to="/image-analysis" className="btn-primary w-full text-sm flex items-center justify-center gap-2">
              <Camera size={14} /> Scan Now
            </Link>
          </div>

          {/* Discover Card */}
          <div className="card p-5 flex flex-col items-center justify-center text-center">
            <div className="w-14 h-14 bg-gradient-to-br from-accent-800/50 to-accent-700/50 rounded-2xl flex items-center justify-center mb-3">
              <Globe size={26} strokeWidth={1.5} className="text-accent-600" />
            </div>
            <h3 className="font-bold text-slate-900 mb-1">Get AI Recommendations</h3>
            <p className="text-slate-500 text-sm mb-4">Destinations tailored to your budget & style</p>
            <button onClick={fetchRecommendations} className="btn-accent w-full text-sm flex items-center justify-center gap-2" disabled={loading}>
              {loading ? (
                <><Loader2 size={14} className="animate-spin" /> Finding places...</>
              ) : (
                <><Globe size={14} /> Discover Places</>
              )}
            </button>
          </div>
        </div>

        {/* Restaurant Scout Card */}
        <div className="grid grid-cols-1 mb-8">
          <div className="card p-5 flex flex-col items-center justify-center text-center">
            <div className="w-14 h-14 bg-gradient-to-br from-primary-800/50 to-accent-700/50 rounded-2xl flex items-center justify-center mb-3">
              <UtensilsCrossed size={26} strokeWidth={1.5} className="text-primary-600" />
            </div>
            <h3 className="font-bold text-slate-900 mb-1">Restaurant Scout</h3>
            <p className="text-slate-500 text-sm mb-4">Upload a restaurant or menu photo — AI picks the best dishes & drinks</p>
            <Link to="/restaurant-scout" className="btn-primary w-full text-sm flex items-center justify-center gap-2">
              <UtensilsCrossed size={14} /> Scout Now
            </Link>
          </div>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm">
            {error}
          </div>
        )}

        {loading && (
          <div className="flex flex-col items-center justify-center py-16 animate-fade-in">
            <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mb-4" />
            <p className="text-slate-500 font-medium">SmartGuide AI is finding your perfect destinations...</p>
            <p className="text-slate-400 text-sm mt-1">This takes a few seconds</p>
          </div>
        )}

        {destinations.length > 0 && !loading && (
          <div className="space-y-8 animate-slide-up">
            {/* Destination Cards */}
            <div>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 gap-3">
                <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                  <Sparkles size={20} className="text-accent-500" />
                  Recommended for you
                </h2>
                <div className="flex items-center gap-2 flex-wrap">
                  <SlidersHorizontal size={14} className="text-slate-400" />
                  {['all', 'fits', 'budget'].map((f) => (
                    <button
                      key={f}
                      onClick={() => setFilter(f)}
                      className={`px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
                        filter === f
                          ? 'bg-primary-600 text-white'
                          : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {f === 'all' ? 'All' : f === 'fits' ? 'Fits my budget' : 'Budget picks'}
                    </button>
                  ))}
                </div>
              </div>

              {filtered.length === 0 ? (
                <div className="text-center py-12 text-slate-400">
                  <p>No destinations match this filter. Try "All" to see everything.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filtered.map((dest, i) => (
                    <DestinationCard key={i} destination={dest} dailyBudget={user?.daily_budget || 50} currency={user?.currency || 'GBP'} />
                  ))}
                </div>
              )}
            </div>

            {/* Map View */}
            <MapView destinations={destinations} currency={user?.currency || 'GBP'} />
          </div>
        )}

        {destinations.length === 0 && !loading && (
          <div className="text-center py-16 animate-fade-in">
            <div className="w-20 h-20 bg-slate-100 rounded-3xl flex items-center justify-center mx-auto mb-4">
              <Map size={36} strokeWidth={1.5} className="text-slate-400" />
            </div>
            <h3 className="text-xl font-bold text-slate-700 mb-2">Where will you go next?</h3>
            <p className="text-slate-400 mb-6">Hit "Discover Places" and let AI find your perfect match</p>
            <div className="flex flex-wrap justify-center gap-2">
              {(user?.interests || []).slice(0, 4).map((i) => (
                <span key={i} className="badge bg-primary-900/50 text-primary-300">{i}</span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

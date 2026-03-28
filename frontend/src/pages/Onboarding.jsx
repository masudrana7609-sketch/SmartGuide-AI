import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

const INTERESTS = [
  { id: 'history', label: 'History & Culture', emoji: '🏛️' },
  { id: 'food', label: 'Food & Cuisine', emoji: '🍜' },
  { id: 'nature', label: 'Nature & Hiking', emoji: '🏔️' },
  { id: 'beaches', label: 'Beaches', emoji: '🏖️' },
  { id: 'nightlife', label: 'Nightlife', emoji: '🎉' },
  { id: 'art', label: 'Art & Museums', emoji: '🎨' },
  { id: 'adventure', label: 'Adventure Sports', emoji: '🧗' },
  { id: 'photography', label: 'Photography', emoji: '📷' },
  { id: 'shopping', label: 'Shopping', emoji: '🛍️' },
  { id: 'wellness', label: 'Wellness & Yoga', emoji: '🧘' },
  { id: 'local', label: 'Local Experiences', emoji: '🤝' },
  { id: 'festivals', label: 'Festivals & Events', emoji: '🎪' },
];

const TRAVEL_STYLES = [
  { id: 'backpacker', label: 'Backpacker', emoji: '🎒', desc: 'Hostels, local transport, street food' },
  { id: 'budget', label: 'Budget Traveler', emoji: '💼', desc: 'Smart spending, some comfort' },
  { id: 'comfort', label: 'Comfort Seeker', emoji: '🏨', desc: 'Nice hotels, mix of dining' },
  { id: 'flashpacker', label: 'Flashpacker', emoji: '💻', desc: 'Remote work friendly, co-working' },
];

const DISLIKES = [
  { id: 'crowds', label: 'Crowded places', emoji: '👥' },
  { id: 'tours', label: 'Guided tours', emoji: '🚌' },
  { id: 'hot_weather', label: 'Hot weather', emoji: '🌡️' },
  { id: 'cold_weather', label: 'Cold weather', emoji: '❄️' },
  { id: 'long_flights', label: 'Long flights', emoji: '✈️' },
  { id: 'tourist_traps', label: 'Tourist traps', emoji: '📸' },
  { id: 'partying', label: 'Party scenes', emoji: '🎊' },
  { id: 'luxury', label: 'Luxury/fancy places', emoji: '💎' },
];

const CURRENCIES = [
  { code: 'USD', symbol: '$', label: 'US Dollar' },
  { code: 'EUR', symbol: '€', label: 'Euro' },
  { code: 'GBP', symbol: '£', label: 'British Pound' },
  { code: 'CAD', symbol: 'C$', label: 'Canadian Dollar' },
  { code: 'AUD', symbol: 'A$', label: 'Australian Dollar' },
];

const STEPS = ['Interests', 'Travel Style', 'Avoid', 'Budget'];

export default function Onboarding() {
  const { user, completeOnboarding } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [interests, setInterests] = useState([]);
  const [travelStyle, setTravelStyle] = useState('');
  const [dislikes, setDislikes] = useState([]);
  const [budget, setBudget] = useState('50');
  const [currency, setCurrency] = useState('GBP');

  const toggleItem = (arr, setArr, id) => {
    setArr(arr.includes(id) ? arr.filter((i) => i !== id) : [...arr, id]);
  };

  const handleNext = () => {
    if (step === 0 && interests.length === 0) {
      return setError('Pick at least one interest!');
    }
    if (step === 1 && !travelStyle) {
      return setError('Choose your travel style!');
    }
    setError('');
    setStep(step + 1);
  };

  const handleFinish = async () => {
    if (!budget || isNaN(budget) || parseFloat(budget) <= 0) {
      return setError('Enter a valid daily budget');
    }
    setLoading(true);
    try {
      await completeOnboarding({
        interests,
        travel_style: travelStyle,
        dislikes,
        daily_budget: parseFloat(budget),
        currency,
      });
      navigate('/dashboard');
    } catch {
      setError('Something went wrong. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-xl animate-fade-in">
        <div className="text-center mb-6">
          <p className="text-slate-500 text-sm font-medium">
            Hey {user?.name?.split(' ')[0]}! Let's personalize your experience 🎯
          </p>
        </div>

        <div className="flex gap-2 mb-6">
          {STEPS.map((s, i) => (
            <div key={s} className="flex-1">
              <div className={`h-2 rounded-full transition-all duration-300 ${i <= step ? 'bg-primary-500' : 'bg-slate-200'}`} />
              <p className={`text-xs mt-1 text-center ${i === step ? 'text-primary-600 font-semibold' : 'text-slate-400'}`}>{s}</p>
            </div>
          ))}
        </div>

        <div className="card p-6">
          {error && (
            <div className="mb-4 p-3 bg-red-950/30 border border-red-900/40 rounded-xl text-red-400 text-sm">
              {error}
            </div>
          )}

          {step === 0 && (
            <div>
              <h2 className="text-xl font-bold text-slate-900 mb-1">What do you love? ❤️</h2>
              <p className="text-slate-500 text-sm mb-4">Pick everything that excites you about travel</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {INTERESTS.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => { setError(''); toggleItem(interests, setInterests, item.id); }}
                    className={`p-3 rounded-xl border-2 text-left transition-all duration-200 ${
                      interests.includes(item.id)
                        ? 'border-primary-500 bg-primary-900/50 text-primary-300'
                        : 'border-slate-200 hover:border-slate-300 text-slate-700'
                    }`}
                  >
                    <span className="text-xl block mb-1">{item.emoji}</span>
                    <span className="text-xs font-medium">{item.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 1 && (
            <div>
              <h2 className="text-xl font-bold text-slate-900 mb-1">Your travel style? 🧳</h2>
              <p className="text-slate-500 text-sm mb-4">This helps us match your vibe</p>
              <div className="space-y-3">
                {TRAVEL_STYLES.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => { setError(''); setTravelStyle(s.id); }}
                    className={`w-full p-4 rounded-xl border-2 text-left transition-all duration-200 ${
                      travelStyle === s.id
                        ? 'border-primary-500 bg-primary-50'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{s.emoji}</span>
                      <div>
                        <p className="font-semibold text-slate-900">{s.label}</p>
                        <p className="text-xs text-slate-500">{s.desc}</p>
                      </div>
                      {travelStyle === s.id && <span className="ml-auto text-primary-500">✓</span>}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 2 && (
            <div>
              <h2 className="text-xl font-bold text-slate-900 mb-1">What to avoid? 🚫</h2>
              <p className="text-slate-500 text-sm mb-4">Optional — helps us filter better recommendations</p>
              <div className="grid grid-cols-2 gap-2">
                {DISLIKES.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => toggleItem(dislikes, setDislikes, item.id)}
                    className={`p-3 rounded-xl border-2 text-left transition-all duration-200 flex items-center gap-2 ${
                      dislikes.includes(item.id)
                        ? 'border-red-500 bg-red-950/30 text-red-400'
                        : 'border-slate-200 hover:border-slate-300 text-slate-700'
                    }`}
                  >
                    <span>{item.emoji}</span>
                    <span className="text-xs font-medium">{item.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 3 && (
            <div>
              <h2 className="text-xl font-bold text-slate-900 mb-1">Daily budget? 💸</h2>
              <p className="text-slate-500 text-sm mb-4">Set your comfortable daily spend (all expenses)</p>
              <div className="flex gap-3 mb-4">
                <select
                  className="input-field w-28 flex-none"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                >
                  {CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>{c.symbol} {c.code}</option>
                  ))}
                </select>
                <input
                  type="number"
                  className="input-field flex-1"
                  placeholder="50"
                  value={budget}
                  onChange={(e) => { setError(''); setBudget(e.target.value); }}
                  min="1"
                  step="1"
                />
              </div>
              <div className="grid grid-cols-4 gap-2">
                {[25, 50, 100, 150].map((v) => (
                  <button
                    key={v}
                    onClick={() => setBudget(String(v))}
                    className={`py-2 rounded-xl text-sm font-medium border-2 transition-colors ${
                      budget === String(v) ? 'border-primary-500 bg-primary-900/50 text-primary-300' : 'border-slate-200 text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    ${v}
                  </button>
                ))}
              </div>
              <p className="mt-3 text-xs text-slate-400">You can always change this later in settings</p>
            </div>
          )}

          <div className="flex gap-3 mt-6">
            {step > 0 && (
              <button onClick={() => { setError(''); setStep(step - 1); }} className="btn-secondary flex-1">
                Back
              </button>
            )}
            {step < 3 ? (
              <button onClick={handleNext} className="btn-accent flex-1">
                Continue →
              </button>
            ) : (
              <button onClick={handleFinish} className="btn-accent flex-1" disabled={loading}>
                {loading ? (
                  <span className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    Setting up...
                  </span>
                ) : "Let's go! 🚀"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

import React, { useState, useRef, useCallback, useEffect } from 'react';
import axios from 'axios';
import {
  UtensilsCrossed, Upload, X, Star, Loader2, AlertCircle, CheckCircle,
  ThumbsUp, Lightbulb, ArrowRight, Camera, BadgeAlert, Sparkles,
  History, Clock, BookOpen,
} from 'lucide-react';

const priceRangeColors = {
  budget: 'bg-green-900/40 text-green-400',
  moderate: 'bg-yellow-900/40 text-yellow-400',
  upscale: 'bg-purple-900/40 text-purple-400',
};

function StarRating({ rating }) {
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((s) => (
        <Star
          key={s}
          size={14}
          className={s <= Math.round(rating) ? 'text-amber-400 fill-amber-400' : 'text-slate-300 fill-slate-300'}
        />
      ))}
      <span className="text-sm font-semibold text-slate-700 ml-1">{rating?.toFixed(1)}</span>
    </div>
  );
}

function timeAgo(date) {
  const seconds = Math.floor((Date.now() - date) / 1000);
  if (seconds < 60) return 'Just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h ago`;
}

export default function RestaurantScout() {
  const [preview, setPreview] = useState(null);
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(false);
  const [hint, setHint] = useState('');
  const [history, setHistory] = useState(() => {
    try {
      const saved = localStorage.getItem('restaurant-history');
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });
  const fileRef = useRef();

  useEffect(() => {
    try { localStorage.setItem('restaurant-history', JSON.stringify(history)); } catch {}
  }, [history]);

  const handleFile = (f) => {
    if (!f) return;
    if (!f.type.startsWith('image/')) return setError('Please upload an image file (JPEG, PNG, GIF, WebP)');
    if (f.size > 10 * 1024 * 1024) return setError('Image must be under 10MB');
    setError('');
    setResult(null);
    setFile(f);
    const reader = new FileReader();
    reader.onload = (e) => setPreview(e.target.result);
    reader.readAsDataURL(f);
  };

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDragging(false);
    handleFile(e.dataTransfer.files[0]);
  }, []);

  const handleAnalyze = async () => {
    if (!file) return;
    setLoading(true);
    setError('');
    setResult(null);
    try {
      const form = new FormData();
      form.append('image', file);
      if (hint.trim()) form.append('hint', hint.trim());
      const res = await axios.post('/restaurant-scout', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setResult(res.data);
      setHistory(prev => [{
        id: Date.now(),
        result: res.data,
        preview,
        timestamp: Date.now(),
      }, ...prev].slice(0, 20));
    } catch (err) {
      setError(err.response?.data?.error || 'Analysis failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setPreview(null);
    setFile(null);
    setResult(null);
    setError('');
    setHint('');
  };

  const loadFromHistory = (item) => {
    setResult(item.result);
    setPreview(item.preview);
    setFile(null);
    setError('');
  };

  const rec = result?.recommendations;
  const googleData = result?.google_data;
  const hasReviews = result?.has_google_reviews && googleData?.reviews?.length > 0;
  const menuItems = result?.restaurant?.menu_items || [];
  const foodItems = menuItems.filter(i => i.category === 'food');
  const drinkItems = menuItems.filter(i => i.category === 'drink');
  const dessertItems = menuItems.filter(i => i.category === 'dessert');

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="flex gap-0 max-w-6xl mx-auto">

        {/* ── History Sidebar ── */}
        <aside className="hidden lg:flex flex-col w-64 flex-shrink-0 min-h-screen border-r border-slate-200 bg-white">
          <div className="px-4 py-5 border-b border-slate-100 flex items-center gap-2">
            <History size={15} className="text-orange-500" />
            <span className="font-semibold text-slate-800 text-sm">Analysis History</span>
          </div>

          <div className="flex-1 overflow-y-auto">
            {history.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
                <UtensilsCrossed size={30} strokeWidth={1.5} className="text-slate-300 mb-2" />
                <p className="text-slate-400 text-xs">Your scouted restaurants will appear here</p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {history.map((item) => (
                  <li key={item.id}>
                    <button
                      onClick={() => loadFromHistory(item)}
                      className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors ${
                        result === item.result ? 'bg-orange-50 border-l-2 border-orange-500' : ''
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        {item.preview && (
                          <img
                            src={item.preview}
                            alt=""
                            className="w-10 h-10 rounded-lg object-cover flex-shrink-0"
                          />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-slate-800 truncate">
                            {item.result?.restaurant?.restaurant_name || item.result?.recommendations?.restaurant_name || 'Restaurant'}
                          </p>
                          <p className="text-xs text-slate-400 truncate mt-0.5">
                            {item.result?.recommendations?.cuisine || ''}
                          </p>
                          <p className="text-xs text-slate-400 flex items-center gap-1 mt-1">
                            <Clock size={9} /> {timeAgo(item.timestamp)}
                          </p>
                        </div>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>

        {/* ── Main Content ── */}
        <div className="flex-1 px-4 py-8 min-w-0">

          <div className="mb-8 animate-fade-in">
            <h1 className="text-3xl font-bold text-slate-900 flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-rose-500 rounded-xl flex items-center justify-center">
                <UtensilsCrossed size={20} strokeWidth={2} className="text-white" />
              </div>
              Restaurant Scout
            </h1>
            <p className="text-slate-500 mt-1 ml-[52px]">
              Upload a photo of any restaurant or menu — AI reads Google reviews and picks the best dishes &amp; drinks for you
            </p>
          </div>

          {/* Mobile history strip */}
          {history.length > 0 && (
            <div className="lg:hidden mb-4">
              <p className="text-xs font-medium text-slate-500 mb-2 flex items-center gap-1">
                <History size={12} /> Recent scouts
              </p>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {history.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => loadFromHistory(item)}
                    className={`flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-medium transition-colors ${
                      result === item.result
                        ? 'border-orange-500 bg-orange-50 text-orange-700'
                        : 'border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    <UtensilsCrossed size={11} />
                    <span className="max-w-[120px] truncate">
                      {item.result?.restaurant?.restaurant_name || item.result?.recommendations?.restaurant_name || 'Restaurant'}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {!result && (
            <div className="card p-6 mb-6 animate-slide-up">
              <div
                className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all duration-200 ${
                  dragging
                    ? 'border-orange-500 bg-orange-950/20'
                    : 'border-slate-300 hover:border-orange-400 hover:bg-slate-50'
                }`}
                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileRef.current?.click()}
              >
                {preview ? (
                  <div className="relative">
                    <img
                      src={preview}
                      alt="Preview"
                      className="max-h-64 mx-auto rounded-xl object-contain shadow-sm"
                    />
                    <button
                      onClick={(e) => { e.stopPropagation(); reset(); }}
                      className="absolute top-2 right-2 bg-white rounded-full p-1.5 shadow-md text-slate-400 hover:text-red-500 transition-colors"
                    >
                      <X size={14} strokeWidth={2.5} />
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="w-16 h-16 bg-orange-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
                      <Upload size={28} strokeWidth={1.5} className="text-orange-400" />
                    </div>
                    <p className="text-lg font-semibold text-slate-700 mb-1">Drop a restaurant or menu photo</p>
                    <p className="text-slate-400 text-sm">or click to browse · JPEG, PNG, GIF, WebP · Max 10MB</p>
                    <p className="text-xs text-slate-400 mt-2">
                      Works with restaurant signs, menus, food photos, or interior shots
                    </p>
                  </>
                )}
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleFile(e.target.files[0])}
                />
              </div>

              {error && (
                <div className="mt-4 p-3 bg-red-950/30 border border-red-900/40 rounded-xl text-red-400 text-sm flex items-center gap-2">
                  <AlertCircle size={15} /> {error}
                </div>
              )}

              {preview && (
                <div className="mt-4">
                  <label className="block text-sm font-medium text-slate-600 mb-1">
                    Restaurant name or hint{' '}
                    <span className="text-slate-400 font-normal">(optional — helps if the name isn't visible)</span>
                  </label>
                  <input
                    type="text"
                    className="input-field text-sm"
                    placeholder="e.g. Dishoom London, Nobu NYC, local Thai place on main street..."
                    value={hint}
                    onChange={(e) => setHint(e.target.value)}
                  />
                </div>
              )}

              {preview && (
                <button
                  onClick={handleAnalyze}
                  className="w-full mt-3 py-3 px-4 rounded-xl font-semibold text-white bg-gradient-to-r from-orange-500 to-rose-500 hover:from-orange-600 hover:to-rose-600 transition-all flex items-center justify-center gap-2 disabled:opacity-60"
                  disabled={loading}
                >
                  {loading ? (
                    <><Loader2 size={16} className="animate-spin" /> Scouting the restaurant...</>
                  ) : (
                    <><Sparkles size={16} /> Find Best Dishes &amp; Drinks</>
                  )}
                </button>
              )}
            </div>
          )}

          {loading && (
            <div className="flex flex-col items-center justify-center py-16 animate-fade-in">
              <div className="w-12 h-12 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mb-4" />
              <p className="text-slate-600 font-medium">Reading the menu &amp; reviews...</p>
              <p className="text-slate-400 text-sm mt-1">Identifying restaurant, fetching Google reviews, finding the best picks</p>
            </div>
          )}

          {result && !loading && (
            <div className="space-y-6 animate-slide-up">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <h2 className="text-xl font-bold text-slate-900">Scout Results</h2>
                <button onClick={reset} className="btn-secondary text-sm flex items-center gap-2">
                  <Camera size={14} /> Scout Another
                </button>
              </div>

              {preview && (
                <img src={preview} alt="Analyzed" className="w-full max-h-48 object-cover rounded-2xl shadow-sm" />
              )}

              {/* Restaurant Header */}
              <div className="card p-6">
                <div className="flex items-start justify-between flex-wrap gap-3 mb-3">
                  <div>
                    <h3 className="text-2xl font-bold text-slate-900">
                      {result?.restaurant?.restaurant_name || rec.restaurant_name || 'Restaurant'}
                    </h3>
                    <p className="text-orange-600 font-medium mt-0.5">
                      {result?.restaurant?.cuisine_type || rec.cuisine}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    {googleData?.rating && <StarRating rating={googleData.rating} />}
                    {googleData?.total_reviews > 0 && (
                      <p className="text-xs text-slate-400">{googleData.total_reviews.toLocaleString()} Google reviews</p>
                    )}
                    {rec.price_range && (
                      <span className={`badge text-xs ${priceRangeColors[rec.price_range] || 'bg-slate-100 text-slate-600'}`}>
                        {rec.price_range}
                      </span>
                    )}
                  </div>
                </div>

                {rec.overall_vibe && (
                  <p className="text-slate-700 leading-relaxed mb-3">{rec.overall_vibe}</p>
                )}

                {rec.google_summary && (
                  <div className={`p-3 rounded-xl text-sm flex items-start gap-2 ${
                    hasReviews ? 'bg-blue-900/30 text-blue-300' : 'bg-slate-300 text-slate-700'
                  }`}>
                    {hasReviews ? <Star size={14} className="mt-0.5 flex-none text-blue-500" /> : <Sparkles size={14} className="mt-0.5 flex-none text-slate-500" />}
                    <span>
                      <span className="font-semibold">{hasReviews ? 'What reviewers say:' : 'AI insight:'}</span>{' '}
                      {rec.google_summary}
                    </span>
                  </div>
                )}

                {rec.best_for && (
                  <p className="text-xs text-slate-400 mt-3 flex items-center gap-1">
                    <CheckCircle size={11} className="text-green-500" />
                    Best for: <span className="font-medium text-slate-600">{rec.best_for}</span>
                  </p>
                )}
              </div>

              {/* Menu Items */}
              {menuItems.length > 0 && (
                <div className="card p-6">
                  <h4 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
                    <BookOpen size={18} className="text-orange-500" />
                    Menu Items
                    <span className="ml-auto text-xs font-normal text-slate-400">{menuItems.length} items found</span>
                  </h4>

                  {foodItems.length > 0 && (
                    <div className="mb-4">
                      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">🍽️ Food</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {foodItems.map((item, i) => (
                          <div key={i} className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-100">
                            <span className="text-sm font-medium text-slate-800 truncate">{item.name}</span>
                            {item.price && <span className="text-sm font-semibold text-orange-600 flex-shrink-0">{item.price}</span>}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {drinkItems.length > 0 && (
                    <div className="mb-4">
                      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">🍹 Drinks</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {drinkItems.map((item, i) => (
                          <div key={i} className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-100">
                            <span className="text-sm font-medium text-slate-800 truncate">{item.name}</span>
                            {item.price && <span className="text-sm font-semibold text-orange-600 flex-shrink-0">{item.price}</span>}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {dessertItems.length > 0 && (
                    <div>
                      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">🍰 Desserts</p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {dessertItems.map((item, i) => (
                          <div key={i} className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-100">
                            <span className="text-sm font-medium text-slate-800 truncate">{item.name}</span>
                            {item.price && <span className="text-sm font-semibold text-orange-600 flex-shrink-0">{item.price}</span>}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Google Reviews */}
              {hasReviews && (
                <div className="card p-6">
                  <h4 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
                    <Star size={18} className="text-amber-400 fill-amber-400" /> Recent Google Reviews
                  </h4>
                  <div className="space-y-4">
                    {googleData.reviews.map((review, i) => (
                      <div key={i} className="border-b border-slate-100 last:border-0 pb-4 last:pb-0">
                        <div className="flex items-center gap-2 mb-1">
                          <StarRating rating={review.rating} />
                          {review.relative_time && (
                            <span className="text-xs text-slate-400">{review.relative_time}</span>
                          )}
                        </div>
                        {review.text && (
                          <p className="text-slate-600 text-sm leading-relaxed line-clamp-3">{review.text}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Must Try Dishes */}
              {rec.must_try_dishes?.length > 0 && (
                <div className="card p-6">
                  <h4 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
                    <ThumbsUp size={18} className="text-orange-500" /> Must-Try Dishes
                  </h4>
                  <div className="space-y-3">
                    {rec.must_try_dishes.map((dish, i) => (
                      <div key={i} className="flex items-start justify-between gap-4 py-3 border-b border-slate-100 last:border-0">
                        <div className="flex-1">
                          <p className="font-semibold text-slate-900">{dish.name}</p>
                          <p className="text-slate-500 text-sm mt-0.5">{dish.reason}</p>
                        </div>
                        {dish.price && (
                          <p className="font-semibold text-slate-700 flex-none">{dish.price}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Must Try Drinks */}
              {rec.must_try_drinks?.length > 0 && (
                <div className="card p-6">
                  <h4 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
                    <Sparkles size={18} className="text-rose-500" /> Must-Try Drinks
                  </h4>
                  <div className="space-y-3">
                    {rec.must_try_drinks.map((drink, i) => (
                      <div key={i} className="flex items-start justify-between gap-4 py-3 border-b border-slate-100 last:border-0">
                        <div className="flex-1">
                          <p className="font-semibold text-slate-900">{drink.name}</p>
                          <p className="text-slate-500 text-sm mt-0.5">{drink.reason}</p>
                        </div>
                        {drink.price && (
                          <p className="font-semibold text-slate-700 flex-none">{drink.price}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Insider Tips */}
              {rec.insider_tips?.length > 0 && (
                <div className="card p-6">
                  <h4 className="font-bold text-slate-900 mb-3 flex items-center gap-2">
                    <Lightbulb size={18} className="text-amber-500" /> Insider Tips
                  </h4>
                  <ul className="space-y-2">
                    {rec.insider_tips.map((tip, i) => (
                      <li key={i} className="flex items-start gap-2 text-slate-700 text-sm">
                        <ArrowRight size={14} className="text-orange-500 mt-0.5 flex-none" />
                        {tip}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Things to Avoid */}
              {rec.avoid?.length > 0 && (
                <div className="card p-4 bg-red-950/30 border-0">
                  <h4 className="font-semibold text-red-400 mb-2 flex items-center gap-2 text-sm">
                    <BadgeAlert size={15} /> Skip These
                  </h4>
                  <ul className="space-y-1">
                    {rec.avoid.map((item, i) => (
                      <li key={i} className="text-red-400 text-sm flex items-start gap-2">
                        <X size={13} className="mt-0.5 flex-none" /> {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

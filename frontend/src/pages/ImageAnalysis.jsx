import React, { useState, useRef, useCallback, useEffect } from 'react';
import axios from 'axios';
import {
  Camera, Upload, X, Search, MapPin, Lightbulb, Landmark,
  UtensilsCrossed, ThumbsUp, ArrowRight, Loader2, CheckCircle,
  AlertCircle, History, Clock,
} from 'lucide-react';

function timeAgo(date) {
  const seconds = Math.floor((Date.now() - date) / 1000);
  if (seconds < 60) return 'Just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h ago`;
}

export default function ImageAnalysis() {
  const [preview, setPreview] = useState(null);
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(false);
  const [hint, setHint] = useState('');
  const [history, setHistory] = useState(() => {
    try {
      const saved = localStorage.getItem('scan-history');
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });
  const fileRef = useRef();

  useEffect(() => {
    try { localStorage.setItem('scan-history', JSON.stringify(history)); } catch {}
  }, [history]);

  const handleFile = (f) => {
    if (!f) return;
    if (!f.type.startsWith('image/')) return setError('Please upload an image file (JPEG, PNG, GIF, WebP)');
    if (f.size > 10 * 1024 * 1024) return setError('Image must be under 10MB');
    setError(''); setResult(null); setFile(f);
    const reader = new FileReader();
    reader.onload = (e) => setPreview(e.target.result);
    reader.readAsDataURL(f);
  };

  const handleDrop = useCallback((e) => {
    e.preventDefault(); setDragging(false); handleFile(e.dataTransfer.files[0]);
  }, []);

  const handleAnalyze = async () => {
    if (!file) return;
    setLoading(true); setError(''); setResult(null);
    try {
      const form = new FormData();
      form.append('image', file);
      if (hint.trim()) form.append('hint', hint.trim());
      const res = await axios.post('/image-analysis', form, { headers: { 'Content-Type': 'multipart/form-data' } });
      setResult(res.data);
      setHistory(prev => [{
        id: Date.now(),
        analysis: res.data.analysis,
        preview,
        timestamp: Date.now(),
      }, ...prev].slice(0, 20));
    } catch (err) {
      setError(err.response?.data?.error || 'Analysis failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const reset = () => { setPreview(null); setFile(null); setResult(null); setError(''); setHint(''); };

  const loadFromHistory = (item) => {
    setResult({ analysis: item.analysis });
    setPreview(item.preview);
    setFile(null);
    setError('');
  };

  const analysis = result?.analysis;
  const dailyBudget = result?.daily_budget || 50;
  const currency = result?.currency || 'GBP';
  const currencySymbol = currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : '$';

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="flex gap-0 max-w-6xl mx-auto">

        {/* ── History Sidebar ── */}
        <aside className="hidden lg:flex flex-col w-64 flex-shrink-0 min-h-screen border-r border-slate-200 bg-white">
          <div className="px-4 py-5 border-b border-slate-100 flex items-center gap-2">
            <History size={15} className="text-primary-500" />
            <span className="font-semibold text-slate-800 text-sm">Analysis History</span>
          </div>

          <div className="flex-1 overflow-y-auto">
            {history.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
                <Camera size={30} strokeWidth={1.5} className="text-slate-300 mb-2" />
                <p className="text-slate-400 text-xs">Your scanned images will appear here</p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {history.map((item) => (
                  <li key={item.id}>
                    <button
                      onClick={() => loadFromHistory(item)}
                      className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors ${
                        result?.analysis === item.analysis ? 'bg-primary-50 border-l-2 border-primary-500' : ''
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
                            {item.analysis?.identified_as || 'Unknown'}
                          </p>
                          {item.analysis?.location && (
                            <p className="text-xs text-slate-400 truncate flex items-center gap-1 mt-0.5">
                              <MapPin size={9} /> {item.analysis.location}
                            </p>
                          )}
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
              <div className="w-10 h-10 bg-gradient-to-br from-primary-500 to-accent-500 rounded-xl flex items-center justify-center">
                <Camera size={20} strokeWidth={2} className="text-white" />
              </div>
              Scan & Discover
            </h1>
            <p className="text-slate-500 mt-1 ml-[52px]">Upload a photo of any landmark, menu, or sign to get instant travel insights</p>
          </div>

          {/* Mobile history strip */}
          {history.length > 0 && (
            <div className="lg:hidden mb-4">
              <p className="text-xs font-medium text-slate-500 mb-2 flex items-center gap-1">
                <History size={12} /> Recent scans
              </p>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {history.map((item) => (
                  <button
                    key={item.id}
                    onClick={() => loadFromHistory(item)}
                    className={`flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-medium transition-colors ${
                      result?.analysis === item.analysis
                        ? 'border-primary-500 bg-primary-50 text-primary-700'
                        : 'border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    <Camera size={11} />
                    <span className="max-w-[120px] truncate">{item.analysis?.identified_as || 'Scan'}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {!result && (
            <div className="card p-6 mb-6 animate-slide-up">
              <div
                className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all duration-200 ${
                  dragging ? 'border-primary-500 bg-primary-900/30' : 'border-slate-300 hover:border-primary-400 hover:bg-slate-50'
                }`}
                onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileRef.current?.click()}
              >
                {preview ? (
                  <div className="relative">
                    <img src={preview} alt="Preview" className="max-h-64 mx-auto rounded-xl object-contain shadow-sm" />
                    <button
                      onClick={(e) => { e.stopPropagation(); reset(); }}
                      className="absolute top-2 right-2 bg-white rounded-full p-1.5 shadow-md text-slate-400 hover:text-red-500 transition-colors"
                    >
                      <X size={14} strokeWidth={2.5} />
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
                      <Upload size={28} strokeWidth={1.5} className="text-slate-400" />
                    </div>
                    <p className="text-lg font-semibold text-slate-700 mb-1">Drop your photo here</p>
                    <p className="text-slate-400 text-sm">or click to browse · JPEG, PNG, GIF, WebP · Max 10MB</p>
                    <p className="text-xs text-slate-400 mt-2">Works with landmarks, restaurant menus, street signs, food photos</p>
                  </>
                )}
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => handleFile(e.target.files[0])} />
              </div>

              {error && (
                <div className="mt-4 p-3 bg-red-950/30 border border-red-900/40 rounded-xl text-red-400 text-sm flex items-center gap-2">
                  <AlertCircle size={15} /> {error}
                </div>
              )}

              {preview && (
                <div className="mt-4">
                  <label className="block text-sm font-medium text-slate-600 mb-1">
                    What is in this photo? <span className="text-slate-400 font-normal">(optional — helps if AI can't identify it)</span>
                  </label>
                  <input type="text" className="input-field text-sm"
                    placeholder="e.g. Eiffel Tower Paris, street food market Bangkok, sushi menu..."
                    value={hint} onChange={(e) => setHint(e.target.value)} />
                </div>
              )}

              {preview && (
                <button onClick={handleAnalyze} className="btn-accent w-full mt-3 flex items-center justify-center gap-2" disabled={loading}>
                  {loading ? (
                    <><Loader2 size={16} className="animate-spin" /> SmartGuide AI is analyzing...</>
                  ) : (
                    <><Search size={16} /> Analyze Image</>
                  )}
                </button>
              )}
            </div>
          )}

          {loading && (
            <div className="flex flex-col items-center justify-center py-16 animate-fade-in">
              <div className="w-12 h-12 border-4 border-primary-500 border-t-transparent rounded-full animate-spin mb-4" />
              <p className="text-slate-600 font-medium">Analyzing your image...</p>
              <p className="text-slate-400 text-sm mt-1">Identifying location, history, and nearby recommendations</p>
            </div>
          )}

          {analysis && !loading && (
            <div className="space-y-6 animate-slide-up">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <h2 className="text-xl font-bold text-slate-900">Analysis Results</h2>
                <button onClick={reset} className="btn-secondary text-sm flex items-center gap-2">
                  <Camera size={14} /> Scan Another
                </button>
              </div>

              {preview && <img src={preview} alt="Analyzed" className="w-full max-h-48 object-cover rounded-2xl shadow-sm" />}

              <div className="card p-6">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="text-2xl font-bold text-slate-900">{analysis.identified_as}</h3>
                    {analysis.location && (
                      <p className="text-primary-600 font-medium mt-0.5 flex items-center gap-1">
                        <MapPin size={14} /> {analysis.location}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <span className={`badge text-xs flex items-center gap-1 ${
                      analysis.confidence === 'high' ? 'bg-green-900/40 text-green-400' :
                      analysis.confidence === 'medium' ? 'bg-yellow-900/40 text-yellow-400' :
                      'bg-slate-100 text-slate-600'
                    }`}>
                      <CheckCircle size={11} /> {analysis.confidence} confidence
                    </span>
                    {analysis.budget_assessment && (
                      <span className={`badge text-xs flex items-center gap-1 ${
                        analysis.budget_assessment.fits_budget ? 'bg-green-900/40 text-green-400' : 'bg-red-900/40 text-red-400'
                      }`}>
                        {analysis.budget_assessment.fits_budget ? <CheckCircle size={11} /> : <AlertCircle size={11} />}
                        {analysis.budget_assessment.fits_budget ? 'Fits budget' : 'Over budget'}
                      </span>
                    )}
                  </div>
                </div>

                {analysis.budget_assessment && (
                  <div className={`p-3 rounded-xl mb-4 text-sm flex items-start gap-2 ${
                    analysis.budget_assessment.fits_budget ? 'bg-green-900/30 text-green-300' : 'bg-amber-900/30 text-amber-300'
                  }`}>
                    <AlertCircle size={14} className="mt-0.5 flex-none" />
                    <span>
                      <span className="font-semibold">Budget note:</span> {analysis.budget_assessment.note}
                      {analysis.budget_assessment.estimated_cost > 0 && (
                        <span className="ml-1 font-medium">(~{currencySymbol}{analysis.budget_assessment.estimated_cost})</span>
                      )}
                    </span>
                  </div>
                )}

                <p className="text-slate-700 leading-relaxed mb-3">{analysis.historical_context}</p>
                {analysis.cultural_significance && (
                  <p className="text-slate-600 text-sm leading-relaxed">{analysis.cultural_significance}</p>
                )}
              </div>

              {analysis.fun_fact && (
                <div className="card p-4 bg-gradient-to-r from-primary-900/40 to-accent-900/40 border-0">
                  <p className="text-sm font-medium text-primary-300 flex items-center gap-1.5 mb-1">
                    <Lightbulb size={14} /> Fun Fact
                  </p>
                  <p className="text-slate-700">{analysis.fun_fact}</p>
                </div>
              )}

              {analysis.nearby_attractions?.length > 0 && (
                <div className="card p-6">
                  <h4 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
                    <Landmark size={18} className="text-primary-500" /> Nearby Attractions
                  </h4>
                  <div className="space-y-3">
                    {analysis.nearby_attractions.map((a, i) => (
                      <div key={i} className="flex items-start justify-between gap-4 py-2 border-b border-slate-100 last:border-0">
                        <div className="flex-1">
                          <p className="font-medium text-slate-900">{a.name}</p>
                          <p className="text-slate-500 text-sm">{a.description}</p>
                        </div>
                        <div className="text-right flex-none">
                          <p className="font-semibold text-slate-700">{currencySymbol}{a.estimated_cost}</p>
                          {a.budget_friendly && (
                            <span className="text-xs text-green-400 bg-green-900/30 px-1.5 py-0.5 rounded-full flex items-center gap-0.5 justify-end">
                              <CheckCircle size={10} /> budget friendly
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {analysis.nearby_restaurants?.length > 0 && (
                <div className="card p-6">
                  <h4 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
                    <UtensilsCrossed size={18} className="text-primary-500" /> Nearby Restaurants
                  </h4>
                  <div className="space-y-3">
                    {analysis.nearby_restaurants.map((r, i) => (
                      <div key={i} className="flex items-start justify-between gap-4 py-2 border-b border-slate-100 last:border-0">
                        <div className="flex-1">
                          <p className="font-medium text-slate-900">{r.name}</p>
                          <p className="text-xs text-slate-400">{r.cuisine}</p>
                          <p className="text-slate-500 text-sm mt-0.5">{r.why_recommended}</p>
                        </div>
                        <div className="text-right flex-none">
                          <p className="font-semibold text-slate-700">{currencySymbol}{r.estimated_cost_per_meal}</p>
                          <p className="text-xs text-slate-400">per meal</p>
                          {r.budget_friendly && (
                            <span className="text-xs text-green-400 flex items-center gap-0.5 justify-end mt-0.5">
                              <ThumbsUp size={10} /> budget
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {analysis.travel_tips?.length > 0 && (
                <div className="card p-6">
                  <h4 className="font-bold text-slate-900 mb-3 flex items-center gap-2">
                    <Lightbulb size={18} className="text-accent-500" /> Travel Tips
                  </h4>
                  <ul className="space-y-2">
                    {analysis.travel_tips.map((tip, i) => (
                      <li key={i} className="flex items-start gap-2 text-slate-700 text-sm">
                        <ArrowRight size={14} className="text-primary-500 mt-0.5 flex-none" />
                        {tip}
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

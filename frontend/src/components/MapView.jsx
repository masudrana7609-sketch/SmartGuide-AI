import React from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix default marker icons broken by Vite bundling
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const budgetColors = {
  budget: '#16a34a',
  moderate: '#d97706',
  splurge: '#dc2626',
};

function emojiIcon(emoji, budgetRating) {
  const color = budgetColors[budgetRating] || '#6366f1';
  return L.divIcon({
    className: '',
    html: `
      <div style="
        display:flex;align-items:center;justify-content:center;
        width:42px;height:42px;border-radius:50% 50% 50% 0;
        background:${color};border:3px solid white;
        box-shadow:0 2px 8px rgba(0,0,0,0.25);
        transform:rotate(-45deg);cursor:pointer;
      ">
        <span style="transform:rotate(45deg);font-size:18px;line-height:1;">${emoji || '📍'}</span>
      </div>`,
    iconSize: [42, 42],
    iconAnchor: [21, 42],
    popupAnchor: [0, -46],
  });
}

export default function MapView({ destinations, currency }) {
  const valid = destinations.filter((d) => d.lat && d.lng);
  if (valid.length === 0) return null;

  const currencySymbol = currency === 'GBP' ? '£' : currency === 'EUR' ? '€' : '$';

  // Centre map on the average coordinates of all destinations
  const avgLat = valid.reduce((s, d) => s + d.lat, 0) / valid.length;
  const avgLng = valid.reduce((s, d) => s + d.lng, 0) / valid.length;

  return (
    <div className="card overflow-hidden animate-slide-up">
      <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
        <div>
          <h3 className="font-bold text-slate-900 text-lg">🗺️ Destinations Map</h3>
          <p className="text-slate-400 text-sm mt-0.5">Click a pin to explore</p>
        </div>
        <div className="flex gap-3 text-xs text-slate-500">
          {Object.entries({ budget: 'Budget', moderate: 'Moderate', splurge: 'Splurge' }).map(([k, label]) => (
            <span key={k} className="flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ background: budgetColors[k] }} />
              {label}
            </span>
          ))}
        </div>
      </div>

      <MapContainer
        center={[avgLat, avgLng]}
        zoom={2}
        style={{ height: '420px', width: '100%' }}
        scrollWheelZoom={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {valid.map((dest, i) => (
          <Marker
            key={i}
            position={[dest.lat, dest.lng]}
            icon={emojiIcon(dest.emoji, dest.budget_rating)}
          >
            <Popup maxWidth={240} className="smartguide-popup">
              <div style={{ fontFamily: 'inherit', minWidth: '200px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                  <span style={{ fontSize: '24px' }}>{dest.emoji || '🌍'}</span>
                  <div>
                    <p style={{ fontWeight: 700, fontSize: '15px', margin: 0, color: '#e8e4f8' }}>{dest.name}</p>
                    <p style={{ fontSize: '12px', margin: 0, color: '#9b8fe0' }}>{dest.country}</p>
                  </div>
                </div>
                <p style={{ fontSize: '13px', color: '#b8b0e8', margin: '0 0 8px', lineHeight: 1.4 }}>
                  {dest.description?.slice(0, 100)}...
                </p>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span style={{
                    fontSize: '16px', fontWeight: 700,
                    color: budgetColors[dest.budget_rating] || '#6366f1'
                  }}>
                    {currencySymbol}{dest.estimated_daily_cost}/day
                  </span>
                  <span style={{
                    fontSize: '11px', padding: '2px 8px', borderRadius: '999px',
                    background: dest.budget_rating === 'budget' ? '#14532d' : dest.budget_rating === 'moderate' ? '#713f12' : '#7f1d1d',
                    color: budgetColors[dest.budget_rating] || '#6366f1',
                    fontWeight: 600, textTransform: 'capitalize'
                  }}>
                    {dest.budget_rating}
                  </span>
                </div>
                {dest.highlights?.length > 0 && (
                  <div style={{ marginTop: '8px', display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                    {dest.highlights.slice(0, 3).map((h, j) => (
                      <span key={j} style={{
                        fontSize: '11px', padding: '2px 6px', borderRadius: '999px',
                        background: '#2a2748', color: '#b8b0e8'
                      }}>{h}</span>
                    ))}
                  </div>
                )}
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}

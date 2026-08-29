import React from 'react';
import { QRCodeSVG } from 'qrcode.react';

export default function BadgePrint({ visitor, forceVisible = false }) {
  if (!visitor) return null;

  const formatTime = (timeStr) => {
    if (!timeStr || timeStr === 'N/A' || timeStr === 'None') return 'N/A';
    if (timeStr.includes('IST') || timeStr.includes('AM') || timeStr.includes('PM')) return timeStr;
    try {
      const d = new Date(timeStr);
      if (isNaN(d.getTime())) return timeStr;
      return new Intl.DateTimeFormat('en-IN', {
        timeZone: 'Asia/Kolkata',
        day: '2-digit', month: 'short', year: 'numeric',
        hour: '2-digit', minute: '2-digit', hour12: true
      }).format(d) + ' IST';
    } catch {
      return timeStr;
    }
  };

  const displayTime = formatTime(visitor.checkin_time || visitor.scheduled_time);
  const tokenShort = (visitor.qr_token || '00000000').substring(0, 8).toUpperCase();

  return (
    <div className={`${forceVisible ? 'block' : 'hidden'} print:block print:fixed print:inset-0 print:bg-white print:z-[9999] print:flex print:items-center print:justify-center`}>
      {/* Badge: Landscape boarding-pass style, ~A4 flight ticket proportions */}
      <div className="w-[680px] mx-auto bg-white border border-slate-200 rounded-2xl overflow-hidden font-sans flex print:shadow-none print:border-slate-300">

        {/* LEFT: QR/Photo Panel */}
        <div className="w-[220px] shrink-0 bg-slate-950 flex flex-col items-center justify-center p-8 gap-4">
          <p className="text-[8px] font-bold text-white/40 uppercase tracking-[0.35em]">Visitor Pass</p>
          <div className="p-3 bg-white rounded-xl">
            {visitor.display_type === 'qr' || !visitor.photo ? (
              <QRCodeSVG value={visitor.qr_token || ''} size={152} level="H" includeMargin={false} />
            ) : (
              <img src={visitor.photo} alt="Visitor" className="w-[152px] h-[152px] object-cover rounded-lg" />
            )}
          </div>
          <p className="font-mono font-bold text-xs text-white/70 tracking-widest">{tokenShort}</p>
        </div>

        {/* Perforated Divider */}
        <div className="flex flex-col justify-between py-4 px-0.5">
          {Array.from({ length: 14 }).map((_, i) => (
            <div key={i} className="w-1 h-1 rounded-full bg-slate-200" />
          ))}
        </div>

        {/* RIGHT: Info Panel */}
        <div className="flex-1 flex flex-col">
          {/* Header */}
          <div className="px-8 pt-8 pb-4 border-b border-slate-100">
            <p className="text-[9px] font-bold text-indigo-400 uppercase tracking-[0.3em] mb-1">OVMS Portal — Office Visitor Management</p>
            <h2 className="text-3xl font-black text-slate-900 uppercase tracking-tight leading-none">
              {visitor.name}
            </h2>
          </div>

          {/* Details Grid */}
          <div className="px-8 py-5 grid grid-cols-2 gap-x-6 gap-y-4 flex-1">
            <div>
              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">Host</p>
              <p className="text-sm font-bold text-slate-800">{visitor.host || 'General'}</p>
            </div>
            <div>
              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">Purpose</p>
              <p className="text-sm font-bold text-slate-800">{visitor.purpose || 'Meeting'}</p>
            </div>
            <div>
              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">Phone</p>
              <p className="text-sm font-bold text-slate-800">
                {visitor.phone ? (visitor.phone.startsWith('+91') ? visitor.phone : `+91 ${visitor.phone}`) : '—'}
              </p>
            </div>
            <div>
              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">Email</p>
              <p className="text-sm font-bold text-slate-800 truncate">{visitor.email || '—'}</p>
            </div>
            <div className="col-span-2">
              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-wider mb-0.5">Check-in Time</p>
              <p className="text-sm font-bold text-slate-800">{displayTime}</p>
            </div>
          </div>

          {/* Bottom indigo bar */}
          <div className="h-2 bg-indigo-600 mt-auto" />
        </div>
      </div>
    </div>
  );
}

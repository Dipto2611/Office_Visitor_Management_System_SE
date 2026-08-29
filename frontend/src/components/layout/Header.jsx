import { useState, useEffect } from 'react';
import { Clock } from 'lucide-react';

export default function Header() {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const formatIST = (date) => {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true
    }).format(date);
  };

  const formatDate = (date) => {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    }).format(date);
  };

  return (
    <header className="sticky top-0 h-16 w-full bg-white border-b border-slate-100 flex items-center justify-between px-8 z-40">
      <div></div>

      {/* IST Clock */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2 text-slate-500 text-xs font-medium">
          <span>{formatDate(time)}</span>
        </div>
        <div className="w-px h-4 bg-slate-200"></div>
        <div className="flex items-center gap-2 text-indigo-600 text-sm font-bold tabular-nums">
          <Clock size={14} />
          <span>{formatIST(time)}</span>
        </div>
      </div>
    </header>
  );
}
  
import { useState, useEffect, useCallback } from 'react';
import { getDashboardData, getAnalyticsData } from '../services/api';
import VisitorTable from '../components/VisitorTable';
import { 
  Users, 
  UserCheck, 
  UserMinus, 
  Clock, 
  RefreshCcw, 
  AlertCircle,
  Loader2,
  Search
} from 'lucide-react';

export default function Dashboard() {
  const [visitors, setVisitors] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Search & Filter State
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (searchTerm) params.search = searchTerm;
      if (filterStatus !== 'all') params.status = filterStatus;

      const [dashRes, statsRes] = await Promise.all([
        getDashboardData(params),
        getAnalyticsData()
      ]);
      setVisitors(dashRes.data?.visitors || []);
      setAnalytics(statsRes.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }, [searchTerm, filterStatus]);

  useEffect(() => {
    const delayDebounceFn = setTimeout(() => {
      fetchData();
    }, 300);
    return () => clearTimeout(delayDebounceFn);
  }, [fetchData]);

  const stats = analytics ? [
    { label: 'Total', value: analytics.total_visitors, icon: Users, bg: 'bg-indigo-50', text: 'text-indigo-600' },
    { label: 'Checked In', value: analytics.checked_in_count, icon: UserCheck, bg: 'bg-emerald-50', text: 'text-emerald-600' },
    { label: 'Checked Out', value: analytics.checked_out_count, icon: UserMinus, bg: 'bg-slate-100', text: 'text-slate-600' },
    { label: 'Pending', value: analytics.pending_count, icon: Clock, bg: 'bg-amber-50', text: 'text-amber-600' }
  ] : [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-sm text-slate-400 mt-0.5">Visitor activity overview</p>
        </div>
        <button 
          onClick={fetchData} 
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-50 transition-all active:scale-[0.98] disabled:opacity-50"
        >
          <RefreshCcw size={14} className={loading ? 'animate-spin' : ''} />
          Refresh
        </button>
      </div>

      {/* Loading */}
      {loading && visitors.length === 0 ? (
        <div className="h-48 flex items-center justify-center bg-white rounded-2xl border border-slate-100">
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="w-6 h-6 text-indigo-600 animate-spin" />
            <p className="text-xs text-slate-400 font-medium">Loading data...</p>
          </div>
        </div>
      ) : error ? (
        <div className="p-10 bg-white rounded-2xl border border-slate-100 flex flex-col items-center text-center">
          <AlertCircle size={24} className="text-red-400 mb-4" />
          <p className="text-sm font-semibold text-slate-900 mb-1">Connection Error</p>
          <p className="text-xs text-slate-400 mb-6 max-w-xs">{error}</p>
          <button 
            onClick={fetchData}
            className="px-6 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-semibold hover:bg-indigo-700 transition-all"
          >
            Retry
          </button>
        </div>
      ) : (
        <>
          {/* Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
            {stats.map((stat) => (
              <div key={stat.label} className="p-6 bg-white/90 backdrop-blur-xl rounded-[24px] border border-white/40 shadow-[0_15px_40px_-15px_rgba(0,0,0,0.05)] hover:shadow-[0_15px_40px_-15px_rgba(79,70,229,0.15)] transition-shadow duration-500">
                <div className="flex items-center justify-between mb-4">
                  <div className={`w-10 h-10 ${stat.bg} ${stat.text} rounded-2xl flex items-center justify-center shadow-inner`}>
                    <stat.icon size={20} />
                  </div>
                </div>
                <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">{stat.label}</p>
                <p className="text-3xl font-black text-slate-800 mt-1">{stat.value}</p>
              </div>
            ))}
          </div>

          {/* Visitor Table */}
          <div className="bg-white/90 backdrop-blur-xl rounded-[32px] border border-white/40 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.05)] hover:shadow-[0_20px_60px_-15px_rgba(79,70,229,0.1)] transition-shadow duration-500 overflow-hidden">
            <div className="px-8 py-6 border-b border-slate-50 flex flex-col md:flex-row md:items-center justify-between bg-white/50 gap-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">Recent Visitors</h3>
                <p className="text-[11px] text-slate-400 mt-1">Current session records</p>
              </div>
              
              <div className="flex items-center gap-3">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search name, phone, or host..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-indigo-300 focus:ring-4 focus:ring-indigo-50 transition-all w-full md:w-64"
                  />
                </div>
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-indigo-300 focus:ring-4 focus:ring-indigo-50 transition-all text-slate-600 bg-white"
                >
                  <option value="all">All Statuses</option>
                  <option value="pending">Pending</option>
                  <option value="checked-in">Checked In</option>
                  <option value="checked-out">Checked Out</option>
                </select>
                <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-100 text-emerald-600 text-[10px] font-bold uppercase tracking-wider shrink-0">
                  <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)] animate-pulse"></div>
                  Live
                </div>
              </div>
            </div>
            
            <VisitorTable visitors={visitors} onRefresh={fetchData} />
          </div>
        </>
      )}
    </div>
  );
}

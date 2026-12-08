import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/authContextValue';
import { Users, Mail, Lock, Loader2, ChevronRight, Zap } from 'lucide-react';

const DEMO_ADMIN_EMAIL = import.meta.env.VITE_DEMO_ADMIN_EMAIL || '';
const DEMO_ADMIN_PASSWORD = import.meta.env.VITE_DEMO_ADMIN_PASSWORD || '';
const DEMO_RECEPTIONIST_EMAIL = import.meta.env.VITE_DEMO_RECEPTIONIST_EMAIL || '';
const DEMO_RECEPTIONIST_PASSWORD = import.meta.env.VITE_DEMO_RECEPTIONIST_PASSWORD || '';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!email || !password) {
      setError('Please fill in all fields.');
      return;
    }

    setLoading(true);
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-screen flex items-center justify-center relative overflow-hidden bg-slate-100 font-sans p-6">
      {/* Eye-soothing interactive background elements */}
      <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] bg-indigo-300/30 rounded-full blur-[140px] animate-pulse pointer-events-none"></div>
      <div className="absolute bottom-[-20%] right-[-10%] w-[60%] h-[60%] bg-blue-300/30 rounded-full blur-[140px] animate-pulse delay-700 pointer-events-none duration-1000"></div>

      <div className="w-full max-w-md relative z-10">
        {/* Header */}
        <div className="text-center mb-10">
          <div className="w-20 h-20 bg-indigo-600 rounded-[24px] flex items-center justify-center mx-auto mb-6 shadow-2xl shadow-indigo-200 hover:scale-105 transition-transform duration-500 cursor-default">
            <Users size={36} className="text-white" />
          </div>
          <h1 className="text-4xl font-black text-slate-800 tracking-tight">OVMS</h1> 
          <div style={{ height: '8px' }}/> 
          <h3 className="text-sm font-black text-slate-500 tracking-tight">OFFICE VISITOR MANAGEMENT SYSTEM</h3>
        </div>

        {/* Login Card */}
        <div className="bg-white/90 backdrop-blur-xl rounded-[40px] border border-white/40 p-8 sm:p-10 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.05)] hover:shadow-[0_20px_60px_-15px_rgba(79,70,229,0.1)] transition-shadow duration-500">
          
          {/* Quick Login Section */}
          <div className="mb-8 p-5 rounded-[24px] bg-slate-50 border border-slate-100">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3 flex items-center justify-center gap-1.5">
               <Zap size={12} className="text-indigo-400" /> Quick Access
            </p>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                disabled={!DEMO_ADMIN_EMAIL || !DEMO_ADMIN_PASSWORD}
                onClick={() => { setEmail(DEMO_ADMIN_EMAIL); setPassword(DEMO_ADMIN_PASSWORD); }}
                className="py-2.5 px-3 rounded-xl bg-white border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50 text-xs font-bold text-slate-600 hover:text-indigo-600 transition-all active:scale-[0.98]"
              >
                Admin Panel
              </button>
              <button
                type="button"
                disabled={!DEMO_RECEPTIONIST_EMAIL || !DEMO_RECEPTIONIST_PASSWORD}
                onClick={() => { setEmail(DEMO_RECEPTIONIST_EMAIL); setPassword(DEMO_RECEPTIONIST_PASSWORD); }}
                className="py-2.5 px-3 rounded-xl bg-white border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50 text-xs font-bold text-slate-600 hover:text-indigo-600 transition-all active:scale-[0.98]"
              >
                Front Desk
              </button>
            </div>
          </div>

          <form className="space-y-6" onSubmit={handleSubmit}>
            {error && (
              <div className="p-4 rounded-2xl bg-red-50 border border-red-100 text-red-600 text-sm font-semibold flex items-center gap-3">
                <div className="w-2 h-2 rounded-full bg-red-500 shrink-0"></div>
                {error}
              </div>
            )}

            {/* Email Field */}
            <div className="space-y-2">
              <label htmlFor="email" className="block text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">
                Official Email
              </label>
              <div className="relative group">
                <Mail className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300 group-focus-within:text-indigo-500 transition-colors" />
                <input
                  id="email"
                  type="email"
                  required
                  className="w-full pl-14 pr-5 py-4 bg-slate-50 border border-transparent rounded-[20px] text-slate-800 text-sm font-medium placeholder-slate-400 focus:outline-none focus:bg-white focus:border-indigo-200 focus:ring-4 focus:ring-indigo-100 transition-all"
                  placeholder="staff@college.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            {/* Password Field */}
            <div className="space-y-2">
              <label htmlFor="password" className="block text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2">
                Password
              </label>
              <div className="relative group">
                <Lock className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300 group-focus-within:text-indigo-500 transition-colors" />
                <input
                  id="password"
                  type="password"
                  required
                  className="w-full pl-14 pr-5 py-4 bg-slate-50 border border-transparent rounded-[20px] text-slate-800 text-sm font-medium placeholder-slate-400 focus:outline-none focus:bg-white focus:border-indigo-200 focus:ring-4 focus:ring-indigo-100 transition-all"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            </div>

            {/* Submit */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="group w-full py-4.5 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-sm uppercase tracking-widest rounded-[20px] shadow-[0_10px_30px_-10px_rgba(79,70,229,0.5)] transition-all active:scale-[0.98] disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-3"
              >
                {loading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    <span>Log In to Portal</span>
                    <ChevronRight size={18} className="group-hover:translate-x-1 transition-transform" />
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Footer Hint */}
        <p className="text-center text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-8">
          Secure Encrypted Connection
        </p>
      </div>
    </div>
  );
}

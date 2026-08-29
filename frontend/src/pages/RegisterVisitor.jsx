import { useState, useRef } from 'react';
import { registerVisitor } from '../services/api';
import BadgePrint from '../components/BadgePrint';
import { 
  User, Phone, Mail, Calendar, UserCheck, FileText, 
  QrCode, Camera, CheckCircle2, ChevronRight, Printer, 
  Plus, Loader2, Bell
} from 'lucide-react';

const initialForm = { 
  name: '', phone: '', host: '', purpose: '',
  email: '', scheduled_time: '', expected_checkout: '', display_type: 'qr', photo: '' 
};

export default function RegisterVisitor() {
  const [form, setForm] = useState(initialForm);
  const [qrData, setQrData] = useState(null);
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'phone') {
      const digits = value.replace(/\D/g, '');
      if (digits.length <= 10) {
        setForm((prev) => ({ ...prev, [name]: digits }));
      }
    } else {
      setForm((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handlePhotoUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setForm((prev) => ({ ...prev, photo: reader.result }));
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.name || !form.phone || !form.host || !form.purpose || !form.scheduled_time) { 
      setError('Please fill all mandatory fields (Name, Phone, Time, Host, Purpose).'); 
      return; 
    }
    if (form.display_type === 'photo' && !form.photo) { setError('Please upload a photo.'); return; }

    setLoading(true);
    try {
      const payload = { ...form };
      payload.phone = `+91 ${payload.phone}`;
      if (payload.scheduled_time) payload.scheduled_time = new Date(payload.scheduled_time).toISOString();
      if (payload.expected_checkout) payload.expected_checkout = new Date(payload.expected_checkout).toISOString();
      const response = await registerVisitor(payload);
      setQrData(response.data?.qrToken || response.data?.visitor?.qr_token);
      setSuccessMsg(response.data?.message || 'Visitor Registered');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => { setTimeout(() => { window.print(); }, 100); };

  const handleReset = () => {
    setForm(initialForm); setQrData(null); setSuccessMsg(''); setError('');
  };

  // Success state
  if (qrData) {
    const visitorObj = { ...form, qr_token: qrData };
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-sm">
          
          <div>
            {/* Simulated Notification Banner */}
            <div className="bg-indigo-50 border-b border-indigo-100 px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                 <div className="w-8 h-8 bg-white border border-indigo-100 shadow-sm rounded-full flex items-center justify-center">
                    <Bell size={16} className="text-indigo-600 animate-pulse" />
                 </div>
                 <div>
                   <p className="text-sm font-bold text-indigo-900">Notification Dispatched</p>
                   <p className="text-xs text-indigo-600/80 font-medium">Automated alert sent to host: <span className="font-bold">{visitorObj.host || 'General Office'}</span></p>
                 </div>
              </div>
              <div className="px-3 py-1 bg-white border border-indigo-100 rounded-full text-[10px] font-black text-indigo-600 uppercase tracking-widest shadow-sm">
                 Ping Sent
              </div>
            </div>

            <div className="p-8 text-center border-b border-slate-50">
              <CheckCircle2 size={32} className="text-emerald-500 mx-auto mb-4" />
              <h2 className="text-xl font-bold text-slate-900">Registration Complete</h2>
              <p className="text-sm text-slate-400 mt-1">Visitor pass is ready.</p>
            </div>
          </div>

          <div className="p-8 flex justify-center">
            <BadgePrint visitor={visitorObj} forceVisible={true} />
          </div>

          <div className="p-6 bg-slate-50 border-t border-slate-100 flex gap-3">
            <button onClick={handlePrint} className="flex-1 flex items-center justify-center gap-2 py-3 bg-indigo-600 text-white rounded-xl text-sm font-semibold hover:bg-indigo-700 transition-all">
              <Printer size={16} /> Print Pass
            </button>
            <button onClick={handleReset} className="flex-1 flex items-center justify-center gap-2 py-3 bg-white border border-slate-200 text-slate-700 rounded-xl text-sm font-semibold hover:bg-slate-50 transition-all">
              <Plus size={16} /> New
            </button>
          </div>
        </div>
        <BadgePrint visitor={visitorObj} />
      </div>
    );
  }

  const inputClass = "w-full pl-11 pr-4 py-3.5 bg-slate-50 border border-transparent rounded-xl text-sm font-medium text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-indigo-200 focus:ring-4 focus:ring-indigo-50 transition-all";

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Register Visitor</h1>
        <p className="text-sm text-slate-400 mt-0.5">Create a new entry pass</p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-sm">
        <form onSubmit={handleSubmit} className="p-8 space-y-8">
          {error && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-100 text-red-600 text-sm font-semibold flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-red-500 shrink-0"></div>
              {error}
            </div>
          )}

          {/* Contact */}
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4">Contact</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="relative group">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input name="name" type="text" required className={inputClass} placeholder="Full name *" value={form.name} onChange={handleChange} />
              </div>
              <div className="relative group">
                <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <span className="absolute left-10 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-500">+91</span>
                <input 
                  name="phone" 
                  type="tel" 
                  required 
                  className={`${inputClass} pl-[72px]`} 
                  placeholder="10-digit number *" 
                  value={form.phone} 
                  onChange={handleChange} 
                  minLength={10}
                  maxLength={10}
                  pattern="[0-9]{10}"
                  title="Phone number must be exactly 10 digits"
                />
              </div>
              <div className="relative group">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input name="email" type="email" className={inputClass} placeholder="Email" value={form.email} onChange={handleChange} />
              </div>
              <div className="relative group">
                <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input name="scheduled_time" type="datetime-local" required className={inputClass} value={form.scheduled_time} onChange={handleChange} title="Mandatory Scheduled Time" />
              </div>
              <div className="relative group">
                <Calendar className="absolute left-4 top-[14px] w-4 h-4 text-slate-400" />
                <input name="expected_checkout" type="datetime-local" className={inputClass} value={form.expected_checkout} onChange={handleChange} title="Expected Checkout (optional — sets overstay limit)" />
                <p className="text-[10px] text-slate-400 font-medium mt-1 pl-1">Expected Checkout (optional — overrides default 8hr alert)</p>
              </div>
            </div>
          </div>

          {/* Visit */}
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4">Visit Details</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="relative group">
                <UserCheck className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input name="host" type="text" required className={inputClass} placeholder="Host person *" value={form.host} onChange={handleChange} />
              </div>
              <div className="relative group">
                <FileText className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input name="purpose" type="text" required className={inputClass} placeholder="Purpose *" value={form.purpose} onChange={handleChange} />
              </div>
            </div>
          </div>

          {/* ID Method */}
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4">Identification</p>
            <div className="flex gap-3">
              <button type="button" onClick={() => setForm(f => ({...f, display_type: 'qr'}))}
                className={`flex-1 flex items-center gap-3 p-4 rounded-xl border-2 transition-all ${form.display_type === 'qr' ? 'border-indigo-600 bg-indigo-50' : 'border-slate-100 hover:border-slate-200'}`}>
                <QrCode size={18} className={form.display_type === 'qr' ? 'text-indigo-600' : 'text-slate-400'} />
                <span className="text-sm font-semibold text-slate-900">QR Code</span>
              </button>
              <button type="button" onClick={() => setForm(f => ({...f, display_type: 'photo'}))}
                className={`flex-1 flex items-center gap-3 p-4 rounded-xl border-2 transition-all ${form.display_type === 'photo' ? 'border-indigo-600 bg-indigo-50' : 'border-slate-100 hover:border-slate-200'}`}>
                <Camera size={18} className={form.display_type === 'photo' ? 'text-indigo-600' : 'text-slate-400'} />
                <span className="text-sm font-semibold text-slate-900">Photo</span>
              </button>
            </div>
          </div>

          {/* Photo Upload */}
          {form.display_type === 'photo' && (
            <div className="p-6 border-2 border-dashed border-slate-200 rounded-xl bg-slate-50 flex flex-col items-center gap-4">
              {form.photo ? (
                <div className="relative">
                  <img src={form.photo} alt="Preview" className="w-32 h-32 rounded-xl object-cover border border-slate-200" />
                  <button type="button" onClick={() => setForm(f => ({...f, photo: ''}))} className="absolute -top-2 -right-2 w-6 h-6 bg-white border border-slate-200 rounded-full flex items-center justify-center text-slate-400 hover:text-red-500">
                    <Plus size={12} className="rotate-45" />
                  </button>
                </div>
              ) : (
                <div onClick={() => fileInputRef.current?.click()} className="cursor-pointer text-center">
                  <Camera size={24} className="text-slate-400 mx-auto mb-2" />
                  <p className="text-sm font-semibold text-slate-600">Upload Photo</p>
                  <p className="text-[10px] text-slate-400">JPG, PNG</p>
                </div>
              )}
              <input type="file" accept="image/*" capture="user" ref={fileInputRef} onChange={handlePhotoUpload} className="hidden" />
            </div>
          )}

          {/* Submit */}
          <button type="submit" disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-4 bg-indigo-600 text-white rounded-xl font-semibold text-sm hover:bg-indigo-700 transition-all active:scale-[0.98] disabled:opacity-50">
            {loading ? <Loader2 className="animate-spin" size={18} /> : <><span>Register</span><ChevronRight size={18} /></>}
          </button>
        </form>
      </div>
    </div>
  );
}

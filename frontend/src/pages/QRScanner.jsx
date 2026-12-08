import { useState, useEffect, useRef } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { checkinVisitor, checkoutVisitor } from '../services/api';
import { 
  QrCode, CameraOff, CheckCircle2, XCircle, 
  LogIn, LogOut, Keyboard, Loader2
} from 'lucide-react';

const SCAN_MODES = { CHECKIN: 'checkin', CHECKOUT: 'checkout' };

export default function QRScanner() {
  const [mode, setMode] = useState(SCAN_MODES.CHECKIN);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [scanning, setScanning] = useState(false);
  const [manualToken, setManualToken] = useState('');
  const scannerRef = useRef(null);

  const startScanner = async () => {
    setResult(null); setError('');
    if (scannerRef.current) { try { await scannerRef.current.stop(); } catch { /* Scanner may already be stopped. */ } }

    try {
      const html5QrCode = new Html5Qrcode('qr-reader');
      scannerRef.current = html5QrCode;
      await html5QrCode.start(
        { facingMode: 'environment' },
        { 
          fps: 15, 
          // Dynamically size the bounding box to 80% of the overall viewfinder size
          qrbox: (viewfinderWidth, viewfinderHeight) => {
            const minEdgeSize = Math.min(viewfinderWidth, viewfinderHeight);
            const size = Math.floor(minEdgeSize * 0.85); // 85% of screen
            return { width: size, height: size };
          }
        },
        handleScanSuccess,
        () => {}
      );
      setScanning(true);
    } catch {
      setError('Camera access denied. Use manual entry below.');
    }
  };

  const stopScanner = async () => {
    if (scannerRef.current) { try { await scannerRef.current.stop(); } catch { /* Scanner may already be stopped. */ } scannerRef.current = null; }
    setScanning(false);
  };

  const processCheck = async (token) => {
    setError('');
    try {
      const apiCall = mode === SCAN_MODES.CHECKIN ? checkinVisitor : checkoutVisitor;
      const response = await apiCall({ qrToken: token });
      setResult({ type: 'success', message: response.data?.message || (mode === SCAN_MODES.CHECKIN ? 'Checked In' : 'Checked Out') });
    } catch (err) {
      const status = err.response?.status;
      setResult({
        type: 'error',
        message: (status === 400 || status === 404) ? err.response?.data?.message || 'Invalid QR Code' : err.response?.data?.message || 'Action failed.'
      });
    }
  };

  const handleScanSuccess = async (decodedText) => { await stopScanner(); await processCheck(decodedText); };

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    if (!manualToken) return;
    if (scanning) await stopScanner();
    await processCheck(manualToken);
    setManualToken('');
  };

  useEffect(() => {
    return () => { if (scannerRef.current) scannerRef.current.stop().catch(() => {}); };
  }, []);

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">QR Scanner</h1>
        <p className="text-sm text-slate-400 mt-0.5">Scan visitor pass for check-in or check-out</p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
        <div className="p-6 space-y-6">
          {/* Mode Toggle */}
          <div className="flex gap-3">
            <button type="button" onClick={() => { setMode(SCAN_MODES.CHECKIN); setResult(null); }}
              className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold transition-all ${mode === SCAN_MODES.CHECKIN ? 'bg-emerald-50 text-emerald-700 border-2 border-emerald-200' : 'bg-slate-50 text-slate-500 border-2 border-transparent hover:border-slate-200'}`}>
              <LogIn size={16} /> Check In
            </button>
            <button type="button" onClick={() => { setMode(SCAN_MODES.CHECKOUT); setResult(null); }}
              className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-semibold transition-all ${mode === SCAN_MODES.CHECKOUT ? 'bg-amber-50 text-amber-700 border-2 border-amber-200' : 'bg-slate-50 text-slate-500 border-2 border-transparent hover:border-slate-200'}`}>
              <LogOut size={16} /> Check Out
            </button>
          </div>

          {/* Scanner Area */}
          <div className="relative aspect-video rounded-xl overflow-hidden bg-slate-900 border border-slate-200">
            <div id="qr-reader" className="w-full h-full"></div>
            
            {!scanning && !result && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900">
                <QrCode size={32} className="text-slate-500 mb-4" />
                <button onClick={startScanner} className="px-6 py-2.5 bg-white text-slate-900 rounded-xl text-sm font-semibold hover:bg-slate-50 transition-all">
                  Start Camera
                </button>
              </div>
            )}

            {/* Removed the small top-right exit button in favor of the persistent bottom toggle */}

            {result && (
              <div className={`absolute inset-0 flex flex-col items-center justify-center p-6 ${result.type === 'success' ? 'bg-emerald-500' : 'bg-red-500'}`}>
                {result.type === 'success' ? <CheckCircle2 size={40} className="text-white mb-4" /> : <XCircle size={40} className="text-white mb-4" />}
                <p className="text-white font-bold text-lg text-center mb-6">{result.message}</p>
                <button onClick={() => { setResult(null); startScanner(); }} className="px-6 py-2.5 bg-white text-slate-900 rounded-xl text-sm font-semibold">
                  Scan Next
                </button>
              </div>
            )}
          </div>

          {/* Persistent Camera Controls */}
          <div className="flex justify-between items-center bg-slate-50 p-4 rounded-xl border border-slate-100">
             <div className="flex flex-col">
                <span className="text-sm font-bold text-slate-700">Scanner Camera</span>
                <span className="text-xs text-slate-500 font-medium">{scanning ? 'Actively looking for QR Code...' : 'Camera is turned off'}</span>
             </div>
             <button 
               onClick={scanning ? stopScanner : startScanner} 
               className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                 scanning ? 'bg-red-50 text-red-600 hover:bg-red-100 border border-red-200' 
                          : 'bg-slate-900 text-white hover:bg-slate-800'
               }`}
             >
               {scanning ? <CameraOff size={16} /> : <QrCode size={16} />}
               {scanning ? 'Turn Off Camera' : 'Turn On Camera'}
             </button>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-100 text-red-600 text-sm font-semibold flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-red-500"></div>
              {error}
            </div>
          )}

          {/* Manual Entry */}
          <div className="pt-4 border-t border-slate-100">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-1.5">
              <Keyboard size={10} /> Manual Entry
            </p>
            <form onSubmit={handleManualSubmit} className="flex gap-3">
              <div className="flex-1 relative">
                <QrCode className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input type="text" placeholder="Paste token..."
                  className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-transparent rounded-xl text-sm font-medium focus:outline-none focus:bg-white focus:border-indigo-200 focus:ring-4 focus:ring-indigo-50 transition-all"
                  value={manualToken} onChange={(e) => setManualToken(e.target.value)} />
              </div>
              <button type="submit" className="px-6 bg-indigo-600 text-white rounded-xl text-sm font-semibold hover:bg-indigo-700 transition-all">
                Submit
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

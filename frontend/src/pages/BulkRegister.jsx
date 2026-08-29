import { useState, useRef } from 'react';
import Papa from 'papaparse';
import { bulkRegisterVisitors } from '../services/api';
import {
  Upload, FileSpreadsheet, Users, UserCheck, FileText,
  CheckCircle2, Download, Plus, Loader2, AlertCircle,
  Trash2, Calendar, ChevronRight, X
} from 'lucide-react';

export default function BulkRegister() {
  const [file, setFile] = useState(null);
  const [previewData, setPreviewData] = useState([]);
  const [commonHost, setCommonHost] = useState('');
  const [commonPurpose, setCommonPurpose] = useState('');
  const [expectedCheckout, setExpectedCheckout] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(null); // { count, pdfUrl }
  const fileInputRef = useRef(null);

  // Step tracking: 'upload' | 'preview' | 'success'
  const step = success ? 'success' : previewData.length > 0 ? 'preview' : 'upload';

  const handleFileSelect = (e) => {
    const selected = e.target.files[0];
    if (!selected) return;

    const ext = selected.name.split('.').pop().toLowerCase();
    if (!['csv', 'xlsx', 'xls'].includes(ext)) {
      setError('Unsupported file type. Please upload CSV or XLSX.');
      return;
    }

    setFile(selected);
    setError('');

    // Preview CSV client-side using PapaParse
    if (ext === 'csv') {
      Papa.parse(selected, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => {
          if (results.data.length === 0) {
            setError('CSV file is empty.');
            return;
          }
          if (results.data.length > 200) {
            setError(`Too many entries (${results.data.length}). Maximum is 200.`);
            return;
          }
          setPreviewData(results.data);
        },
        error: () => setError('Failed to parse CSV file.')
      });
    } else {
      // For XLSX, we can't preview client-side without a heavy library,
      // so just show a file-selected state and let the backend parse it
      setPreviewData([{ name: `(${selected.name} — Preview not available for Excel. Will be parsed on server.)` }]);
    }
  };

  const handleSubmit = async () => {
    if (!file) { setError('Please select a file first.'); return; }
    if (!commonHost.trim()) { setError('Host is required for the group.'); return; }
    if (!commonPurpose.trim()) { setError('Purpose is required for the group.'); return; }

    setLoading(true);
    setError('');

    const formData = new FormData();
    formData.append('file', file);
    formData.append('host', commonHost.trim());
    formData.append('purpose', commonPurpose.trim());
    if (expectedCheckout) {
      formData.append('expected_checkout', new Date(expectedCheckout).toISOString());
    }

    try {
      const response = await bulkRegisterVisitors(formData);

      // Response is a PDF blob
      const blob = new Blob([response.data], { type: 'application/pdf' });
      const pdfUrl = URL.createObjectURL(blob);

      // Extract count from content-disposition or estimate from preview
      const count = previewData.filter(r => r.name && r.name.trim()).length;

      setSuccess({ count, pdfUrl });
    } catch (err) {
      // The error response might be JSON inside a blob
      if (err.response?.data instanceof Blob) {
        const text = await err.response.data.text();
        try {
          const json = JSON.parse(text);
          setError(json.message || 'Bulk registration failed.');
        } catch {
          setError('Bulk registration failed.');
        }
      } else {
        setError(err.response?.data?.message || 'Bulk registration failed.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadTemplate = () => {
    const csvContent = 'name,phone,email\nJohn Doe,9876543210,john@example.com\nJane Smith,8765432109,jane@example.com\n';
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'bulk_register_template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleReset = () => {
    setFile(null);
    setPreviewData([]);
    setCommonHost('');
    setCommonPurpose('');
    setExpectedCheckout('');
    setError('');
    setSuccess(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const inputClass = "w-full pl-11 pr-4 py-3.5 bg-slate-50 border border-transparent rounded-xl text-sm font-medium text-slate-900 placeholder-slate-400 focus:outline-none focus:bg-white focus:border-indigo-200 focus:ring-4 focus:ring-indigo-50 transition-all";

  // ======================== SUCCESS STATE ========================
  if (step === 'success') {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-sm">
          <div className="p-10 text-center">
            <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle2 size={32} className="text-emerald-500" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900">Bulk Registration Complete</h2>
            <p className="text-slate-400 mt-2 text-sm">
              <span className="text-2xl font-black text-indigo-600 mr-2">{success.count}</span> visitors registered successfully
            </p>
          </div>

          <div className="px-8 pb-8 space-y-4">``
            <a
              href={success.pdfUrl}
              download={`bulk_passes_${Date.now()}.pdf`}
              className="w-full flex items-center justify-center gap-3 py-4 bg-indigo-600 text-white rounded-xl font-semibold text-sm hover:bg-indigo-700 transition-all active:scale-[0.98]"
            >
              <Download size={18} />
              Download All Badges (PDF)
            </a>
            <button
              onClick={handleReset}
              className="w-full flex items-center justify-center gap-2 py-3.5 bg-white border border-slate-200 text-slate-700 rounded-xl text-sm font-semibold hover:bg-slate-50 transition-all"
            >
              <Plus size={16} /> Register Another Batch
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ======================== PREVIEW STATE ========================
  if (step === 'preview') {
    const isExcelPreview = previewData.length === 1 && previewData[0].name?.includes('Preview not available');
    const validRows = isExcelPreview ? '?' : previewData.filter(r => r.name && String(r.name).trim()).length;

    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Confirm Batch</h1>
            <p className="text-sm text-slate-400 mt-0.5">Review data before submitting</p>
          </div>
          <button onClick={handleReset} className="flex items-center gap-1.5 text-sm font-semibold text-slate-400 hover:text-red-500 transition-colors">
            <X size={16} /> Cancel
          </button>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-100 text-red-600 text-sm font-semibold flex items-center gap-2">
            <AlertCircle size={16} /> {error}
          </div>
        )}

        <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-sm">
          {/* Common Fields */}
          <div className="p-6 border-b border-slate-50">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4">Group Details (Applied to All)</p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="relative">
                <UserCheck className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text" required placeholder="Host person *" value={commonHost}
                  onChange={(e) => setCommonHost(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div className="relative">
                <FileText className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="text" required placeholder="Purpose *" value={commonPurpose}
                  onChange={(e) => setCommonPurpose(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div className="relative">
                <Calendar className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input
                  type="datetime-local" placeholder="Expected Checkout" value={expectedCheckout}
                  onChange={(e) => setExpectedCheckout(e.target.value)}
                  className={inputClass}
                  title="Expected Checkout (optional)"
                />
              </div>
            </div>
          </div>

          {/* Preview Table */}
          <div className="p-6">
            <div className="flex items-center justify-between mb-4">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Preview</p>
              <div className="px-3 py-1 bg-indigo-50 border border-indigo-100 rounded-full text-[11px] font-bold text-indigo-600">
                {validRows} students detected
              </div>
            </div>

            {isExcelPreview ? (
              <div className="p-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200">
                <FileSpreadsheet size={32} className="text-slate-300 mx-auto mb-3" />
                <p className="text-sm font-semibold text-slate-500">{file?.name}</p>
                <p className="text-xs text-slate-400 mt-1">Excel files are parsed on the server. Click submit to process.</p>
              </div>
            ) : (
              <div className="max-h-[320px] overflow-y-auto rounded-xl border border-slate-100">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 sticky top-0">
                    <tr>
                      <th className="text-left py-3 px-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">#</th>
                      <th className="text-left py-3 px-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Name</th>
                      <th className="text-left py-3 px-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Phone</th>
                      <th className="text-left py-3 px-4 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Email</th>
                    </tr>
                  </thead>
                  <tbody>
                    {previewData.map((row, i) => {
                      const hasName = row.name && String(row.name).trim();
                      return (
                        <tr key={i} className={`border-t border-slate-50 ${!hasName ? 'bg-red-50/50' : 'hover:bg-slate-50/50'}`}>
                          <td className="py-2.5 px-4 text-slate-400 font-mono text-xs">{i + 1}</td>
                          <td className={`py-2.5 px-4 font-semibold ${hasName ? 'text-slate-900' : 'text-red-400 italic'}`}>
                            {hasName ? row.name : '(empty — will be skipped)'}
                          </td>
                          <td className="py-2.5 px-4 text-slate-500">{row.phone || '—'}</td>
                          <td className="py-2.5 px-4 text-slate-500 truncate max-w-[180px]">{row.email || '—'}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Action Bar */}
          <div className="p-6 bg-slate-50 border-t border-slate-100 flex gap-3">
            <button
              onClick={handleSubmit}
              disabled={loading}
              className="flex-1 flex items-center justify-center gap-2 py-4 bg-indigo-600 text-white rounded-xl font-semibold text-sm hover:bg-indigo-700 transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (
                <Loader2 className="animate-spin" size={18} />
              ) : (
                <>
                  <span>Confirm & Register All</span>
                  <ChevronRight size={18} />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ======================== UPLOAD STATE ========================
  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Bulk Registration</h1>
        <p className="text-sm text-slate-400 mt-0.5">Register a group of visitors at once</p>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-100 text-red-600 text-sm font-semibold flex items-center gap-2">
          <AlertCircle size={16} /> {error}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden shadow-sm">
        <div className="p-8 space-y-8">

          {/* Upload Zone */}
          <div>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4">Upload File</p>
            <div
              onClick={() => fileInputRef.current?.click()}
              className="p-10 border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50/50 hover:border-indigo-300 hover:bg-indigo-50/30 transition-all cursor-pointer text-center group"
            >
              <div className="w-14 h-14 bg-white border border-slate-200 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:border-indigo-200 group-hover:shadow-lg group-hover:shadow-indigo-100/50 transition-all">
                <Upload size={24} className="text-slate-400 group-hover:text-indigo-500 transition-colors" />
              </div>
              <p className="text-sm font-bold text-slate-700">
                {file ? file.name : 'Click to upload CSV or Excel file'}
              </p>
              <p className="text-xs text-slate-400 mt-1.5">
                {file ? `${(file.size / 1024).toFixed(1)} KB` : 'Supports .csv and .xlsx — Max 200 entries'}
              </p>
              {file && (
                <button
                  onClick={(e) => { e.stopPropagation(); handleReset(); }}
                  className="mt-3 text-xs font-semibold text-red-400 hover:text-red-600 flex items-center gap-1 mx-auto"
                >
                  <Trash2 size={12} /> Remove
                </button>
              )}
            </div>
            <input
              type="file"
              accept=".csv,.xlsx,.xls"
              ref={fileInputRef}
              onChange={handleFileSelect}
              className="hidden"
            />
          </div>

          {/* CSV Format Instructions */}
          <div className="p-4 bg-blue-50/50 rounded-xl border border-blue-100 flex items-start gap-3">
            <FileSpreadsheet size={18} className="text-blue-500 shrink-0 mt-0.5" />
            <div>
              <p className="text-[13px] font-semibold text-blue-900">Required File Format</p>
              <p className="text-[12px] text-blue-700 mt-1">
                Your file must include these column headers in the first row:
              </p>
              <div className="flex gap-2 mt-2">
                <span className="px-2 py-1 bg-white border border-blue-200 rounded text-[11px] font-mono font-bold text-blue-600">name</span>
                <span className="px-2 py-1 bg-white border border-blue-200 rounded text-[11px] font-mono font-bold text-blue-600">phone</span>
                <span className="px-2 py-1 bg-white border border-blue-200 rounded text-[11px] font-mono font-bold text-blue-600">email</span>
              </div>
            </div>
          </div>

          {/* Template Download
          <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100">
            <div className="flex items-center gap-3">
              <FileSpreadsheet size={20} className="text-indigo-400" />
              <div>
                <p className="text-sm font-semibold text-slate-700">Need a template?</p>
                <p className="text-[11px] text-slate-400">Download sample CSV with correct column headers</p>
              </div>
            </div>
            <button
              onClick={handleDownloadTemplate}
              className="px-4 py-2 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-600 hover:border-indigo-300 hover:text-indigo-600 transition-all"
            >
              Download
            </button>
          </div>

          Info
          <div className="p-4 bg-indigo-50/60 rounded-xl border border-indigo-100">
            <p className="text-[10px] font-bold text-indigo-600 uppercase tracking-widest mb-2">Required CSV Columns</p>
            <div className="flex flex-wrap gap-2">
              {['name (required)', 'phone', 'email', 'host (optional)', 'purpose (optional)'].map(col => (
                <span key={col} className="px-2.5 py-1 bg-white border border-indigo-100 rounded-lg text-[11px] font-semibold text-indigo-700">
                  {col}
                </span>
              ))}
            </div>
            <p className="text-[11px] text-indigo-500/80 mt-2">
              If host/purpose columns are missing, you'll set them globally in the next step.
            </p>
          </div> */}
        </div>
      </div>
    </div>
  );
}

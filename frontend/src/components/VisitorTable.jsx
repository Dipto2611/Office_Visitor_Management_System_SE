import { useState } from 'react';
import { createPortal } from 'react-dom';
import { QRCodeSVG } from 'qrcode.react'; 
import { useAuth } from '../context/authContextValue';
import { deleteVisitor } from '../services/api';
import ConfirmModal from './ConfirmModal';
import BadgePrint from './BadgePrint';
import { Eye, Printer, Trash2, X } from 'lucide-react';

const defaultColumns = [
  { key: 'name', label: 'Visitor' },
  { key: 'host', label: 'Host' },
  { key: 'checkin_time', label: 'Check-in' },
  { key: 'status', label: 'Status' },
  { key: 'actions', label: '' }
];

export default function VisitorTable({ visitors = [], columns = defaultColumns, onRefresh }) {
  const [activeQr, setActiveQr] = useState(null);
  const [printingVisitor, setPrintingVisitor] = useState(null);
  const [deletingVisitor, setDeletingVisitor] = useState(null);
  const { user } = useAuth();

  const handleDeleteConfirm = async () => {
    if (!deletingVisitor) return;
    try {
      await deleteVisitor(deletingVisitor.id);
      setDeletingVisitor(null);
      if (onRefresh) onRefresh();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to delete visitor');
    }
  };

  const handlePrint = (visitor) => {
    setPrintingVisitor(visitor);
    setTimeout(() => { window.print(); }, 100);
  };

  if (visitors.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <p className="text-sm text-slate-400">No visitor records found.</p>
      </div>
    );
  }

  const getStatusStyle = (status) => {
    const s = status?.toLowerCase();
    if (s === 'checked-in' || s === 'checked_in') return 'bg-emerald-50 text-emerald-700 border-emerald-100';
    if (s === 'checked-out' || s === 'checked_out') return 'bg-slate-50 text-slate-500 border-slate-200';
    return 'bg-amber-50 text-amber-700 border-amber-100';
  };

  const formatCell = (visitor, key) => {
    const value = visitor[key];
    
    if (key === 'name') {
      return (
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 font-bold text-[10px]">
            {value?.charAt(0)}
          </div>
          <span className="font-semibold text-slate-900 text-sm">{value}</span>
        </div>
      );
    }

    if (key === 'status') {
      return (
        <div className="flex items-center gap-2">
          <span className={`inline-flex px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider border ${getStatusStyle(value)}`}>
            {value?.replace('_', '-')}
          </span>
          {visitor.is_overstay && (
            <span 
              className="inline-flex px-2 py-1 rounded-md text-[9px] font-black text-white bg-red-500 uppercase tracking-widest shadow-sm border border-red-600" 
              title="Visitor has exceeded allowed stay time (8 hours)"
            >
              ⚠ Overstay
            </span>
          )}
        </div>
      );
    }

    if (key === 'actions') {
      return (
        <div className="flex items-center gap-1 justify-end">
          <button 
            className="p-2 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-all"
            onClick={() => setActiveQr(visitor.qr_token)}
            title="View QR"
          >
            <Eye size={15} />
          </button>
          <button 
            className="p-2 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-all"
            onClick={() => handlePrint(visitor)}
            title="Print"
          >
            <Printer size={15} />
          </button>
          {user?.role === 'admin' && (
            <button 
              className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-all"
              onClick={() => setDeletingVisitor(visitor)}
              title="Delete"
            >
              <Trash2 size={15} />
            </button>
          )}
        </div>
      );
    }

    if (key === 'checkin_time' || key === 'checkout_time') {
      return <span className="text-sm text-slate-500">{value && value !== 'None' ? value : '—'}</span>;
    }

    return <span className="text-sm text-slate-600">{value || '—'}</span>;
  };

  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-slate-100">
              {columns.map((col) => (
                <th key={col.key} className="px-6 py-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {visitors.map((visitor, index) => (
              <tr 
                key={visitor.id || index} 
                className={`transition-colors ${visitor.is_overstay ? 'bg-red-50/40 hover:bg-red-50/80 border-l-4 border-l-red-500' : 'hover:bg-slate-50/50'}`}
              >
                {columns.map((col) => (
                  <td key={col.key} className="px-6 py-3.5 whitespace-nowrap align-middle">
                    {formatCell(visitor, col.key)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {createPortal(
        <ConfirmModal
          isOpen={!!deletingVisitor}
          title="Delete Record"
          message={`Remove "${deletingVisitor?.name}" from the system? This cannot be undone.`}
          confirmText="Delete"
          onConfirm={handleDeleteConfirm}
          onCancel={() => setDeletingVisitor(null)}
        />,
        document.body
      )}

      {createPortal(
        <BadgePrint visitor={printingVisitor} />,
        document.body
      )}

      {/* QR Modal */}
      {activeQr && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/30" onClick={() => setActiveQr(null)}>
          <div className="bg-white rounded-xl p-8 max-w-sm w-full shadow-xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-sm font-bold text-slate-900">QR Code</h3>
              <button onClick={() => setActiveQr(null)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 transition-colors">
                <X size={16} />
              </button>
            </div>
            <div className="bg-slate-50 p-6 rounded-xl flex items-center justify-center border border-slate-100 mb-4">
              <QRCodeSVG value={activeQr} size={180} level="H" />
            </div>
            <p className="text-[10px] font-mono font-bold text-slate-400 text-center uppercase tracking-widest truncate">{activeQr}</p>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}

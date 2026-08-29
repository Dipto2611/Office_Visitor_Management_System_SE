import { Loader2 } from 'lucide-react';

export default function Loader({ message = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center p-12 gap-4">
      <Loader2 className="w-6 h-6 text-indigo-600 animate-spin" />
      <p className="text-xs text-slate-400 font-medium">{message}</p>
    </div>
  );
}

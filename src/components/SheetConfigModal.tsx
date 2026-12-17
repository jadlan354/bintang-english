import React, { useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  Database,
  Link2,
  Loader2,
  X,
  XCircle,
} from 'lucide-react';
import {
  getConfiguredSheetUrl,
  getEnvSheetUrl,
  pingSheetConnection,
  setConfiguredSheetUrl,
} from '../services/accountService';

interface SheetConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConnectionChanged: () => void;
}

export const SheetConfigModal: React.FC<SheetConfigModalProps> = ({
  isOpen,
  onClose,
  onConnectionChanged,
}) => {
  const [urlInput, setUrlInput] = useState(getConfiguredSheetUrl());
  const [testing, setTesting] = useState(false);
  const [status, setStatus] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  if (!isOpen) return null;

  const envUrl = getEnvSheetUrl();

  const handleTestAndSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setTesting(true);
    setStatus(null);
    const res = await pingSheetConnection(urlInput);
    setTesting(false);

    if (res.ok) {
      setConfiguredSheetUrl(urlInput);
      setStatus({
        ok: true,
        message: `Berhasil terhubung ke Google Sheets! (${res.totalAccounts ?? 0} akun terdaftar)`,
      });
      onConnectionChanged();
    } else {
      setStatus({
        ok: false,
        message: res.error ?? 'Gagal menghubungkan ke Google Sheets.',
      });
    }
  };

  const handleUseLocal = () => {
    setConfiguredSheetUrl('');
    setUrlInput('');
    setStatus({
      ok: true,
      message: 'Beralih ke Mode Lokal Browser (tanpa Google Sheets).',
    });
    onConnectionChanged();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-[2rem] max-w-lg w-full p-6 sm:p-7 border-4 border-indigo-100 shadow-2xl space-y-5 animate-pop-in max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <Database className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-slate-900">
                Hubungkan Database Google Sheets
              </h3>
              <p className="text-xs text-slate-500">
                Simpan akun &amp; peringkat anak di Google Sheet agar tersinkron di semua HP dan laptop!
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleTestAndSave} className="space-y-3">
          <div>
            <label
              htmlFor="gas-url-input"
              className="block text-sm font-bold text-slate-700 mb-1.5"
            >
              URL Web App Google Apps Script:
            </label>
            <div className="relative">
              <Link2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="gas-url-input"
                type="url"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                className="w-full pl-10 pr-4 py-3 rounded-2xl border-2 border-slate-200 focus:border-indigo-500 outline-none text-sm font-semibold text-slate-800"
              />
            </div>
            {envUrl && (
              <p className="text-[11px] text-indigo-600 font-semibold mt-1">
                ℹ️ URL bawaan dari pengaturan build terdeteksi.
              </p>
            )}
          </div>

          {status && (
            <div
              className={`rounded-2xl p-3.5 border text-sm font-bold flex items-start gap-2 ${
                status.ok
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-800'
              }`}
            >
              {status.ok ? (
                <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-emerald-600" />
              ) : (
                <XCircle className="w-5 h-5 shrink-0 mt-0.5 text-rose-600" />
              )}
              <span>{status.message}</span>
            </div>
          )}

          <div className="flex flex-wrap gap-2.5">
            <button
              type="submit"
              disabled={testing || !urlInput.trim()}
              className="btn-chunky flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-200 disabled:text-slate-400 text-white font-bold text-sm border-b-4 border-indigo-800 cursor-pointer"
            >
              {testing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Menguji Koneksi...
                </>
              ) : (
                <>
                  <Cloud className="w-4 h-4" />
                  Uji &amp; Simpan Koneksi
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleUseLocal}
              className="px-4 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer"
            >
              Pakai Mode Lokal
            </button>
          </div>
        </form>

        <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-2 text-xs text-slate-600">
          <p className="font-bold text-slate-800">
            Cara cepat membuat database Google Sheets:
          </p>
          <ol className="list-decimal list-inside space-y-1">
            <li>
              Buat Google Sheet baru → buka menu{' '}
              <strong>Extensions → Apps Script</strong>.
            </li>
            <li>
              Tempel kode dari file{' '}
              <code className="px-1.5 py-0.5 rounded bg-slate-200 text-slate-800">
                apps-script/Code.gs
              </code>{' '}
              dan simpan.
            </li>
            <li>
              Klik <strong>Deploy → New deployment → Web app</strong> (Execute as:{' '}
              <strong>Me</strong>, Who has access: <strong>Anyone</strong>).
            </li>
            <li>
              Salin URL berakhiran <code className="font-bold">/exec</code> ke kotak
              di atas!
            </li>
          </ol>
        </div>
      </div>
    </div>
  );
};

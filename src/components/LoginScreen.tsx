import React, {useState} from 'react';
import {Eye, EyeOff, Loader2, Lock, User} from 'lucide-react';
import {api} from '../services/api';
import type {UserRole, UserSession} from '../types/employee';
import {CompanyLogo, PWAInstallButton} from './CommonUI';

interface LoginScreenProps {
  onLoginSuccess: (session: UserSession) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({onLoginSuccess}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!username.trim() || !password) {
      setError('Masukkan username dan password Anda.');
      return;
    }

    setLoading(true);
    try {
      const res = await api.login(username.trim(), password);
      if (!res.success || !res.role) {
        setError(res.message || 'Username atau password tidak sesuai.');
        return;
      }
      onLoginSuccess({
        username: res.username || username.trim(),
        role: res.role as UserRole,
        supervisorAccess: res.supervisorAccess || '',
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal terhubung ke server. Periksa koneksi Anda.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="w-full border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <CompanyLogo className="h-8 w-8" />
            <span className="text-sm font-semibold text-slate-900 truncate">
              PT Ganda Mady Indotama
            </span>
          </div>
          <PWAInstallButton />
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-12 rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="md:col-span-5 bg-slate-900 text-white p-8 flex flex-col justify-between">
            <div>
              <div className="inline-flex items-center gap-3">
                <CompanyLogo className="h-11 w-11 p-1 bg-white rounded-lg" />
                <div>
                  <p className="text-xs font-medium text-teal-400">GMT Management Console</p>
                  <h1 className="text-lg font-bold tracking-tight text-white">
                    Database Karyawan GMT
                  </h1>
                </div>
              </div>

              <p className="mt-6 text-sm text-slate-300 leading-relaxed">
                Sistem terpusat pengelolaan data induk karyawan, pemantauan masa berlaku kontrak,
                arsip dokumen digital, serta integrasi pelaporan pajak payroll.
              </p>
            </div>

            <div className="mt-10 pt-6 border-t border-slate-800 space-y-2 text-xs text-slate-400">
              <div className="flex items-center justify-between">
                <span>Organisasi</span>
                <span className="text-slate-200 font-medium">PT Ganda Mady Indotama</span>
              </div>
              <div className="flex items-center justify-between">
                <span>Akses Peran</span>
                <span className="text-slate-200 font-medium">Super Admin · Admin · Supervisor</span>
              </div>
            </div>
          </div>

          <div className="md:col-span-7 p-6 sm:p-10 flex flex-col justify-center">
            <div className="max-w-sm w-full mx-auto">
              <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                Masuk ke Konsol
              </h2>
              <p className="mt-1.5 text-sm text-slate-500">
                Gunakan kredensial akun perusahaan yang terdaftar untuk mengakses database.
              </p>

              {error && (
                <div
                  role="alert"
                  className="mt-5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
                >
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div>
                  <label
                    htmlFor="login-username"
                    className="block text-xs font-medium text-slate-700 mb-1.5"
                  >
                    Username
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      id="login-username"
                      type="text"
                      autoComplete="username"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="Masukkan username"
                      disabled={loading}
                      className="w-full min-h-[44px] rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 disabled:bg-slate-50"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="block text-xs font-medium text-slate-700 mb-1.5"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input
                      id="login-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Masukkan password"
                      disabled={loading}
                      className="w-full min-h-[44px] rounded-lg border border-slate-200 bg-white pl-9 pr-10 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20 disabled:bg-slate-50"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                      aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="mt-2 w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 disabled:opacity-60 cursor-pointer"
                >
                  {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>{loading ? 'Memverifikasi...' : 'Masuk'}</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

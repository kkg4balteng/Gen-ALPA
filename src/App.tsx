/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, User, School, ArrowRight, ArrowLeft, FileText, Lightbulb, Target, Printer, Copy, Brain, Layers, ChevronDown, CheckCircle, AlertCircle, Info, Loader2, X, Edit3, Bookmark } from 'lucide-react';
import { TP_DATA } from './constants/tp_data';
import { TKA_MATRIKS_TOPIK, TKA_KOGNITIF, TKA_DOMAIN } from './constants/tka_data';
import { AppState, Mode, AssessmentResult, Identity } from './types';
import { generateAssessment } from './services/gemini';

export default function App() {
  const [state, setState] = useState<AppState>({
    view: 'home',
    identity: { nama: '', instansi: '' },
    mode: 'Kurmer',
    kelas: '4',
    mapel: 'Matematika',
    tujuanPembelajaran: '',
    customTP: '',
    materiEsensial: '',
    taksonomi: 'Bloom - Menganalisis (C4) / HOTS',
    jenisSoal: 'Pilihan Ganda',
    mapelTKA: 'Matematika',
    kognitifTKA: 'Pemahaman (Knowing)',
    topikTKA: '',
    loading: false,
    result: null
  });

  const [toasts, setToasts] = useState<{ id: number, message: string, type: 'success' | 'error' | 'info' }[]>([]);
  const [activeModal, setActiveModal] = useState<'panduan' | 'rangkuman' | null>(null);

  useEffect(() => {
    updateTPs();
  }, [state.mapel, state.kelas, state.mode]);

  const updateTPs = () => {
    const stage = getFase(state.kelas);
    const list = TP_DATA[state.mapel]?.[stage] || [];
    setState(prev => ({
      ...prev,
      tujuanPembelajaran: list.length > 0 ? list[0] : 'Lainnya',
      topikTKA: TKA_MATRIKS_TOPIK[state.mapelTKA]?.[0] || '',
      kognitifTKA: TKA_KOGNITIF[state.mapelTKA]?.[0] || ''
    }));
  };

  const getFase = (kls: string) => {
    const k = parseInt(kls);
    if (k <= 2) return 'A';
    if (k <= 4) return 'B';
    return 'C';
  };

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    const id = Date.now();
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 3500);
  };

  const handleGenerate = async () => {
    const finalTP = state.mode === 'Kurmer' ? (state.tujuanPembelajaran === 'Lainnya' ? state.customTP : state.tujuanPembelajaran) : "";
    if (state.mode === 'Kurmer' && !finalTP.trim()) {
      showToast("Silakan pilih atau isi Tujuan Pembelajaran.", 'error');
      return;
    }

    setState(prev => ({ ...prev, loading: true, result: null }));
    try {
      const result = await generateAssessment(state);
      setState(prev => ({ ...prev, result, loading: false }));
      showToast('Instrumen berhasil diracik!', 'success');
    } catch (err) {
      console.error(err);
      showToast('Gagal memuat soal. Silakan coba lagi.', 'error');
      setState(prev => ({ ...prev, loading: false }));
    }
  };

  const copyToClipboard = () => {
    const res = state.result;
    if (!res) return;

    const text = `INSTRUMEN EVALUASI MURID
========================
Mata Pelajaran: ${res.mapel}
Kelas Asesmen: Kelas ${res.kelas} SD (${res.mode === 'Kurmer' ? 'Asesmen HOTS/LOTS' : 'TKA'})
Target Kompetensi/TP: ${res.topik}

INDIKATOR SOAL:
${res.indikator_soal_otomatis}

--- STIMULUS ---
${res.stimulus}

--- PERTANYAAN ---
${res.pertanyaan}

${res.opsi_jawaban?.length > 0 ? `--- OPSI JAWABAN ---\n${res.opsi_jawaban.map((o, i) => `${['A', 'B', 'C', 'D'][i] || '-'}. ${o}`).join('\n')}\n` : ''}
--- KUNCI JAWABAN ---
${res.kunci_jawaban}

--- ANALISIS PEDAGOGIS ---
${res.pembahasan}`;

    navigator.clipboard.writeText(text).then(() => {
      showToast('Teks soal berhasil disalin!', 'success');
    }).catch(() => {
      showToast('Gagal menyalin teks.', 'error');
    });
  };

  return (
    <>
      <div className="bg-overlay" />
      
      {/* Toast Container */}
      <div className="fixed top-4 right-4 z-[60] flex flex-col gap-2 no-print">
        <AnimatePresence>
          {toasts.map(toast => (
            <motion.div
              key={toast.id}
              initial={{ x: 100, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: 100, opacity: 0 }}
              className={`${
                toast.type === 'error' ? 'bg-red-600' : 
                toast.type === 'success' ? 'bg-emerald-600' : 'bg-blue-600'
              } text-white px-5 py-3.5 rounded-xl shadow-xl flex items-center gap-3 text-sm font-bold border border-white/20`}
            >
              {toast.type === 'error' && <AlertCircle className="w-5 h-5" />}
              {toast.type === 'success' && <CheckCircle className="w-5 h-5" />}
              {toast.type === 'info' && <Info className="w-5 h-5" />}
              <span>{toast.message}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      <div className="relative z-10 flex-grow w-full overflow-x-hidden">
        <AnimatePresence mode="wait">
          {state.view === 'home' ? (
            <HomeView 
              key="home" 
              state={state} 
              setState={setState} 
              onPanduan={() => setActiveModal('panduan')}
              onHots={() => setActiveModal('rangkuman')}
            />
          ) : (
            <GeneratorView 
              key="generator" 
              state={state} 
              setState={setState} 
              onGenerate={handleGenerate}
              onBack={() => setState(prev => ({ ...prev, view: 'home' }))}
              onCopy={copyToClipboard}
            />
          )}
        </AnimatePresence>
      </div>

      <Footer />

      <Modal 
        isOpen={!!activeModal} 
        type={activeModal} 
        onClose={() => setActiveModal(null)} 
      />
    </>
  );
}

function HomeView({ state, setState, onPanduan, onHots }: { 
  state: AppState, 
  setState: React.Dispatch<React.SetStateAction<AppState>>,
  onPanduan: () => void,
  onHots: () => void
}) {
  const isFormValid = state.identity.nama.trim() !== '' && state.identity.instansi.trim() !== '';

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="py-12 px-4 flex items-center justify-center relative w-full min-h-[85vh]"
    >
      <div className="w-full max-w-4xl mx-auto relative z-10">
        <div className="text-center space-y-8 bg-white p-8 sm:p-20 rounded-[2.5rem] shadow-2xl border border-slate-200 mx-auto w-full relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-2 sidebar-gradient"></div>
          
          <div className="inline-flex items-center justify-center">
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 shadow-sm">
              <img src="https://i.imgur.com/4eydkJ3.png" alt="Logo" className="w-20 h-20 sm:w-28 sm:h-28 object-contain drop-shadow-sm" />
            </div>
          </div>

          <div className="space-y-4">
            <h1 className="text-3xl sm:text-6xl font-black text-blue-950 tracking-tight leading-tight">
              GEN-ALPA
            </h1>
            <p className="text-blue-900 font-bold text-lg sm:text-2xl tracking-wide uppercase opacity-90">Generator Asesmen Cerdas</p>
            <p className="text-slate-500 max-w-2xl mx-auto text-sm sm:text-lg leading-relaxed font-semibold">
              Penyusun instrumen evaluasi otomatis berbasis matriks kompetensi dan level kognitif untuk guru sekolah dasar.
            </p>
          </div>
          
          <div className="max-w-md mx-auto space-y-4 pt-4">
            <div className="relative group">
              <input 
                type="text" 
                placeholder="Nama Lengkap Guru" 
                value={state.identity.nama}
                onChange={(e) => setState(prev => ({ ...prev, identity: { ...prev.identity, nama: e.target.value } }))}
                className="w-full pl-12 pr-4 py-4 bg-slate-50 border-2 border-slate-100 rounded-2xl focus:border-blue-900 focus:bg-white transition-all outline-none font-bold text-slate-800 text-sm shadow-sm" 
              />
              <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-blue-900 transition-colors" />
            </div>
            <div className="relative group">
              <input 
                type="text" 
                placeholder="Nama Sekolah / Instansi" 
                value={state.identity.instansi}
                onChange={(e) => setState(prev => ({ ...prev, identity: { ...prev.identity, instansi: e.target.value } }))}
                className="w-full pl-12 pr-4 py-4 bg-slate-50 border-2 border-slate-100 rounded-2xl focus:border-blue-900 focus:bg-white transition-all outline-none font-bold text-slate-800 text-sm shadow-sm" 
              />
              <School className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-blue-900 transition-colors" />
            </div>
          </div>

          <div className="pt-6">
            <button 
              disabled={!isFormValid}
              onClick={() => setState(prev => ({ ...prev, view: 'generator' }))}
              className={`w-full sm:w-auto inline-flex items-center justify-center gap-3 font-black py-4 px-12 rounded-2xl transition-all shadow-xl active:scale-95 text-base sm:text-xl tracking-tight
                ${isFormValid ? 'btn-primary' : 'bg-slate-200 text-slate-400 cursor-not-allowed shadow-none'}`}
            >
              Mulai Meracik Soal <ArrowRight className="w-5 h-5 ml-1" />
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-10 border-t border-slate-100">
            <button onClick={onPanduan} className="btn-secondary px-6 py-3 text-xs flex items-center gap-2">
              <FileText className="w-4 h-4 text-blue-600" /> Lihat Panduan
            </button>
            <button onClick={onHots} className="btn-secondary px-6 py-3 text-xs flex items-center gap-2">
              <Lightbulb className="w-4 h-4 text-amber-500" /> Apa itu HOTS?
            </button>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function GeneratorView({ state, setState, onGenerate, onBack, onCopy }: { 
  state: AppState, 
  setState: React.Dispatch<React.SetStateAction<AppState>>,
  onGenerate: () => void,
  onBack: () => void,
  onCopy: () => void
}) {
  const subjects = ['Matematika', 'Bahasa Indonesia', 'Pendidikan Pancasila', 'IPAS', 'Bahasa Inggris', 'Koding & AI', 'Seni Musik', 'Seni Rupa', 'Seni Tari', 'Seni Teater', 'PJOK'];
  const fase = getFase(state.kelas);
  const tps = TP_DATA[state.mapel]?.[fase] || [];

  function getFase(kls: string) {
    const k = parseInt(kls);
    if (k <= 2) return 'A';
    if (k <= 4) return 'B';
    return 'C';
  }

  return (
    <div className="py-6 sm:py-10 px-4 sm:px-6 lg:px-8 font-edutech text-slate-800 relative z-10 w-full">
      <div className="max-w-7xl mx-auto space-y-6 w-full">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200/50 no-print glass-card p-4 rounded-3xl">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white rounded-xl shadow-sm border border-slate-200 shrink-0">
              <img src="https://i.imgur.com/4eydkJ3.png" className="w-8 h-8 sm:w-10 sm:h-10 object-contain" alt="Logo"/>
            </div>
            <div>
              <h1 className="text-base sm:text-xl font-extrabold text-blue-950">GEN-ALPA</h1>
              <p className="text-[10px] sm:text-xs text-slate-600 font-bold uppercase tracking-wider">{state.identity.nama} | {state.identity.instansi}</p>
            </div>
          </div>
          <button onClick={onBack} className="w-full sm:w-auto inline-flex items-center justify-center gap-2 text-slate-600 font-bold px-4 py-2.5 bg-white/90 rounded-xl border border-slate-200 text-sm shadow-sm hover:bg-white hover:text-blue-900 transition-colors">
            <ArrowLeft className="w-4 h-4" /> Beranda
          </button>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start w-full">
          <div class="lg:col-span-4 space-y-6 no-print w-full">
            <div class="bg-white rounded-3xl shadow-lg border border-slate-200 overflow-hidden flex flex-col h-[fit-content]">
              <div class="p-6 sidebar-gradient">
                <div class="flex items-center gap-3 mb-4">
                  <div class="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center border border-white/30">
                    <Sparkles className="w-5 h-5 text-amber-400" />
                  </div>
                  <h1 class="font-bold text-xl tracking-tight">GEN-ALPA</h1>
                </div>
                <div class="space-y-1">
                  <p class="text-[10px] uppercase tracking-widest text-blue-200 font-bold">Profil Pengampu</p>
                  <p class="text-sm font-semibold truncate uppercase">{state.identity.nama || 'Nama Guru'}</p>
                  <p class="text-[11px] text-blue-100 opacity-80 truncate">{state.identity.instansi || 'Instansi/Sekolah'}</p>
                </div>
              </div>

              <div class="p-6 space-y-6">
                <div class="flex bg-slate-100 p-1 rounded-lg">
                  <button 
                    onClick={() => setState(prev => ({ ...prev, mode: 'Kurmer' }))} 
                    className={`flex-1 py-2 text-xs font-bold rounded-md transition-all ${state.mode === 'Kurmer' ? 'bg-white text-blue-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                  >Kurikulum Merdeka</button>
                  <button 
                    onClick={() => setState(prev => ({ ...prev, mode: 'TKA', kelas: '5' }))} 
                    className={`flex-1 py-2 text-xs font-bold rounded-md transition-all ${state.mode === 'TKA' ? 'bg-white text-blue-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                  >Asesmen TKA</button>
                </div>

                <div class="space-y-4">
                  <div>
                    <label class="text-[10px] font-bold text-slate-500 uppercase block mb-1">Konfigurasi Dasar</label>
                    <div class="grid grid-cols-2 gap-2">
                      <div class="p-2 border border-slate-200 rounded-lg bg-slate-50 relative group">
                        <span class="text-[9px] text-slate-400 block uppercase">Kelas</span>
                        <select 
                          value={state.kelas}
                          onChange={(e) => setState(prev => ({ ...prev, kelas: e.target.value }))}
                          className="w-full bg-transparent font-bold text-xs outline-none cursor-pointer appearance-none"
                        >
                          {state.mode === 'Kurmer' ? [1,2,3,4,5,6].map(k => <option key={k} value={k}>Kelas {k} SD</option>) : [5,6].map(k => <option key={k} value={k}>Kelas {k} SD</option>)}
                        </select>
                      </div>
                      <div class="p-2 border border-slate-200 rounded-lg bg-slate-50 overflow-hidden">
                        <span class="text-[9px] text-slate-400 block uppercase">Jenis Soal</span>
                        <select 
                          value={state.jenisSoal}
                          onChange={(e) => setState(prev => ({ ...prev, jenisSoal: e.target.value }))}
                          className="w-full bg-transparent font-bold text-xs outline-none cursor-pointer appearance-none"
                        >
                          <option value="Pilihan Ganda">Pilihan Ganda</option>
                          <option value="Pilihan Ganda Kompleks">PG Kompleks</option>
                          <option value="Benar Salah beserta alasan">Benar/Salah</option>
                          <option value="Isian">Isian</option>
                          <option value="Uraian">Uraian</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {state.mode === 'Kurmer' ? (
                    <div class="p-3 border border-blue-100 bg-blue-50/50 rounded-xl space-y-3">
                      <div>
                        <label class="text-[10px] font-bold text-blue-800 uppercase block mb-1">Mata Pelajaran</label>
                        <select 
                          value={state.mapel}
                          onChange={(e) => setState(prev => ({ ...prev, mapel: e.target.value }))}
                          className="w-full p-2 bg-white border border-blue-200 rounded-lg text-xs font-bold outline-none cursor-pointer"
                        >
                          {subjects.map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                      </div>
                      <div>
                        <label class="text-[10px] font-bold text-blue-800 uppercase block mb-1">Tujuan Pembelajaran (TP)</label>
                        <select 
                          value={state.tujuanPembelajaran}
                          onChange={(e) => setState(prev => ({ ...prev, tujuanPembelajaran: e.target.value }))}
                          className="w-full p-2 bg-white border border-blue-200 rounded-lg text-[11px] font-medium leading-relaxed outline-none cursor-pointer"
                        >
                          {tps.map(tp => <option key={tp} value={tp}>{tp}</option>)}
                          <option value="Lainnya">++ Ketik Manual ++</option>
                        </select>
                        {state.tujuanPembelajaran === 'Lainnya' && (
                          <textarea 
                            value={state.customTP}
                            onChange={(e) => setState(prev => ({ ...prev, customTP: e.target.value }))}
                            placeholder="Isi TP manual..." 
                            className="w-full mt-2 rounded-lg border-blue-300 border p-3 text-[11px] focus:ring-0 outline-none bg-white font-medium" 
                          />
                        )}
                      </div>
                      <div>
                        <label class="text-[10px] font-bold text-amber-600 uppercase block mb-1">Materi Esensial (Opsional)</label>
                        <input 
                          value={state.materiEsensial}
                          onChange={(e) => setState(prev => ({ ...prev, materiEsensial: e.target.value }))}
                          placeholder="Cth: Ekosistem Laut" 
                          className="w-full p-2 bg-white border border-slate-200 rounded-lg text-xs font-bold outline-none" 
                        />
                      </div>
                    </div>
                  ) : (
                    <div class="p-3 border border-indigo-100 bg-indigo-50/50 rounded-xl space-y-3">
                      <div>
                        <label class="text-[10px] font-bold text-indigo-800 uppercase block mb-1">Bidang TKA</label>
                        <select 
                          value={state.mapelTKA}
                          onChange={(e) => setState(prev => ({ ...prev, mapelTKA: e.target.value }))}
                          className="w-full p-2 bg-white border border-indigo-200 rounded-lg text-xs font-bold outline-none cursor-pointer"
                        >
                          <option value="Matematika">Matematika</option>
                          <option value="Bahasa Indonesia">Bahasa Indonesia</option>
                        </select>
                      </div>
                      <div>
                        <label class="text-[10px] font-bold text-indigo-800 uppercase block mb-1 font-bold">Matriks Kompetensi</label>
                        <select 
                          value={state.topikTKA}
                          onChange={(e) => setState(prev => ({ ...prev, topikTKA: e.target.value }))}
                          className="w-full p-2 bg-white border border-indigo-200 rounded-lg text-[11px] font-medium leading-relaxed outline-none cursor-pointer"
                        >
                          {TKA_MATRIKS_TOPIK[state.mapelTKA]?.map(t => <option key={t} value={t}>{t}</option>)}
                        </select>
                      </div>
                    </div>
                  )}

                  <div>
                    <label class="text-[10px] font-bold text-slate-500 uppercase block mb-1">Level Kognitif</label>
                    <div class="w-full p-3 bg-amber-50 border border-amber-200 rounded-lg">
                      <select 
                        value={state.mode === 'Kurmer' ? state.taksonomi : state.kognitifTKA}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (state.mode === 'Kurmer') setState(prev => ({ ...prev, taksonomi: val }));
                          else setState(prev => ({ ...prev, kognitifTKA: val }));
                        }}
                        className="w-full bg-transparent font-bold text-xs text-amber-900 outline-none cursor-pointer appearance-none"
                      >
                        {state.mode === 'Kurmer' ? (
                          <>
                            <optgroup label="Dasar (LOTS)">
                              <option value="Bloom - Mengingat (C1)">C1 - Mengingat (LOTS)</option>
                              <option value="Bloom - Memahami (C2)">C2 - Memahami (LOTS)</option>
                              <option value="Bloom - Menerapkan (C3)">C3 - Menerapkan (LOTS)</option>
                            </optgroup>
                            <optgroup label="Lanjut (HOTS)">
                              <option value="Bloom - Menganalisis (C4) / HOTS">C4 - Menganalisis (HOTS)</option>
                              <option value="Bloom - Mengevaluasi (C5) / HOTS">C5 - Mengevaluasi (HOTS)</option>
                              <option value="Bloom - Mengkreasi (C6) / HOTS">C6 - Mengkreasi (HOTS)</option>
                            </optgroup>
                          </>
                        ) : (
                          TKA_KOGNITIF[state.mapelTKA]?.map(k => <option key={k} value={k}>{k}</option>)
                        )}
                      </select>
                      <span class="text-[9px] font-bold text-amber-700 uppercase mt-1 block">Taksonomi kognitif yang dipilih</span>
                    </div>
                  </div>
                </div>

                <button 
                  disabled={state.loading}
                  onClick={onGenerate}
                  className="btn-primary w-full py-3.5 flex items-center justify-center gap-2 text-sm"
                >
                  {state.loading ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" /> Meracik Soal...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-5 h-5 text-amber-400" /> Racik Instrumen Soal
                    </>
                  )}
                </button>
              </div>
              <div class="p-4 border-t border-slate-100 text-[10px] text-slate-400 text-center font-bold">
                Versi 2.5 • Developed by Abdul Rahmat
              </div>
            </div>
          </div>

          <div id="result-target" className="lg:col-span-8 flex flex-col h-full print-area w-full">
            {state.result ? (
              <ResultCard result={state.result} onCopy={onCopy} />
            ) : (
              <div className="h-full min-h-[300px] sm:min-h-[500px] glass-card rounded-2xl sm:rounded-[3rem] border-2 border-white/60 border-dashed flex flex-col items-center justify-center text-slate-500 p-8 text-center w-full">
                <Target className="w-12 h-12 sm:w-16 sm:h-16 mb-6 text-blue-200" />
                <h3 className="text-xl sm:text-2xl font-bold text-blue-950 mb-2">Pratinjau Instrumen</h3>
                <p className="max-w-xs font-medium text-xs sm:text-base text-slate-600">Selesaikan konfigurasi di samping untuk memproduksi soal.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function ResultCard({ result, onCopy }: { result: AssessmentResult, onCopy: () => void }) {
  const isHOTS = result.level_kognitif_dipilih.includes('C4') || 
                result.level_kognitif_dipilih.includes('C5') || 
                result.level_kognitif_dipilih.includes('C6') || 
                result.level_kognitif_dipilih.includes('Relational') || 
                result.level_kognitif_dipilih.includes('Extended Abstract') || 
                result.level_kognitif_dipilih.includes('Penalaran') || 
                result.level_kognitif_dipilih.includes('Mengevaluasi');

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-3xl shadow-2xl border border-slate-200 flex flex-col h-full w-full overflow-hidden"
    >
      <div className="p-8 sm:p-10 flex flex-col h-full">
        <div className="flex items-center justify-between mb-8 pb-6 border-b-2 border-slate-100 no-print">
          <div className="flex items-center gap-3">
            <span className="w-2 h-7 bg-blue-600 rounded-full"></span>
            <h2 className="text-xl font-black text-slate-900 tracking-tight">Pratinjau Instrumen Evaluasi</h2>
          </div>
          <div className="flex gap-2">
            <button onClick={onCopy} className="btn-secondary px-4 py-2 text-xs flex items-center gap-2">
              <Copy className="w-3.5 h-3.5" /> Salin Teks
            </button>
            <button onClick={() => window.print()} className="btn-success px-4 py-2 text-xs flex items-center gap-2">
              <Printer className="w-3.5 h-3.5" /> Cetak / PDF
            </button>
          </div>
        </div>

        <div className="flex flex-col flex-1">
          <div className="border-b-2 border-slate-100 pb-6 mb-8 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <p className="text-[10px] font-black text-blue-900 uppercase tracking-[0.2em] mb-1">Lembar Instrumen</p>
              <h3 className="text-2xl sm:text-3xl font-black text-slate-900 uppercase">{result.mode === 'Kurmer' ? 'Asesmen Sumatif Harian' : 'Simulasi TKA SD'}</h3>
            </div>
            <div className="sm:text-right">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Identitas Dokumen</p>
              <p className="text-xs font-mono font-bold text-slate-600">{result.mapel.substring(0,3).toUpperCase()}.{result.kelas}.{isHOTS ? 'HOTS' : 'LOTS'}.{new Date().getFullYear()}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-8 no-print">
            <div className="space-y-1">
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Level Kognitif</span>
              <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border font-bold text-xs ${isHOTS ? 'bg-amber-50 border-amber-200 text-amber-800' : 'bg-emerald-50 border-emerald-200 text-emerald-800'}`}>
                {isHOTS ? <Brain className="w-3.5 h-3.5" /> : <Target className="w-3.5 h-3.5" />}
                {isHOTS ? 'High Order Thinking (HOTS)' : 'Low Order Thinking (LOTS)'}
              </div>
            </div>
            <div className="space-y-1">
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Target Kompetensi</span>
              <p className="text-xs font-bold text-slate-700 leading-relaxed italic border-l-2 border-slate-300 pl-2">{result.topik}</p>
            </div>
          </div>

          <div className="space-y-8 flex-1">
            {result.stimulus && (
              <div className="bg-slate-50 border-l-4 border-blue-900 p-6 rounded-r-2xl shadow-sm">
                <p className="text-[10px] font-black text-blue-900 uppercase tracking-widest mb-3 flex items-center gap-2">
                  <FileText className="w-3.5 h-3.5" /> Stimulus Kontekstual
                </p>
                <p className="text-slate-800 text-sm sm:text-base leading-relaxed font-medium whitespace-pre-wrap">{result.stimulus}</p>
              </div>
            )}

            <div className="space-y-6">
              <div className="text-base sm:text-lg font-bold text-slate-900 leading-tight flex gap-3">
                <span className="shrink-0 text-blue-900">Q.</span>
                <p className="break-words">{result.pertanyaan}</p>
              </div>

              {result.opsi_jawaban?.length > 0 ? (
                <div className="grid grid-cols-1 gap-3">
                  {result.opsi_jawaban.map((o, i) => (
                    <div key={i} className="flex items-center gap-4 p-4 border border-slate-200 rounded-2xl hover:border-blue-400 hover:bg-blue-50/30 transition-all cursor-pointer group shadow-sm bg-white">
                      <div className="w-9 h-9 rounded-full border border-slate-300 bg-slate-50 flex items-center justify-center font-bold text-xs text-slate-600 transition-colors group-hover:bg-blue-900 group-hover:text-white group-hover:border-blue-900">
                        {['A', 'B', 'C', 'D'][i] || i + 1}
                      </div>
                      <p className="text-sm font-semibold text-slate-700 leading-relaxed break-words">{o}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="w-full min-h-[150px] border-2 border-dashed border-slate-200 rounded-3xl bg-slate-50/50 flex items-center justify-center">
                  <p className="text-xs font-black text-slate-400 uppercase tracking-[0.2em]">Ketik Jawaban Disini</p>
                </div>
              )}
            </div>
          </div>

          <div className="mt-auto pt-8 border-t border-slate-100 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6 no-print">
            <details className="group flex-1 w-full sm:w-auto">
              <summary className="list-none cursor-pointer flex items-center gap-3">
                <div className="p-2 bg-blue-50 rounded-lg group-hover:bg-blue-100 transition-colors">
                  <Lightbulb className="w-4 h-4 text-blue-700" />
                </div>
                <div>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Kunci Jawaban</p>
                  <p className="text-xs font-bold text-blue-900 group-open:hidden">Klik untuk melihat solusi & analisis →</p>
                </div>
              </summary>
              <div className="mt-4 p-5 bg-blue-50/30 border border-blue-100 rounded-2xl space-y-4">
                <div>
                  <span className="text-[9px] font-black text-emerald-600 uppercase tracking-widest mb-1 block">Solusi Benar</span>
                  <p className="text-sm font-black text-slate-900">{result.kunci_jawaban}</p>
                </div>
                <div>
                  <span className="text-[9px] font-black text-blue-800 uppercase tracking-widest mb-1 block">Analisis Pedagogis</span>
                  <p className="text-xs text-slate-600 leading-relaxed font-medium">{result.pembahasan}</p>
                </div>
              </div>
            </details>

            <div className="px-5 py-2 bg-slate-100 rounded-full text-[10px] font-black text-slate-500 uppercase tracking-widest border border-slate-200">
              AI Powered by GEN-ALPA
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function Modal({ isOpen, type, onClose }: { isOpen: boolean, type: 'panduan' | 'rangkuman' | null, onClose: () => void }) {
  if (!isOpen) return null;

  const content = {
    panduan: {
      title: 'Panduan Penggunaan',
      icon: <FileText className="w-5 h-5" />,
      color: 'bg-blue-100 text-blue-800',
      body: (
        <ul className="space-y-6 text-sm sm:text-base font-medium text-slate-700">
          <li className="flex items-start gap-4">
            <span className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-100 text-blue-800 flex items-center justify-center font-bold">1</span>
            <span><strong className="text-blue-950">Lengkapi Profil Pengampu:</strong> Masukkan nama dan instansi agar otomatis tercetak di bagian atas (kop) instrumen evaluasi.</span>
          </li>
          <li className="flex items-start gap-4">
            <span className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-100 text-blue-800 flex items-center justify-center font-bold">2</span>
            <span><strong className="text-blue-950">Pilih Mode Asesmen:</strong> Gunakan <i>Asesmen Reguler</i> (berbasis TP Kurmer) atau <i>Asesmen TKA</i> (berbasis matriks kompetensi Pusmendik).</span>
          </li>
          <li className="flex items-start gap-4">
            <span className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-100 text-blue-800 flex items-center justify-center font-bold">3</span>
            <span><strong className="text-blue-950">Atur Konfigurasi:</strong> Tentukan Kelas, Jenis Soal, dan Target TP/Matriks. Pilih tingkat taksonomi kognitif sesuai kebutuhan belajar (LOTS/HOTS).</span>
          </li>
          <li className="flex items-start gap-4">
            <span className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-100 text-blue-800 flex items-center justify-center font-bold">4</span>
            <span><strong className="text-blue-950">Salin / Cetak PDF:</strong> Setelah pratinjau soal muncul, klik Salin Teks Soal untuk dipindah ke Word/Docs, atau klik tombol Cetak/Simpan PDF untuk mengunduh lembar soal bersih tanpa tombol konfigurasi.</span>
          </li>
        </ul>
      )
    },
    rangkuman: {
      title: 'Memahami HOTS & LOTS',
      icon: <Lightbulb className="w-5 h-5" />,
      color: 'bg-emerald-100 text-emerald-800',
      body: (
        <div className="space-y-5 text-sm sm:text-base font-medium text-slate-700">
          <p><strong className="text-emerald-700">LOTS (Low Order)</strong> berfokus pada hafalan (C1), pemahaman dasar (C2), atau penerapan rumus/konsep di konteks rutin (C3).</p>
          <p><strong className="text-amber-600">HOTS (High Order)</strong> BUKAN sekadar soal dengan angka besar, melainkan soal yang menuntut proses <strong>Penalaran (Level 3)</strong>. Anak harus mentransfer pengetahuan ke konteks kehidupan nyata secara analisis (C4), evaluasi (C5), atau kreasi (C6).</p>
          <div className="bg-blue-50 p-4 rounded-xl border border-blue-100">
            <p className="mb-2"><strong className="text-blue-950">Rumusan Indikator Soal:</strong><br/> Syarat indikator HOTS adalah adanya stimulus, konteks baru, dan KKO tingkat tinggi.</p>
            <p className="italic text-slate-600 text-sm">Format: "Disajikan permasalahan sehari-hari yang berkaitan dengan keliling bangun datar, murid dapat menentukan ukuran bangun tersebut sesuai syarat tertentu."</p>
          </div>
        </div>
      )
    }
  }[type || 'panduan'];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm w-full">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-white rounded-3xl w-full max-w-lg max-h-[85vh] overflow-y-auto shadow-2xl border border-slate-100"
      >
        <div className="flex items-center justify-between p-6 sidebar-gradient text-white sticky top-0 z-10 w-full">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-xl bg-white/20 border border-white/30 shrink-0`}>{content.icon}</div>
            <h2 className="font-bold text-lg">{content.title}</h2>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-white/10 rounded-full transition-colors"><X className="w-5 h-5 text-white/70" /></button>
        </div>
        <div className="p-6 w-full">{content.body}</div>
      </motion.div>
    </div>
  );
}

function Footer() {
  return (
    <div className="text-center py-8 mt-auto no-print relative z-10 w-full">
      <div className="max-w-md mx-auto p-4 bg-white/40 backdrop-blur rounded-full border border-white/50 shadow-sm inline-flex items-center gap-2 px-6">
        <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse"></span>
        <p className="text-[10px] sm:text-xs font-bold text-slate-500 tracking-wide">
          IDE PENGEMBANG OLEH: <span className="text-blue-900 font-black">ABDUL RAHMAT SDN 011 BALIKPAPAN TENGAH</span>
        </p>
      </div>
    </div>
  );
}


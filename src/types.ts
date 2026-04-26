export interface Identity {
  nama: string;
  instansi: string;
}

export type Mode = 'Kurmer' | 'TKA';

export interface AssessmentResult {
  indikator_soal_otomatis: string;
  stimulus: string;
  pertanyaan: string;
  opsi_jawaban: string[];
  kunci_jawaban: string;
  pembahasan: string;
  mode: Mode;
  mapel: string;
  kelas: string;
  author: Identity;
  topik: string;
  jenis_soal_terpilih: string;
  level_kognitif_dipilih: string;
}

export interface AppState {
  view: 'home' | 'generator';
  identity: Identity;
  mode: Mode;
  kelas: string;
  mapel: string;
  tujuanPembelajaran: string;
  customTP: string;
  materiEsensial: string;
  taksonomi: string;
  jenisSoal: string;
  mapelTKA: string;
  kognitifTKA: string;
  topikTKA: string;
  loading: boolean;
  result: AssessmentResult | null;
}

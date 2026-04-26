import { GoogleGenAI, Type } from "@google/genai";
import { AppState, AssessmentResult } from "../types";

let aiInstance: GoogleGenAI | null = null;

function getAI() {
  if (!aiInstance) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY is not defined in environment variables.");
    }
    aiInstance = new GoogleGenAI({ apiKey });
  }
  return aiInstance;
}

export async function generateAssessment(state: AppState): Promise<AssessmentResult> {
  const ai = getAI();
  
  const finalTP = state.mode === 'Kurmer' 
    ? (state.tujuanPembelajaran === 'Lainnya' ? state.customTP : state.tujuanPembelajaran) 
    : "";

  let isHOTS = false;
  let taksonomiTerpilih = state.mode === 'Kurmer' ? state.taksonomi : state.kognitifTKA;
  
  if (state.mode === 'Kurmer') {
    if (state.taksonomi.includes('C4') || state.taksonomi.includes('C5') || state.taksonomi.includes('C6') || 
        state.taksonomi.includes('Relational') || state.taksonomi.includes('Extended Abstract')) {
      isHOTS = true;
    }
  } else {
    if (state.kognitifTKA.includes('Penalaran') || state.kognitifTKA.includes('Mengevaluasi')) {
      isHOTS = true;
    }
  }

  const pemahamanKognitif = isHOTS ? `
    PRINSIP HOTS (Higher Order Thinking Skills):
    1. HOTS BUKAN sekadar soal sulit secara teknis, melainkan menuntut proses kognitif tinggi (Penalaran/Level 3).
    2. Stimulus HARUS kontekstual (kehidupan nyata anak).
    3. Fokus pada C4 (Menganalisis), C5 (Mengevaluasi), C6 (Mengkreasi).
    4. Jawaban TIDAK BOLEH eksplisit ada di dalam teks, butuh analisis.
  ` : `
    PRINSIP LOTS (Lower Order Thinking Skills):
    1. Fokus pada kemampuan dasar: memanggil informasi (C1), menjelaskan konsep (C2), atau menerapkan konsep di konteks rutin (C3).
    2. Jawaban biasanya ada di dalam stimulus secara eksplisit.
  `;

  const prompt = state.mode === 'Kurmer' 
    ? `Buat 1 soal instrumen evaluasi SD Kelas ${state.kelas}. Mapel: ${state.mapel}, TP: ${finalTP}, Materi: ${state.materiEsensial}, Level Kognitif: ${state.taksonomi}, Jenis Soal: ${state.jenisSoal}. 
       ${pemahamanKognitif}`
    : `Buat 1 soal TKA SD Bidang ${state.mapelTKA} Kelas ${state.kelas}. Kognitif: ${state.kognitifTKA}, Matriks Kompetensi: ${state.topikTKA}, Jenis Soal: ${state.jenisSoal}. 
       ${pemahamanKognitif}`;

  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: [{ parts: [{ text: prompt }] }],
    config: {
      systemInstruction: "Respon harus format JSON murni. WAJIB mengisi properti 'indikator_soal_otomatis'. Gunakan bahasa Indonesia yang modern dan ramah murid SD.",
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          indikator_soal_otomatis: { type: Type.STRING },
          stimulus: { type: Type.STRING },
          pertanyaan: { type: Type.STRING },
          opsi_jawaban: { type: Type.ARRAY, items: { type: Type.STRING } },
          kunci_jawaban: { type: Type.STRING },
          pembahasan: { type: Type.STRING }
        },
        required: ["indikator_soal_otomatis", "stimulus", "pertanyaan", "opsi_jawaban", "kunci_jawaban", "pembahasan"]
      }
    }
  });

  const resData = JSON.parse(response.text || "{}");
  
  return {
    ...resData,
    mode: state.mode,
    mapel: state.mode === 'Kurmer' ? state.mapel : state.mapelTKA,
    kelas: state.kelas,
    author: state.identity,
    topik: state.mode === 'Kurmer' ? finalTP : state.topikTKA,
    jenis_soal_terpilih: state.jenisSoal,
    level_kognitif_dipilih: taksonomiTerpilih
  };
}

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useRef, useEffect, ChangeEvent, ReactNode } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import { 
  Camera, 
  Upload, 
  Leaf, 
  AlertCircle, 
  CheckCircle2, 
  Info, 
  RefreshCw, 
  Languages,
  Loader2,
  ChevronRight,
  Sprout
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// --- Types ---

type Language = 'en' | 'fr' | 'pt';

interface AnalysisResult {
  disease_name: string;
  confidence: 'high' | 'medium' | 'low';
  symptoms: string;
  treatment: string;
  prevention: string;
  crop_type: string;
}

interface Translations {
  title: string;
  subtitle: string;
  uploadBtn: string;
  captureBtn: string;
  analyzing: string;
  resultTitle: string;
  confidenceLabel: string;
  symptomsLabel: string;
  treatmentLabel: string;
  preventionLabel: string;
  cropTypeLabel: string;
  resetBtn: string;
  errorTitle: string;
  errorMessage: string;
  dropzoneText: string;
}

// --- Constants ---

const TRANSLATIONS: Record<Language, Translations> = {
  en: {
    title: "CropDoc",
    subtitle: "Expert plant disease detection for African farmers",
    uploadBtn: "Upload Photo",
    captureBtn: "Take Photo",
    analyzing: "Analyzing your crop...",
    resultTitle: "Analysis Result",
    confidenceLabel: "Confidence",
    symptomsLabel: "Symptoms",
    treatmentLabel: "Treatment",
    preventionLabel: "Prevention",
    cropTypeLabel: "Crop Type",
    resetBtn: "Analyze Another",
    errorTitle: "Analysis Failed",
    errorMessage: "We couldn't analyze the image. Please try again with a clearer photo.",
    dropzoneText: "Tap to upload or take a photo of the sick plant"
  },
  fr: {
    title: "CropDoc",
    subtitle: "Détection experte des maladies des plantes pour les agriculteurs africains",
    uploadBtn: "Télécharger Photo",
    captureBtn: "Prendre Photo",
    analyzing: "Analyse de votre culture...",
    resultTitle: "Résultat de l'Analyse",
    confidenceLabel: "Confiance",
    symptomsLabel: "Symptômes",
    treatmentLabel: "Traitement",
    preventionLabel: "Prévention",
    cropTypeLabel: "Type de Culture",
    resetBtn: "Analyser une Autre",
    errorTitle: "Échec de l'Analyse",
    errorMessage: "Nous n'avons pas pu analyser l'image. Veuillez réessayer avec une photo plus claire.",
    dropzoneText: "Appuyez pour télécharger ou prendre une photo de la plante malade"
  },
  pt: {
    title: "CropDoc",
    subtitle: "Detecção especializada de doenças de plantas para agricultores africanos",
    uploadBtn: "Carregar Foto",
    captureBtn: "Tirar Foto",
    analyzing: "Analisando sua cultura...",
    resultTitle: "Resultado da Análise",
    confidenceLabel: "Confiança",
    symptomsLabel: "Sintomas",
    treatmentLabel: "Tratamento",
    preventionLabel: "Prevenção",
    cropTypeLabel: "Tipo de Cultura",
    resetBtn: "Analisar Outra",
    errorTitle: "Falha na Análise",
    errorMessage: "Não conseguimos analisar a imagem. Tente novamente com uma foto mais clara.",
    dropzoneText: "Toque para carregar ou tirar uma foto da planta doente"
  }
};

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

export default function App() {
  const [lang, setLang] = useState<Language>('en');
  const [image, setImage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const t = TRANSLATIONS[lang];

  const handleImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImage(reader.result as string);
        analyzeImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const analyzeImage = async (base64Image: string) => {
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const base64Data = base64Image.split(',')[1];
      
      const prompt = `You are CropDoc, an expert agronomist for Sub-Saharan Africa. 
      Analyse the crop image and respond ONLY in JSON format.
      The response must be in ${lang === 'en' ? 'English' : lang === 'fr' ? 'French' : 'Portuguese'}.
      Include: disease_name, confidence (high/medium/low), symptoms, treatment (affordable, locally available), prevention, crop_type.`;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: [
          {
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType: "image/jpeg",
                  data: base64Data
                }
              }
            ]
          }
        ],
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              disease_name: { type: Type.STRING },
              confidence: { type: Type.STRING, enum: ['high', 'medium', 'low'] },
              symptoms: { type: Type.STRING },
              treatment: { type: Type.STRING },
              prevention: { type: Type.STRING },
              crop_type: { type: Type.STRING }
            },
            required: ['disease_name', 'confidence', 'symptoms', 'treatment', 'prevention', 'crop_type']
          }
        }
      });

      const data = JSON.parse(response.text || '{}') as AnalysisResult;
      setResult(data);
    } catch (err) {
      console.error("Analysis error:", err);
      setError(t.errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setImage(null);
    setResult(null);
    setError(null);
  };

  const toggleLang = () => {
    const langs: Language[] = ['en', 'fr', 'pt'];
    const nextIndex = (langs.indexOf(lang) + 1) % langs.length;
    setLang(langs[nextIndex]);
  };

  return (
    <div className="min-h-screen flex flex-col items-center p-4 sm:p-8 max-w-2xl mx-auto">
      {/* Header */}
      <header className="w-full flex justify-between items-center mb-8">
        <div className="flex items-center gap-2">
          <div className="bg-olive-600 p-2 rounded-xl shadow-lg">
            <Sprout className="text-white w-6 h-6" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-olive-900">{t.title}</h1>
        </div>
        <button 
          onClick={toggleLang}
          className="flex items-center gap-2 bg-white border border-olive-200 px-3 py-1.5 rounded-full text-sm font-medium hover:bg-olive-100 transition-colors shadow-sm"
        >
          <Languages className="w-4 h-4" />
          {lang.toUpperCase()}
        </button>
      </header>

      <main className="w-full flex-1 flex flex-col gap-6">
        <AnimatePresence mode="wait">
          {!image && !loading && (
            <motion.div 
              key="upload"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="flex flex-col gap-6"
            >
              <div className="text-center mb-4">
                <p className="text-olive-700 text-lg italic">{t.subtitle}</p>
              </div>

              <div 
                onClick={() => fileInputRef.current?.click()}
                className="aspect-square sm:aspect-video w-full border-4 border-dashed border-olive-200 rounded-3xl flex flex-col items-center justify-center gap-4 bg-white/50 hover:bg-white hover:border-olive-400 transition-all cursor-pointer group"
              >
                <div className="bg-olive-100 p-6 rounded-full group-hover:scale-110 transition-transform">
                  <Camera className="w-12 h-12 text-olive-600" />
                </div>
                <p className="text-olive-600 font-medium text-center px-8 max-w-xs">
                  {t.dropzoneText}
                </p>
                <input 
                  type="file" 
                  ref={fileInputRef}
                  onChange={handleImageUpload}
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <button 
                  onClick={() => fileInputRef.current?.click()}
                  className="flex items-center justify-center gap-2 bg-olive-700 text-white py-4 rounded-2xl font-bold shadow-lg hover:bg-olive-800 active:scale-95 transition-all"
                >
                  <Upload className="w-5 h-5" />
                  {t.uploadBtn}
                </button>
                <button 
                  onClick={() => {
                    if (fileInputRef.current) {
                      fileInputRef.current.setAttribute('capture', 'environment');
                      fileInputRef.current.click();
                    }
                  }}
                  className="flex items-center justify-center gap-2 bg-earth-600 text-white py-4 rounded-2xl font-bold shadow-lg hover:bg-earth-700 active:scale-95 transition-all"
                >
                  <Camera className="w-5 h-5" />
                  {t.captureBtn}
                </button>
              </div>
            </motion.div>
          )}

          {loading && (
            <motion.div 
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex-1 flex flex-col items-center justify-center gap-6 py-20"
            >
              <div className="relative">
                <Loader2 className="w-16 h-16 text-olive-600 animate-spin" />
                <Leaf className="w-6 h-6 text-olive-400 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
              </div>
              <p className="text-xl font-serif italic text-olive-800 animate-pulse">
                {t.analyzing}
              </p>
            </motion.div>
          )}

          {result && (
            <motion.div 
              key="result"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex flex-col gap-6"
            >
              {/* Image Preview */}
              <div className="relative w-full aspect-video rounded-3xl overflow-hidden shadow-2xl border-4 border-white">
                <img 
                  src={image!} 
                  alt="Crop" 
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
                <div className="absolute top-4 right-4 bg-white/90 backdrop-blur px-3 py-1 rounded-full flex items-center gap-1.5 shadow-sm">
                  <CheckCircle2 className="w-4 h-4 text-green-600" />
                  <span className="text-xs font-bold uppercase tracking-wider text-olive-900">
                    {t.confidenceLabel}: {result.confidence}
                  </span>
                </div>
              </div>

              {/* Result Card */}
              <div className="bg-white rounded-3xl p-6 shadow-xl border border-olive-100 flex flex-col gap-6">
                <div className="border-b border-olive-100 pb-4">
                  <h2 className="text-sm uppercase tracking-widest text-olive-400 font-bold mb-1">
                    {result.crop_type}
                  </h2>
                  <h3 className="text-3xl font-bold text-olive-900 leading-tight">
                    {result.disease_name}
                  </h3>
                </div>

                <div className="grid gap-6">
                  <ResultItem 
                    icon={<AlertCircle className="w-5 h-5 text-earth-500" />}
                    label={t.symptomsLabel}
                    content={result.symptoms}
                  />
                  <ResultItem 
                    icon={<CheckCircle2 className="w-5 h-5 text-olive-600" />}
                    label={t.treatmentLabel}
                    content={result.treatment}
                  />
                  <ResultItem 
                    icon={<Info className="w-5 h-5 text-blue-500" />}
                    label={t.preventionLabel}
                    content={result.prevention}
                  />
                </div>

                <button 
                  onClick={reset}
                  className="mt-4 flex items-center justify-center gap-2 bg-olive-100 text-olive-800 py-4 rounded-2xl font-bold hover:bg-olive-200 transition-all"
                >
                  <RefreshCw className="w-5 h-5" />
                  {t.resetBtn}
                </button>
              </div>
            </motion.div>
          )}

          {error && (
            <motion.div 
              key="error"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-red-50 border border-red-200 p-6 rounded-3xl flex flex-col items-center gap-4 text-center"
            >
              <AlertCircle className="w-12 h-12 text-red-500" />
              <div>
                <h3 className="text-lg font-bold text-red-900">{t.errorTitle}</h3>
                <p className="text-red-700">{error}</p>
              </div>
              <button 
                onClick={reset}
                className="bg-red-600 text-white px-6 py-2 rounded-xl font-bold hover:bg-red-700 transition-all"
              >
                {t.resetBtn}
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <footer className="w-full mt-12 pt-8 border-t border-olive-200 text-center">
        <p className="text-xs font-medium text-olive-400 uppercase tracking-widest">
          CropDoc &copy; 2026 • Powered by Gemini AI
        </p>
      </footer>
    </div>
  );
}

function ResultItem({ icon, label, content }: { icon: ReactNode, label: string, content: string }) {
  return (
    <div className="flex gap-4">
      <div className="flex-shrink-0 mt-1">
        {icon}
      </div>
      <div>
        <h4 className="text-xs font-bold uppercase tracking-wider text-olive-400 mb-1">
          {label}
        </h4>
        <p className="text-olive-800 leading-relaxed">
          {content}
        </p>
      </div>
    </div>
  );
}

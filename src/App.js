```react
import React, { useState, useEffect, useRef } from 'react';
import { 
  HeartPulse, 
  MessageSquare, 
  Search, 
  ClipboardList, 
  ChevronRight, 
  CheckCircle2, 
  Dna,
  Zap,
  Leaf,
  Stethoscope,
  Power,
  Loader2,
  Send,
  Activity,
  Vial,
  ShieldCheck,
  Info,
  AlertCircle
} from 'lucide-react';

/**
 * ROOTWISE CLINICAL OS - TABLET ULTIMATE
 * Dieses System ist für die Veröffentlichung auf Netlify optimiert.
 */

const API_KEY = "AIzaSyAxeG4Cr9wOBAsFb58HY-tnsLkPEl5xS6c";
const MODEL_ID = "gemini-2.5-flash-preview-09-2025";
const STORAGE_KEY = "rootwise_tablet_final_v1";

export default function App() {
  // --- Globaler Zustand ---
  const [activeTab, setActiveTab] = useState('home');
  const [isOnboarding, setIsOnboarding] = useState(() => 
    localStorage.getItem(`${STORAGE_KEY}_ready`) !== 'true'
  );
  const [currentStep, setCurrentStep] = useState(0);
  
  // Patienten-Daten
  const [profile, setProfile] = useState(() => JSON.parse(localStorage.getItem(`${STORAGE_KEY}_profile`) || '{}'));
  const [labs, setLabs] = useState(() => JSON.parse(localStorage.getItem(`${STORAGE_KEY}_labs`) || '{"ferritin": "", "vitd": "", "tsh": ""}'));
  const [chat, setChat] = useState(() => JSON.parse(localStorage.getItem(`${STORAGE_KEY}_chat`) || '[]'));
  const [tasks, setTasks] = useState(() => JSON.parse(localStorage.getItem(`${STORAGE_KEY}_tasks`) || '[]'));
  
  // KI-Zustands-Variablen
  const [diagnosis, setDiagnosis] = useState(() => localStorage.getItem(`${STORAGE_KEY}_diag`) || 'Warte auf Anamnese-Abschluss...');
  const [focus, setFocus] = useState(() => localStorage.getItem(`${STORAGE_KEY}_focus`) || 'Ziele werden im Chat definiert.');
  
  const [loading, setLoading] = useState(false);
  const chatEndRef = useRef(null);

  // --- Speichern & Laden ---
  useEffect(() => {
    localStorage.setItem(`${STORAGE_KEY}_profile`, JSON.stringify(profile));
    localStorage.setItem(`${STORAGE_KEY}_labs`, JSON.stringify(labs));
    localStorage.setItem(`${STORAGE_KEY}_chat`, JSON.stringify(chat));
    localStorage.setItem(`${STORAGE_KEY}_tasks`, JSON.stringify(tasks));
    localStorage.setItem(`${STORAGE_KEY}_diag`, diagnosis);
    localStorage.setItem(`${STORAGE_KEY}_focus`, focus);
    localStorage.setItem(`${STORAGE_KEY}_ready`, !isOnboarding);
  }, [profile, labs, chat, tasks, diagnosis, focus, isOnboarding]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chat, loading]);

  // --- Onboarding Fragen ---
  const onboardingSteps = [
    { id: 'pattern', t: 'Haarverlust-Muster', d: 'Welches Bild beschreibt die Situation am besten?', icon: <Dna className="text-teal-600" />, o: [{l:'Diffus (Ganze Kopfhaut)', v:'diffus'}, {l:'Mittelscheitel', v:'scheitel'}, {l:'Schläfen / Ecken', v:'ecken'}] },
    { id: 'scalp', t: 'Kopfhaut-Status', d: 'Wie fühlt sich die Basis an?', icon: <Activity className="text-teal-600" />, o: [{l:'Fettig / Juckend', v:'sebderm'}, {l:'Sehr trocken', v:'dry'}, {l:'Völlig gesund', v:'normal'}] },
    { id: 'pref', t: 'Deine Präferenz', d: 'Welchen Behandlungsstil bevorzugst du?', icon: <Leaf className="text-teal-600" />, o: [{l:'Naturkosmetik', v:'natur'}, {l:'Schulmedizin / Wirkstoffe', v:'med'}, {l:'Mix aus beidem', v:'mix'}] },
    { id: 'stress', t: 'Stress-Faktor', d: 'Belastung in den letzten Monaten?', icon: <Zap className="text-teal-600" />, o: [{l:'Extrem hoch', v:'hoch'}, {l:'Normal / Moderat', v:'mittel'}, {l:'Niedrig', v:'niedrig'}] }
  ];

  // --- KI Logik ---
  const callCompanion = async (prompt) => {
    const sysPrompt = `
      Rolle: Rootwise Companion. PROFIL: ${JSON.stringify(profile)}. LABOR: Ferritin ${labs.ferritin}, VitD ${labs.vitd}.
      AUFGABE: Handle proaktiv. Erkenne Probleme in den Werten. Antworte NUR als JSON-Objekt.
      FORMAT: {"text": "Nachricht", "diag": "Dashboard-Status", "focus": "Therapie-Priorität", "add": [{"n": "Name", "r": "Grund"}], "tasks": ["Neue Routine"]}
    `;

    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL_ID}:generateContent?key=${API_KEY}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: sysPrompt + "\nNutzeranfrage: " + prompt }] }] })
      });
      const data = await res.json();
      const rawText = data.candidates[0].content.parts[0].text;
      const jsonMatch = rawText.match(/\{[\s\S]*\}/);
      return JSON.parse(jsonMatch ? jsonMatch[0] : rawText);
    } catch (e) {
      return { error: true, text: "KI-System momentan überlastet." };
    }
  };

  const handleOnboarding = (val) => {
    const updatedProfile = { ...profile, [onboardingSteps[currentStep].id]: val };
    setProfile(updatedProfile);
    if (currentStep < onboardingSteps.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      setIsOnboarding(false);
      initializeDashboard(updatedProfile);
    }
  };

  const initializeDashboard = async (p) => {
    setLoading(true);
    const res = await callCompanion("Erstelle eine erste Analyse.");
    setLoading(false);
    if (!res.error) {
      setDiagnosis(res.diag);
      setFocus(res.focus);
      setChat([{ role: 'bot', text: res.text }]);
    }
  };

  const onSendChat = async (e) => {
    e.preventDefault();
    const val = e.target.msg.value.trim();
    if (!val) return;
    setChat(prev => [...prev, { role: 'user', text: val }]);
    e.target.msg.value = '';
    setLoading(true);
    const res = await callCompanion(val);
    setLoading(false);
    if (!res.error) {
      setChat(prev => [...prev, { role: 'bot', text: res.text }]);
      if (res.diag) setDiagnosis(res.diag);
      if (res.focus) setFocus(res.focus);
      if (res.tasks) setTasks(prev => [...prev, ...res.tasks.map(t => ({ id: Date.now() + Math.random(), text: t, done: false }))]);
    }
  };

  const reset = () => { if (confirm("Profil löschen?")) { localStorage.clear(); window.location.reload(); } };

  // --- Onboarding Ansicht ---
  if (isOnboarding) {
    const q = onboardingSteps[currentStep];
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-10 font-['Plus_Jakarta_Sans']">
        <div className="w-full max-w-2xl bg-white rounded-[4rem] p-16 shadow-2xl animate-in zoom-in-95 duration-500">
          <div className="flex flex-col items-center text-center">
            <div className="w-24 h-24 bg-teal-50 rounded-[2.5rem] flex items-center justify-center mb-10">{q.icon}</div>
            <div className="w-full bg-slate-100 h-3 rounded-full overflow-hidden mb-12">
              <div className="h-full bg-teal-600 transition-all duration-700" style={{ width: `${((currentStep + 1) / onboardingSteps.length) * 100}%` }}></div>
            </div>
            <h2 className="text-5xl font-black text-slate-900 mb-4 tracking-tight">{q.t}</h2>
            <p className="text-slate-500 text-2xl mb-16 leading-relaxed">{q.d}</p>
            <div className="w-full space-y-5">
              {q.o.map(opt => (
                <button key={opt.v} onClick={() => handleOnboarding(opt.v)} className="w-full p-10 bg-white border-2 border-slate-100 rounded-[2.5rem] text-left font-bold text-3xl text-slate-700 hover:border-teal-500 hover:bg-teal-50 transition-all flex justify-between items-center group active:scale-[0.98]">
                  {opt.l} <ChevronRight size={32} className="text-slate-200 group-hover:text-teal-600" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // --- Haupt-Applikation ---
  return (
    <div className="min-h-screen bg-slate-100 flex justify-center font-['Plus_Jakarta_Sans']">
      <div className="w-full max-w-3xl h-screen bg-slate-50 flex flex-col relative shadow-2xl border-x border-slate-200 overflow-hidden">
        
        {/* Header */}
        <header className="bg-white border-b border-slate-100 px-12 py-10 flex justify-between items-center z-50">
          <div className="flex items-center gap-8">
            <div className="w-20 h-20 bg-teal-600 rounded-[2rem] flex items-center justify-center text-white shadow-2xl shadow-teal-500/20">
              <HeartPulse size={40} />
            </div>
            <div>
              <h1 className="text-4xl font-black text-slate-900 tracking-tight leading-none">Rootwise Pro</h1>
              <div className="flex items-center gap-3 mt-3">
                <span className="w-3 h-3 bg-emerald-500 rounded-full animate-pulse"></span>
                <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Digital Clinical OS</span>
              </div>
            </div>
          </div>
          <button onClick={reset} className="p-4 text-slate-200 hover:text-red-500 transition-all"><Power size={32}/></button>
        </header>

        {/* Inhalts-Bereich */}
        <main className="flex-1 overflow-y-auto no-scrollbar pb-44">
          
          {/* DASHBOARD */}
          {activeTab === 'home' && (
            <div className="p-12 space-y-10 animate-in fade-in slide-in-from-bottom-8 duration-500">
              <div className="bg-slate-950 rounded-[4rem] p-14 text-white relative overflow-hidden shadow-2xl">
                <div className="absolute top-0 right-0 w-80 h-80 bg-teal-500 rounded-full blur-[120px] opacity-20 -mr-40 -mt-40"></div>
                <h3 className="text-xs font-black uppercase text-teal-400 mb-8 tracking-widest flex items-center gap-3">
                  <ShieldCheck size={20}/> Klinische Analyse
                </h3>
                <p className="text-4xl font-black leading-tight mb-12 tracking-tighter">{diagnosis}</p>
                <div className="flex gap-4">
                  <div className="px-6 py-3 bg-white/10 rounded-2xl text-xs font-black uppercase tracking-widest border border-white/5">{profile.pref}</div>
                  <div className="px-6 py-3 bg-white/10 rounded-2xl text-xs font-black uppercase tracking-widest border border-white/5">{profile.scalp}</div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-10">
                <div className="bg-white p-12 rounded-[3.5rem] shadow-sm border border-slate-100 h-64 flex flex-col justify-between">
                  <span className="text-sm font-black text-slate-400 uppercase tracking-widest">Ferritin</span>
                  <div className="text-7xl font-black text-slate-900 leading-none">{labs.ferritin || '--'}</div>
                  <span className="text-xs font-bold text-teal-600 uppercase tracking-widest">Ziel: 70+ ng/ml</span>
                </div>
                <div className="bg-white p-12 rounded-[3.5rem] shadow-sm border border-slate-100 h-64 flex flex-col justify-between">
                  <span className="text-sm font-black text-slate-400 uppercase tracking-widest">Vitamin D</span>
                  <div className="text-7xl font-black text-slate-900 leading-none">{labs.vitd || '--'}</div>
                  <span className="text-xs font-bold text-teal-600 uppercase tracking-widest">Ziel: 40+ ng/ml</span>
                </div>
              </div>

              <div className="bg-white p-14 rounded-[4rem] border border-slate-100 shadow-sm">
                <h3 className="font-black text-3xl text-slate-900 mb-8 flex items-center gap-6">
                  <Zap size={36} className="text-teal-600" /> Therapie-Fokus
                </h3>
                <p className="text-2xl text-slate-500 italic leading-relaxed">{focus}</p>
              </div>

              <div className="bg-slate-100 rounded-[5rem] p-24 border-4 border-dashed border-slate-200 flex flex-col items-center justify-center text-center text-slate-300 space-y-8">
                <Activity size={80} strokeWidth={1} />
                <p className="text-lg font-black uppercase tracking-widest leading-loose">Warte auf weitere <br/> klinische Parameter</p>
              </div>
            </div>
          )}

          {/* CONSULT (CHAT) */}
          {activeTab === 'chat' && (
            <div className="h-full flex flex-col bg-white">
              <div className="flex-1 overflow-y-auto p-12 space-y-10 no-scrollbar bg-slate-50/50">
                {chat.length === 0 && (
                  <div className="text-center py-48 text-slate-300 italic text-2xl px-24">
                    Schildere mir dein Anliegen. Ich kenne deine Laborwerte und helfe dir bei der Optimierung.
                  </div>
                )}
                {chat.map((m, i) => (
                  <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'} animate-in slide-in-from-bottom-6`}>
                    <div className={`p-10 rounded-[3rem] max-w-[88%] text-3xl leading-relaxed ${m.role === 'user' ? 'bg-teal-600 text-white rounded-br-none shadow-2xl' : 'bg-white border border-slate-100 text-slate-800 rounded-bl-none shadow-sm'}`}>
                      {m.text}
                    </div>
                  </div>
                ))}
                {loading && (
                  <div className="p-10 italic text-slate-400 flex items-center gap-8 text-2xl animate-pulse">
                    <Loader2 size={32} className="animate-spin text-teal-600" /> 
                    Companion analysiert...
                  </div>
                )}
                <div ref={chatEndRef} />
              </div>
              <div className="p-12 border-t bg-white sticky bottom-0 shadow-2xl">
                <form onSubmit={onSendChat} className="flex gap-8">
                  <input name="msg" autoComplete="off" placeholder="Erzähl mir mehr..." className="flex-1 bg-slate-50 p-10 rounded-[3rem] outline-none text-3xl border border-slate-100 focus:ring-4 focus:ring-teal-100 transition-all shadow-inner" />
                  <button type="submit" className="bg-teal-600 text-white w-28 h-28 rounded-[3rem] flex items-center justify-center shadow-2xl active:scale-95 transition-all">
                    <Send size={40} />
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* AKTE (PLAN & LABOR) */}
          {activeTab === 'plan' && (
            <div className="p-12 space-y-16 animate-in fade-in">
              <div>
                <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest mb-10 flex items-center gap-4">
                  <CheckCircle2 size={24} className="text-teal-600" /> Tägliche Routine
                </h3>
                <div className="space-y-6">
                  {tasks.length === 0 ? (
                    <div className="py-32 border-4 border-dashed border-slate-100 rounded-[4rem] text-center text-slate-300 font-black uppercase tracking-widest text-xl italic">
                      Keine Routine aktiv
                    </div>
                  ) : (
                    tasks.map(t => (
                      <div key={t.id} onClick={() => setTasks(prev => prev.map(item => item.id === t.id ? {...item, done: !item.done} : item))} className={`p-12 bg-white rounded-[3rem] border border-slate-100 shadow-sm flex items-center gap-10 transition-all cursor-pointer ${t.done ? 'opacity-40 grayscale bg-slate-50' : ''}`}>
                        <div className={`w-14 h-14 rounded-full border-4 flex items-center justify-center transition-all ${t.done ? 'bg-teal-600 border-teal-600 text-white' : 'border-slate-100'}`}>
                          {t.done && <CheckCircle2 size={32} />}
                        </div>
                        <span className={`text-3xl font-bold ${t.done ? 'line-through text-slate-400' : 'text-slate-800'}`}>{t.text}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
              <div className="pt-16 border-t border-slate-200">
                <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest mb-12 flex items-center gap-5">
                  <Vial size={32} className="text-red-500" /> Laborparameter (ng/ml)
                </h3>
                <div className="grid grid-cols-2 gap-10 mb-10">
                  <div className="space-y-4">
                    <label className="text-xs font-black text-slate-400 uppercase ml-8 tracking-widest">Ferritin</label>
                    <input type="number" value={labs.ferritin} onChange={(e) => setLabs({...labs, ferritin: e.target.value})} className="w-full bg-white border border-slate-100 p-10 rounded-[2.5rem] text-4xl font-black shadow-inner focus:ring-4 focus:ring-teal-100 outline-none" />
                  </div>
                  <div className="space-y-4">
                    <label className="text-xs font-black text-slate-400 uppercase ml-8 tracking-widest">Vitamin D</label>
                    <input type="number" value={labs.vitd} onChange={(e) => setLabs({...labs, vitd: e.target.value})} className="w-full bg-white border border-slate-100 p-10 rounded-[2.5rem] text-4xl font-black shadow-inner focus:ring-4 focus:ring-teal-100 outline-none" />
                  </div>
                </div>
                <div className="space-y-4 mb-16">
                  <label className="text-xs font-black text-slate-400 uppercase ml-8 tracking-widest">TSH (Schilddrüse mU/l)</label>
                  <input type="number" value={labs.tsh} onChange={(e) => setLabs({...labs, tsh: e.target.value})} className="w-full bg-white border border-slate-100 p-10 rounded-[2.5rem] text-4xl font-black shadow-inner focus:ring-4 focus:ring-teal-100 outline-none" />
                </div>
                <button onClick={() => alert("Werte synchronisiert.")} className="w-full py-12 bg-slate-900 text-white rounded-[4rem] font-black text-xl uppercase tracking-widest shadow-2xl active:scale-[0.98] transition-all">
                  Patientenakte Speichern
                </button>
              </div>
            </div>
          )}
        </main>

        {/* Navigation */}
        <nav className="absolute bottom-0 w-full h-44 bg-white/95 backdrop-blur-3xl border-t border-slate-100 flex justify-around items-center px-16 pb-12 z-50 shadow-[0_-15px_60px_rgba(0,0,0,0.05)]">
          {[
            { id: 'home', icon: <HeartPulse />, label: 'Status' },
            { id: 'chat', icon: <MessageSquare />, label: 'Consult' },
            { id: 'plan', icon: <ClipboardList />, label: 'Akte' }
          ].map(tab => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id)} className={`flex flex-col items-center gap-4 transition-all duration-300 ${activeTab === tab.id ? 'text-teal-600 scale-110 -translate-y-4' : 'text-slate-300'}`}>
              {React.cloneElement(tab.icon, { size: 54, strokeWidth: activeTab === tab.id ? 2.5 : 1.5 })}
              <span className="text-sm font-black uppercase tracking-widest">{tab.label}</span>
            </button>
          ))}
        </nav>
      </div>

      <style dangerouslySetInnerHTML={{ __html: `
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        body { margin: 0; overflow: hidden; background: #000; }
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@700;800&display=swap');
      ` }} />
    </div>
  );
}

```

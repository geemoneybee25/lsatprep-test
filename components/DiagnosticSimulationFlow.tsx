import React, { useState, useEffect, useMemo } from 'react';
import { SkillStatus, Domain } from '../types';

interface DiagnosticSimulationFlowProps {
  onComplete: () => void;
}

const DiagnosticSimulationFlow: React.FC<DiagnosticSimulationFlowProps> = ({ onComplete }) => {
  const [phase, setPhase] = useState<'simulating' | 'results' | 'generating'>('simulating');
  const [wizardStep, setWizardStep] = useState(1);
  const [progress, setProgress] = useState(0);
  const [currentTask, setCurrentTask] = useState('Initializing Engine...');
  const [activeZone, setActiveZone] = useState<SkillStatus>(SkillStatus.LEARNING);
  const [activeDomain, setActiveDomain] = useState<Domain>(Domain.LR1);

  const initialTasks = [
    'Analyzing Logical Reasoning Section 1...',
    'Analyzing Logical Reasoning Section 2...',
    'Analyzing Logic Games Sections...',
    'Analyzing Reading Comprehension Passages...',
    'Evaluating Argument Patterns...',
    'Calculating Bayesian Mastery Trajectories...',
    'Finalizing Adaptive Profile...'
  ];

  const generationTasks = [
    'Optimizing skill sequence...',
    'Prioritizing high-yield topics...',
    'Building personalized drills...',
    'Mapping reinforcement milestones...',
    'Calibrating your study schedule...'
  ];

  const zoneDescriptions = {
    [SkillStatus.MASTERED]: "You are already proficient in these skills, periodically scheduled for review",
    [SkillStatus.LEARNING]: "Your study plan will focus on improving proficiency in these skills",
    [SkillStatus.NOT_READY]: "Topics to be addressed once current Learning zone is mastered."
  };

  const domainZoneContent: Record<string, any> = {
    [Domain.LR1]: {
      stats: { mastered: 15, learning: 45, notReady: 40 },
      zones: {
        [SkillStatus.MASTERED]: { label: 'Mastered', color: 'bg-emerald-500', count: 4, skills: ['Identify the Conclusion', 'Main Point'] },
        [SkillStatus.LEARNING]: { label: 'Learning', color: 'bg-amber-400', count: 12, skills: ['Strengthen', 'Weaken', 'Necessary Assumption'] },
        [SkillStatus.NOT_READY]: { label: 'Not Ready', color: 'bg-slate-400', count: 14, skills: ['Parallel Reasoning', 'Must Be True'] }
      }
    },
    [Domain.LR2]: {
      stats: { mastered: 20, learning: 50, notReady: 30 },
      zones: {
        [SkillStatus.MASTERED]: { label: 'Mastered', color: 'bg-emerald-500', count: 5, skills: ['Method of Reasoning', 'Identify the Role'] },
        [SkillStatus.LEARNING]: { label: 'Learning', color: 'bg-amber-400', count: 10, skills: ['Flaw in Reasoning', 'Parallel Flaw'] },
        [SkillStatus.NOT_READY]: { label: 'Not Ready', color: 'bg-slate-400', count: 8, skills: ['Sufficient Assumption', 'Principle'] }
      }
    },
    [Domain.RC]: {
      stats: { mastered: 25, learning: 55, notReady: 20 },
      zones: {
        [SkillStatus.MASTERED]: { label: 'Mastered', color: 'bg-emerald-500', count: 3, skills: ['Main Point', 'Specific Details'] },
        [SkillStatus.LEARNING]: { label: 'Learning', color: 'bg-amber-400', count: 6, skills: ['Inferences', 'Comparative Reading'] },
        [SkillStatus.NOT_READY]: { label: 'Not Ready', color: 'bg-slate-400', count: 2, skills: ['Analogous Situations'] }
      }
    }
  };

  useEffect(() => {
    if (phase === 'simulating' || phase === 'generating') {
      const currentTasks = phase === 'simulating' ? initialTasks : generationTasks;
      const interval = setInterval(() => {
        setProgress(prev => {
          if (prev >= 100) {
            clearInterval(interval);
            setTimeout(() => {
              if (phase === 'simulating') { setPhase('results'); setProgress(0); }
              else onComplete();
            }, 800);
            return 100;
          }
          const step = phase === 'simulating' ? Math.random() * 4 + 1 : Math.random() * 15;
          const next = Math.min(100, prev + step);
          const taskIdx = Math.floor((next / 100) * currentTasks.length);
          if (currentTasks[taskIdx]) setCurrentTask(currentTasks[taskIdx]);
          return next;
        });
      }, 150);
      return () => clearInterval(interval);
    }
  }, [phase]);

  const currentDomainData = useMemo(() => domainZoneContent[activeDomain] || domainZoneContent[Domain.LR1], [activeDomain]);
  const activeData = useMemo(() => currentDomainData.zones[activeZone], [currentDomainData, activeZone]);

  const CIRCUMFERENCE = 2 * Math.PI * 45; // radius 45

  return (
    <div className="fixed inset-0 z-[2000] bg-slate-900/60 backdrop-blur-md animate-in fade-in duration-500 overflow-y-auto overflow-x-hidden">
      <div className="min-h-full flex flex-col items-center justify-start py-12 md:py-24 px-6">
        <div className="bg-white rounded-[4rem] p-10 md:p-16 max-w-5xl w-full shadow-2xl relative animate-in zoom-in-95 slide-in-from-bottom-8 duration-500">
          
          {phase === 'simulating' ? (
             <div className="text-center py-20 flex flex-col items-center">
                <div className="relative w-48 h-48 mb-10 flex items-center justify-center">
                  <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="45" fill="none" stroke="rgba(241,245,249,1)" strokeWidth="4" />
                    <circle 
                      cx="50" cy="50" r="45" 
                      fill="none" 
                      stroke="#10b981" 
                      strokeWidth="4" 
                      strokeDasharray={CIRCUMFERENCE}
                      strokeDashoffset={CIRCUMFERENCE - (progress / 100) * CIRCUMFERENCE}
                      strokeLinecap="round"
                      className="transition-all duration-300"
                    />
                    <line 
                      x1="50" y1="50" x2="50" y2="30" 
                      stroke="#0f172a" 
                      strokeWidth="3" 
                      strokeLinecap="round"
                      style={{ transform: `rotate(${progress * 3.6}deg)`, transformOrigin: '50px 50px' }}
                    />
                    <line 
                      x1="50" y1="50" x2="50" y2="20" 
                      stroke="#334155" 
                      strokeWidth="2" 
                      strokeLinecap="round"
                      style={{ transform: `rotate(${progress * 3.6 * 8}deg)`, transformOrigin: '50px 50px' }}
                    />
                    <circle cx="50" cy="50" r="3" fill="#0f172a" />
                  </svg>
                </div>
                <h2 className="text-4xl font-black mb-4 tracking-tight text-slate-900">Simulating Adaptive Test</h2>
                <p className="text-slate-400 font-bold text-base uppercase tracking-[0.2em] mb-4 min-h-[1.5em]">{currentTask}</p>
                <span className="text-[10px] font-black text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full uppercase tracking-widest">{Math.round(progress)}% Processed</span>
             </div>
          ) : phase === 'generating' ? (
            <div className="text-center py-20">
               <div className="text-7xl mb-8 animate-bounce">🎯</div>
               <h2 className="text-4xl font-black mb-4 tracking-tight text-slate-900">Generating Study Plan</h2>
               <p className="text-slate-400 font-bold text-base uppercase tracking-[0.2em] mb-12 min-h-[1.5em]">{currentTask}</p>
               <div className="h-4 w-full bg-slate-100 rounded-full overflow-hidden border border-slate-200">
                  <div className="h-full bg-emerald-400 transition-all duration-300" style={{ width: `${progress}%` }} />
               </div>
            </div>
          ) : (
            <>
              <div className="flex justify-center gap-3 mb-12">
                 <div className={`h-2.5 w-20 rounded-full transition-colors duration-500 ${wizardStep >= 1 ? 'bg-slate-900' : 'bg-slate-100'}`} />
                 <div className={`h-2.5 w-20 rounded-full transition-colors duration-500 ${wizardStep >= 2 ? 'bg-slate-900' : 'bg-slate-100'}`} />
              </div>

              {wizardStep === 1 && (
                <div className="animate-in fade-in slide-in-from-right-4 duration-500">
                  <div className="text-center mb-16">
                    <span className="text-base font-black text-slate-400 uppercase tracking-[0.3em] mb-6 block">Initial Baseline</span>
                    <div className="text-9xl font-black text-slate-900 tracking-tighter">154</div>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-16">
                     {[
                       { label: 'Logical Reasoning 1', val: '19/26' },
                       { label: 'Logical Reasoning 2 (Unscored)', val: '12/25' },
                       { label: 'Logical Reasoning 3', val: '15/26' },
                       { label: 'Reading Comprehension', val: '18/27' }
                     ].map(s => (
                       <div key={s.label} className="text-center p-6 bg-slate-50 rounded-3xl border border-slate-100 flex flex-col justify-center min-h-[160px]">
                          <span className="block text-[14px] font-black text-slate-700 uppercase tracking-widest mb-3 flex items-center justify-center leading-snug h-12 text-center">{s.label}</span>
                          <span className="text-3xl font-black text-slate-900">{s.val}</span>
                       </div>
                     ))}
                  </div>
                  <button onClick={() => setWizardStep(2)} className="w-full bg-slate-900 text-white py-7 rounded-[2.5rem] font-black text-lg uppercase tracking-widest transition-all hover:bg-slate-800 shadow-xl">See Detailed Skills Map</button>
                </div>
              )}

              {wizardStep === 2 && (
                <div className="animate-in fade-in slide-in-from-right-4 duration-500">
                  <div className="text-center mb-12"><h2 className="text-4xl font-black text-slate-900 mb-4">Domain Mastery Map</h2></div>
                  <div className="space-y-8">
                    {/* Domain Selector - Now fitted to content */}
                    <div className="flex justify-center mb-12">
                      <div className="inline-flex gap-2 p-2 bg-slate-100 rounded-[2.5rem] border border-slate-200">
                        <button 
                          onClick={() => setActiveDomain(Domain.LR1)} 
                          className={`px-8 py-3 rounded-[2rem] text-[12px] font-black uppercase tracking-widest transition-all ${activeDomain === Domain.LR1 || activeDomain === Domain.LR2 ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
                        >
                          Logical Reasoning
                        </button>
                        <button 
                          onClick={() => setActiveDomain(Domain.RC)} 
                          className={`px-8 py-3 rounded-[2rem] text-[12px] font-black uppercase tracking-widest transition-all ${activeDomain === Domain.RC ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
                        >
                          Reading Comp
                        </button>
                      </div>
                    </div>
                    
                    {/* Mastery Progress Bar */}
                    <div className="h-8 w-full bg-slate-100 rounded-full overflow-hidden flex border border-slate-200/50">
                       <div onClick={() => setActiveZone(SkillStatus.MASTERED)} className={`h-full bg-emerald-500 transition-all cursor-pointer ${activeZone === SkillStatus.MASTERED ? 'ring-inset ring-2 ring-white/30' : ''}`} style={{ width: `${currentDomainData.stats.mastered}%` }} />
                       <div onClick={() => setActiveZone(SkillStatus.LEARNING)} className={`h-full bg-amber-400 transition-all cursor-pointer ${activeZone === SkillStatus.LEARNING ? 'ring-inset ring-2 ring-white/30' : ''}`} style={{ width: `${currentDomainData.stats.learning}%` }} />
                       <div onClick={() => setActiveZone(SkillStatus.NOT_READY)} className={`h-full bg-slate-400 transition-all cursor-pointer ${activeZone === SkillStatus.NOT_READY ? 'ring-inset ring-2 ring-white/30' : ''}`} style={{ width: `${currentDomainData.stats.notReady}%` }} />
                    </div>

                    {/* Zone Tabs - Re-introduced below the bar */}
                    <div className="flex justify-center mb-8">
                      <div className="bg-slate-100 p-1 rounded-2xl flex w-full max-w-2xl border border-slate-200/50">
                        {(['MASTERED', 'LEARNING', 'NOT_READY'] as SkillStatus[]).map(zone => (
                          <button 
                            key={zone} 
                            onClick={() => setActiveZone(zone)} 
                            className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 ${activeZone === zone ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}
                          >
                            <div className={`w-2 h-2 rounded-full ${zone === SkillStatus.MASTERED ? 'bg-emerald-500' : zone === SkillStatus.LEARNING ? 'bg-amber-400' : 'bg-slate-400'}`} />
                            {zone === SkillStatus.MASTERED ? 'Mastered' : zone === SkillStatus.LEARNING ? 'Learning' : 'Not Ready'}
                          </button>
                        ))}
                      </div>
                    </div>
                    
                    <div className="bg-slate-50 rounded-[3rem] p-10 border border-slate-100 min-h-[300px] mb-12">
                       <h4 className="text-base font-black text-slate-900 uppercase tracking-widest mb-5 flex items-center gap-3">
                          <div className={`w-3 h-3 rounded-full ${activeData.color}`} /> {activeData.label} Zone ({activeData.count} Skills)
                       </h4>
                       <p className="text-slate-600 text-lg font-medium leading-relaxed mb-10">{zoneDescriptions[activeZone]}</p>
                       <div className="grid grid-cols-2 gap-4">{activeData.skills.map((s: string, i: number) => (<div key={i} className="px-6 py-4 bg-white rounded-2xl border border-slate-200 shadow-sm"><span className="text-base font-bold text-slate-700 truncate">{s}</span></div>))}</div>
                    </div>
                  </div>
                  <button onClick={() => { setPhase('generating'); setProgress(0); }} className="w-full bg-slate-900 text-white py-7 rounded-[2.5rem] font-black text-lg uppercase tracking-widest shadow-xl">Generate My Study Plan</button>
                  <button onClick={() => setWizardStep(1)} className="w-full text-slate-400 text-sm font-black uppercase tracking-widest hover:text-slate-900 transition-colors py-8">Back to Summary</button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default DiagnosticSimulationFlow;
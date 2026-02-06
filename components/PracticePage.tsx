
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Skill, SkillStatus, EngagementStats, Domain, SessionHistoryItem } from '../types';
import { StudyPlanAdjustment } from '../App';
import MathText from './MathText';
import DiagnosticLanding from './DiagnosticLanding';

interface PracticePageProps {
  skills: Skill[];
  onUpdateSkill: (id: string, newP: number) => void;
  onNavigateToAnalytics: () => void;
  onSelectSkill: (id: string) => void;
  adjustment?: StudyPlanAdjustment | null;
  engagement: EngagementStats;
  onSessionComplete: (minutes: number) => void;
  queuedSkillId?: string | null;
  isDemoMode?: boolean;
  onSimulateDiagnostic?: () => void;
}

type ActivityType = 'Lesson' | 'Live Class' | 'Guided Practice' | 'Practice Drill' | 'Timed Section' | 'Review Session';

interface Activity {
  id: string;
  type: ActivityType;
  title: string;
  subtitle: string;
  duration: string;
  questionCount?: number;
  skills: string[];
  completed: boolean;
}

interface DayPlan {
  dayName: string;
  date: Date;
  dayIdx: number;
  activities: Activity[];
}

interface Problem {
  id: string;
  question: string;
  answer: string; 
  explanation: string;
  feedback: string;
  hints: { strategic: string; conceptual: string; procedural: string; bottomOut: string; };
  renderAsPlain?: boolean;
  options?: string[];
}

interface DrillResult {
  id: string;
  question: string;
  userAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
  explanation: string;
}

const PROGRESSIVE_DRILL: Problem[] = [
  {
    id: 'p1',
    question: "Political scientist: Recent studies show that voters who are satisfied with their economic situation are more likely to support incumbent candidates. Therefore, if the economy improves, the incumbent party will likely win the next election.\n\nThe political scientist's argument is most vulnerable to criticism on the grounds that it:",
    answer: "Assumes that voters' perceptions of the economy will match objective economic indicators",
    options: [
      "Confuses a correlation with a causal relationship",
      "Assumes that voters' perceptions of the economy will match objective economic indicators",
      "Fails to consider that voters may prioritize non-economic issues",
      "Relies on studies that may not be representative of the voting population"
    ],
    renderAsPlain: true,
    explanation: "The argument assumes that if the economy improves objectively, voters will be satisfied with their economic situation. However, voters' perceptions may not align with economic data, making this a key vulnerability in the reasoning.",
    feedback: "Excellent! You identified the gap between objective economic improvement and voter perception.",
    hints: {
      strategic: "Look for unstated assumptions that connect the premises to the conclusion.",
      conceptual: "The argument moves from 'economy improves' to 'voters satisfied' - what's missing?",
      procedural: "The evidence shows satisfied voters support incumbents. The conclusion assumes economic improvement leads to satisfaction, but this isn't guaranteed.",
      bottomOut: "The flaw is assuming voters' perceptions will match objective economic indicators."
    }
  },
  {
    id: 'p2',
    question: "Five lawyers—F, G, H, J, and K—are scheduled to give presentations on consecutive days, Monday through Friday. The following conditions apply:\n• F presents earlier in the week than G\n• H presents on Wednesday\n• J presents immediately before or immediately after K\n\nWhich one of the following could be the order of presentations from Monday to Friday?",
    answer: "K, J, H, F, G",
    options: [
      "K, J, H, F, G",
      "F, J, H, K, G",
      "J, K, H, F, G",
      "F, G, H, J, K"
    ],
    renderAsPlain: true,
    explanation: "Testing the answer K-J-H-F-G:\n• K(Mon), J(Tue), H(Wed), F(Thu), G(Fri)\n• H is on Wednesday ✓\n• F(Thu) comes before G(Fri) ✓\n• K(Mon) and J(Tue) are consecutive ✓\nAll rules satisfied!",
    feedback: "Excellent logic game work! You carefully tested each constraint.",
    hints: {
      strategic: "Start with the most restrictive rule (H on Wednesday) and build around it.",
      conceptual: "With H fixed on Wednesday, you need to place J-K consecutively either before or after H.",
      procedural: "Try placing J-K on Mon-Tue or Thu-Fri, then check if F can come before G in the remaining spots.",
      bottomOut: "K on Monday, J on Tuesday, H on Wednesday, F on Thursday, G on Friday works."
    }
  },
  {
    id: 'p3',
    question: "Economist: Countries with higher minimum wages tend to have lower youth employment rates. This suggests that raising the minimum wage causes youth unemployment.\n\nWhich of the following, if true, most strengthens the economist's argument?",
    answer: "Countries that recently raised their minimum wage experienced a subsequent decline in youth employment, while countries that did not raise their minimum wage saw stable youth employment",
    options: [
      "Youth workers are generally less experienced and productivity than adult workers",
      "Many countries with high minimum wages also have strong worker protection laws",
      "Countries that recently raised their minimum wage experienced a subsequent decline in youth employment, while countries that did not raise their minimum wage saw stable youth employment",
      "Some countries with high youth unemployment do not have minimum wage laws"
    ],
    renderAsPlain: true,
    explanation: "The argument claims a causal relationship between minimum wage and youth unemployment. The best strengthener provides evidence of the temporal sequence (minimum wage increase followed by unemployment increase) and rules out alternative explanations through a comparison group.",
    feedback: "Outstanding! You identified how temporal evidence and control groups strengthen causal claims.",
    hints: {
      strategic: "To strengthen a causal claim, look for evidence that rules out alternative explanations.",
      conceptual: "The argument moves from correlation to causation. What would make that inference more justified?",
      procedural: "We need evidence that shows minimum wage changes preceded employment changes, and that countries without changes didn't see the effect.",
      bottomOut: "The answer showing temporal sequence with a control group most strengthens the argument."
    }
  }
];

const PracticePage: React.FC<PracticePageProps> = ({ skills, onUpdateSkill, onNavigateToAnalytics, onSelectSkill, adjustment, engagement, onSessionComplete, queuedSkillId, isDemoMode = false, onSimulateDiagnostic }) => {
  const [selectedWeek, setSelectedWeek] = useState(1);
  const [activeActivity, setActiveActivity] = useState<Activity | null>(null);
  const [showActivityLanding, setShowActivityLanding] = useState(false);
  const [showDiagnosticLanding, setShowDiagnosticLanding] = useState(false);
  const [isPracticing, setIsPracticing] = useState(false);
  const [sidebarDomain, setSidebarDomain] = useState<Domain>(Domain.LR1);
  const [plansByWeek, setPlansByWeek] = useState<Record<number, DayPlan[]>>({});

  // Drill Session State
  const [drillIndex, setDrillIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [hintStep, setHintStep] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [isSubmitted, setIsSubmitted] = useState(false);
  
  // Results Report State
  const [isLoadingReport, setIsLoadingReport] = useState(false);
  const [isShowingReport, setIsShowingReport] = useState(false);
  const [drillResults, setDrillResults] = useState<DrillResult[]>([]);

  useEffect(() => {
    if (!isDemoMode) {
      setShowDiagnosticLanding(false);
    }
  }, [isDemoMode]);

  const generateDefaultPlan = (week: number) => {
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    const startOfWeek = new Date();
    startOfWeek.setDate(new Date().getDate() - ((new Date().getDay() + 6) % 7));
    
    return days.map((day, i) => {
      const activities: Activity[] = [];
      const baseId = `w${week}-d${i}`;
      if (i === 0) {
        activities.push({ id: `${baseId}-1`, type: 'Lesson', title: 'Logic Fundamentals', subtitle: 'Mastering Conditional Reasoning', duration: '15 min', skills: [], completed: false, questionCount: 12 });
        activities.push({ id: `${baseId}-2`, type: 'Guided Practice', title: 'LR Focus Session', subtitle: 'Necessary Assumption Drills', duration: '25 min', skills: [], completed: false, questionCount: 15 });
        activities.push({ id: `${baseId}-3`, type: 'Practice Drill', title: 'Daily Warmup', subtitle: '10 Mixed LR Questions', duration: '10 min', skills: [], completed: false, questionCount: 10 });
      } else if (i === 1) {
        activities.push({ id: `${baseId}-1`, type: 'Lesson', title: 'Passage Structures', subtitle: 'Mapping Reading Comprehension', duration: '20 min', skills: [], completed: false, questionCount: 8 });
        activities.push({ id: `${baseId}-2`, type: 'Live Class', title: 'Strategy Live Class', subtitle: 'Flaw Questions with Experts', duration: '45 min', skills: [], completed: false });
      } else if (i === 2) {
        activities.push({ id: `${baseId}-1`, type: 'Practice Drill', title: 'Logic Games Sprint', subtitle: 'Basic Linear Ordering', duration: '20 min', skills: [], completed: false, questionCount: 15 });
        activities.push({ id: `${baseId}-2`, type: 'Live Class', title: 'Mastery Workshop', subtitle: 'Advanced Conditional Reasoning', duration: '60 min', skills: [], completed: false });
      } else if (i === 3) {
        activities.push({ id: `${baseId}-1`, type: 'Timed Section', title: 'Logical Reasoning', subtitle: 'Simulated 35-min Section', duration: '35 min', skills: [], completed: false, questionCount: 25 });
      } else if (i === 4) {
        activities.push({ id: `${baseId}-1`, type: 'Guided Practice', title: 'Review Drill', subtitle: 'Reinforcing High-Yield Concepts', duration: '25 min', skills: [], completed: false, questionCount: 18 });
      } else if (i === 5) {
        activities.push({ id: `${baseId}-1`, type: 'Timed Section', title: 'Full Logic Games Set', subtitle: '4 Games under pressure', duration: '35 min', skills: [], completed: false, questionCount: 23 });
      }
      return {
        dayName: day,
        date: new Date(startOfWeek.getTime() + i * 86400000),
        dayIdx: i,
        activities
      };
    });
  };

  useEffect(() => {
    if (!plansByWeek[selectedWeek] || isDemoMode) {
      setPlansByWeek(p => ({ ...p, [selectedWeek]: generateDefaultPlan(selectedWeek) }));
    }
  }, [selectedWeek, isDemoMode]);

  const sidebarSkills = useMemo(() => {
    if (sidebarDomain === Domain.LR1 || sidebarDomain === Domain.LR2) {
      return skills.filter(s => s.domain === Domain.LR1 || s.domain === Domain.LR2);
    }
    return skills.filter(s => s.domain === sidebarDomain);
  }, [skills, sidebarDomain]);

  const handleStartDrill = () => {
    setShowActivityLanding(false);
    setDrillIndex(0);
    setAttempts(0);
    setHintStep(0);
    setSelectedOption(null);
    setIsSubmitted(false);
    setIsShowingReport(false);
    setIsLoadingReport(false);
    setDrillResults([]);
  };

  const currentProblem = PROGRESSIVE_DRILL[drillIndex];
  const isCorrect = selectedOption === currentProblem?.answer;

  const handleSubmit = () => {
    if (!selectedOption) return;
    setIsSubmitted(true);
    setAttempts(prev => prev + 1);
  };

  const handleNext = () => {
    // Record current result
    const result: DrillResult = {
      id: currentProblem.id,
      question: currentProblem.question,
      userAnswer: selectedOption || 'Unanswered',
      correctAnswer: currentProblem.answer,
      isCorrect: selectedOption === currentProblem.answer,
      explanation: currentProblem.explanation
    };
    setDrillResults(prev => [...prev, result]);

    if (drillIndex < PROGRESSIVE_DRILL.length - 1) {
      setDrillIndex(prev => prev + 1);
      setSelectedOption(null);
      setHintStep(0);
      setAttempts(0);
      setIsSubmitted(false);
    } else {
      // Transition to report with a loading pause
      setIsLoadingReport(true);
      setTimeout(() => {
        setIsLoadingReport(false);
        setIsShowingReport(true);
      }, 1500);
    }
  };

  const accuracy = useMemo(() => {
    if (drillResults.length === 0) return 0;
    const correctCount = drillResults.filter(r => r.isCorrect).length;
    return Math.round((correctCount / drillResults.length) * 100);
  }, [drillResults]);

  if (isDemoMode && showDiagnosticLanding) {
    return <DiagnosticLanding onBack={() => setShowDiagnosticLanding(false)} onSimulate={() => onSimulateDiagnostic?.()} />;
  }

  // Activity View
  if (isPracticing && activeActivity) {
    if (showActivityLanding) {
      return (
        <div className="max-w-2xl mx-auto py-20 px-6 text-center animate-in fade-in zoom-in-95 duration-500">
          <div className="w-24 h-24 bg-slate-100 rounded-[2rem] flex items-center justify-center mx-auto mb-10 text-4xl">
             {activeActivity.type === 'Lesson' ? '📖' : activeActivity.type === 'Live Class' ? '🎥' : '🎯'}
          </div>
          <h2 className="text-4xl font-black mb-4 text-slate-900">{activeActivity.title}</h2>
          <p className="text-slate-500 text-lg mb-12 font-medium">{activeActivity.type === 'Live Class' ? activeActivity.subtitle : `${activeActivity.questionCount || PROGRESSIVE_DRILL.length} Questions`} • {activeActivity.duration}</p>
          <div className="space-y-4">
            {activeActivity.type !== 'Live Class' ? (
              <button onClick={handleStartDrill} className="w-full bg-slate-900 text-white px-12 py-6 rounded-[2rem] font-black uppercase tracking-widest shadow-xl hover:bg-slate-800 transition-all">Start Session</button>
            ) : (
              <div className="p-10 bg-slate-50 border-2 border-dashed border-slate-200 rounded-[3rem]">
                <p className="text-slate-400 font-black uppercase text-[11px] tracking-widest">Live Class Waiting Room</p>
                <p className="text-slate-900 font-bold mt-2">Starts Tomorrow at 4:00 PM</p>
              </div>
            )}
            <button onClick={() => setIsPracticing(false)} className="w-full text-slate-400 font-bold uppercase text-[10px] tracking-widest py-4">Go Back</button>
          </div>
        </div>
      );
    }

    if (isLoadingReport) {
      return (
        <div className="max-w-2xl mx-auto py-32 px-6 text-center animate-in fade-in duration-500">
          <div className="relative w-24 h-24 mx-auto mb-10">
            <div className="absolute inset-0 border-4 border-slate-100 rounded-full"></div>
            <div className="absolute inset-0 border-4 border-t-blue-500 rounded-full animate-spin"></div>
          </div>
          <h2 className="text-2xl font-black text-slate-900 mb-2">Analyzing Performance...</h2>
          <p className="text-slate-500 font-bold uppercase tracking-widest text-[10px]">Updating Mastery Estimates</p>
        </div>
      );
    }

    if (isShowingReport) {
      return (
        <div className="max-w-3xl mx-auto py-10 px-6 animate-in fade-in slide-in-from-bottom-8 duration-700">
          <div className="bg-slate-900 rounded-[3rem] p-12 text-white mb-10 shadow-2xl relative overflow-hidden">
            <div className="relative z-10 flex justify-between items-end">
              <div>
                <h2 className="text-slate-400 font-black uppercase tracking-[0.2em] text-[10px] mb-3">Session Completed</h2>
                <div className="text-6xl font-black tracking-tighter">{accuracy}%</div>
                <p className="text-emerald-400 font-bold text-sm mt-2">Accuracy Rate</p>
              </div>
              <div className="text-right">
                <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest mb-1">Time Invested</p>
                <p className="text-2xl font-black">15 min</p>
              </div>
            </div>
            {/* Background Decoration */}
            <div className="absolute top-0 right-0 p-8 opacity-10">
               <svg className="w-32 h-32" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"/></svg>
            </div>
          </div>

          <div className="space-y-6 mb-12">
            <h3 className="text-xl font-black text-slate-900 px-2">Problem Review</h3>
            {drillResults.map((result, idx) => (
              <div key={idx} className="bg-white rounded-[2.5rem] border border-slate-200 overflow-hidden shadow-sm">
                <div className="p-8 md:p-10">
                  <div className="flex justify-between items-center mb-6">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Problem {idx + 1}</span>
                    <span className={`px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${result.isCorrect ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'}`}>
                      {result.isCorrect ? 'Correct' : 'Incorrect'}
                    </span>
                  </div>
                  <p className="text-slate-800 font-medium leading-relaxed mb-8">{result.question}</p>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                    <div className="p-5 rounded-2xl bg-slate-50 border border-slate-100">
                      <span className="block text-[9px] font-black text-slate-400 uppercase mb-2">Your Answer</span>
                      <p className={`text-sm font-bold ${result.isCorrect ? 'text-emerald-700' : 'text-rose-700'}`}>{result.userAnswer}</p>
                    </div>
                    {!result.isCorrect && (
                      <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-100">
                        <span className="block text-[9px] font-black text-emerald-600 uppercase mb-2">Correct Answer</span>
                        <p className="text-sm font-bold text-emerald-700">{result.correctAnswer}</p>
                      </div>
                    )}
                  </div>

                  <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100">
                    <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3">Expert Explanation</h4>
                    <p className="text-xs text-slate-600 leading-relaxed font-medium">{result.explanation}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <button 
            onClick={() => {
              onSessionComplete(15);
              setIsPracticing(false);
              setIsShowingReport(false);
            }} 
            className="w-full bg-slate-900 text-white py-6 rounded-[2rem] font-black text-sm uppercase tracking-widest shadow-2xl hover:bg-slate-800 hover:scale-[1.02] active:scale-[0.98] transition-all"
          >
            Finish & Update Plan
          </button>
        </div>
      );
    }

    return (
      <div className="max-w-3xl mx-auto py-10 px-6 animate-in fade-in duration-500">
        <div className="mb-10 flex justify-between items-center">
          <div className="flex gap-2">
            {PROGRESSIVE_DRILL.map((_, i) => (
              <div key={i} className={`h-1.5 w-12 rounded-full transition-all ${i < drillIndex ? 'bg-slate-900' : (i === drillIndex ? 'bg-blue-500' : 'bg-slate-200')}`} />
            ))}
          </div>
          <button onClick={() => setIsPracticing(false)} className="text-[10px] font-black text-slate-400 uppercase tracking-widest hover:text-slate-900">Exit Drill</button>
        </div>

        <div className="bg-white rounded-[2.5rem] border border-slate-200 p-10 md:p-14 shadow-sm mb-10">
          <div className="mb-10">
            <h3 className="text-[10px] font-black text-blue-600 uppercase tracking-widest mb-4">Problem {drillIndex + 1} of {PROGRESSIVE_DRILL.length}</h3>
            <div className="text-lg text-slate-800 font-medium leading-relaxed whitespace-pre-wrap">
              {currentProblem.question}
            </div>
          </div>

          <div className="space-y-3 mb-12">
            {currentProblem.options?.map((opt, i) => {
              const char = String.fromCharCode(65 + i);
              const isSelected = selectedOption === opt;
              // showResult colors (emerald/rose) only reveal if correct or on final attempt
              const showResultColors = isSubmitted && (isCorrect || attempts >= 2);
              const isOptionCorrect = opt === currentProblem.answer;

              return (
                <button
                  key={i}
                  disabled={isSubmitted && (isCorrect || attempts >= 2)}
                  onClick={() => {
                    setSelectedOption(opt);
                    // Reset submitted state when user changes answer during first failed attempt to re-enable submit
                    if (isSubmitted && !isCorrect && attempts === 1) {
                      setIsSubmitted(false);
                    }
                  }}
                  className={`w-full text-left p-6 rounded-2xl border-2 transition-all flex items-start gap-4 ${
                    isSelected ? 'border-slate-900 bg-slate-50' : 'border-slate-100 hover:border-slate-200'
                  } ${showResultColors && isOptionCorrect ? 'border-emerald-500 bg-emerald-50' : ''} ${showResultColors && !isOptionCorrect && isSelected ? 'border-rose-500 bg-rose-50' : ''}`}
                >
                  <span className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-sm shrink-0 transition-colors ${isSelected ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-500'}`}>
                    {char}
                  </span>
                  <span className={`text-sm font-bold ${isSelected ? 'text-slate-900' : 'text-slate-700'}`}>{opt}</span>
                </button>
              );
            })}
          </div>

          {isSubmitted && !isCorrect && attempts < 2 && (
             <div className="mb-12 animate-in slide-in-from-top-4 duration-300">
                <div className="bg-white text-rose-600 p-5 rounded-2xl border border-rose-100 font-bold text-sm mb-6 flex items-center gap-3">
                   <div className="w-2.5 h-2.5 rounded-full bg-rose-500 animate-pulse" /> Not quite right. Review the hints and try again.
                </div>
                
                <div className="bg-amber-50 rounded-2xl p-6 border border-amber-100">
                  <div className="flex justify-between items-center mb-4">
                    <h4 className="text-[10px] font-black text-amber-700 uppercase tracking-widest">Hints Revealed: ({hintStep}/4)</h4>
                    {hintStep < 4 && (
                      <button 
                        onClick={() => setHintStep(prev => prev + 1)}
                        className="text-[10px] font-black text-amber-900 bg-white px-4 py-2 rounded-lg border border-amber-200 hover:bg-amber-100 transition-colors"
                      >
                        Show Next Hint
                      </button>
                    )}
                  </div>
                  <div className="space-y-3">
                    {hintStep >= 1 && <p className="text-[12px] text-amber-800 font-medium bg-white/50 p-3 rounded-lg"><span className="font-black mr-2">1:</span> {currentProblem.hints.strategic}</p>}
                    {hintStep >= 2 && <p className="text-[12px] text-amber-800 font-medium bg-white/50 p-3 rounded-lg"><span className="font-black mr-2">2:</span> {currentProblem.hints.conceptual}</p>}
                    {hintStep >= 3 && <p className="text-[12px] text-amber-800 font-medium bg-white/50 p-3 rounded-lg"><span className="font-black mr-2">3:</span> {currentProblem.hints.procedural}</p>}
                    {hintStep >= 4 && <p className="text-[12px] text-amber-800 font-bold bg-white/50 p-3 rounded-lg"><span className="font-black mr-2">4:</span> {currentProblem.hints.bottomOut}</p>}
                  </div>
                </div>
             </div>
          )}

          {(isCorrect || attempts >= 2) && isSubmitted && (
            <div className="animate-in slide-in-from-top-4 duration-500">
              <div className={`p-6 rounded-2xl mb-8 ${isCorrect ? 'bg-emerald-50 border border-emerald-100 text-emerald-800' : 'bg-slate-50 border border-slate-100 text-slate-800'}`}>
                <h4 className="font-black text-sm uppercase tracking-widest mb-3">{isCorrect ? 'Correct!' : 'Review Explanation'}</h4>
                <p className="text-sm font-medium leading-relaxed italic mb-4">{isCorrect ? currentProblem.feedback : "Not quite. Here's why the answer is correct:"}</p>
                <div className="text-sm font-medium leading-relaxed p-4 bg-white/60 rounded-xl border border-white/40">
                  {currentProblem.explanation}
                </div>
              </div>
              <button onClick={handleNext} className="w-full bg-slate-900 text-white py-5 rounded-2xl font-black text-sm uppercase tracking-widest shadow-xl flex items-center justify-center gap-3">
                {drillIndex < PROGRESSIVE_DRILL.length - 1 ? 'Next Problem' : 'Finish Session'}
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M14 5l7 7-7 7" /></svg>
              </button>
            </div>
          )}

          {(!isSubmitted || (!isCorrect && attempts < 2)) && (
            <button 
              onClick={handleSubmit}
              disabled={!selectedOption || (isSubmitted && attempts === 1)}
              className={`w-full py-5 rounded-2xl font-black text-sm uppercase tracking-widest transition-all ${selectedOption && !(isSubmitted && attempts === 1) ? 'bg-slate-900 text-white shadow-xl hover:scale-[1.02]' : 'bg-slate-100 text-slate-400 cursor-not-allowed'}`}
            >
              Submit Answer
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col lg:flex-row gap-10 min-h-screen pb-20 animate-in fade-in duration-500">
      <aside className="lg:w-[240px] shrink-0">
        <h3 className="text-2xl font-black text-slate-900 mb-6 px-4">LSAT Path</h3>
        <nav className="space-y-1">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(wk => (
            <button 
              key={wk} 
              onClick={() => setSelectedWeek(wk)} 
              className={`w-full text-left px-4 py-3 rounded-xl text-sm font-bold transition-all ${selectedWeek === wk ? 'bg-slate-900 text-white shadow-lg' : 'text-slate-500 hover:bg-slate-100'}`}
            >
              Week {wk}
            </button>
          ))}
        </nav>
      </aside>
      
      <main className="flex-1">
        {isDemoMode ? (
          <div className="bg-white rounded-[4rem] border border-slate-200 p-16 md:p-24 text-center shadow-xl animate-in fade-in slide-in-from-bottom-8 duration-700">
            <div className="w-20 h-20 bg-slate-50 rounded-[2rem] flex items-center justify-center mx-auto mb-10 text-3xl">🧩</div>
            <h2 className="text-4xl font-black text-slate-900 mb-6 tracking-tight">Your Personalized Path Starts Here</h2>
            <p className="text-slate-500 text-lg mb-12 font-medium max-w-md mx-auto leading-relaxed">Complete a diagnostic to let our adaptive engine map your strengths and gaps.</p>
            <button onClick={() => setShowDiagnosticLanding(true)} className="bg-slate-900 text-white px-12 py-6 rounded-[2.5rem] font-black uppercase tracking-widest shadow-2xl hover:scale-105 transition-all active:scale-95">Take Diagnostic</button>
          </div>
        ) : (
          <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
            {(plansByWeek[selectedWeek] || []).map(day => (
              <section key={day.dayName} className="bg-white border border-slate-100 rounded-[2.5rem] p-8 md:p-10 shadow-sm">
                <div className="flex justify-between items-center mb-8">
                   <h2 className="text-xl font-black text-slate-900">{day.dayName}</h2>
                   <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                     {day.date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                   </span>
                </div>
                <div className="space-y-4">
                  {day.activities.length ? day.activities.map(a => {
                    const isLiveClass = a.type === 'Live Class';
                    return (
                      <div 
                        key={a.id} 
                        onClick={() => { setActiveActivity(a); setShowActivityLanding(true); setIsPracticing(true); }} 
                        className={`group p-6 rounded-[2rem] border flex justify-between items-center cursor-pointer transition-all hover:shadow-lg ${isLiveClass ? 'bg-purple-50/40 border-purple-100 hover:border-purple-300 hover:bg-white' : 'bg-slate-50 border-transparent hover:border-slate-200 hover:bg-white'}`}
                      >
                         <div className="flex items-center gap-6">
                            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xl bg-white shadow-sm border ${isLiveClass ? 'border-purple-200 text-purple-600' : 'border-slate-100'}`}>
                               {a.type === 'Lesson' ? '📖' : a.type === 'Live Class' ? '🎥' : a.type === 'Timed Section' ? '⏲️' : '🎯'}
                            </div>
                            <div>
                               <h4 className={`font-bold transition-colors ${isLiveClass ? 'text-purple-900 group-hover:text-purple-700' : 'text-slate-900 group-hover:text-blue-600'}`}>{a.title}</h4>
                               <p className="text-[11px] text-slate-500 font-medium mt-0.5"><span className={`uppercase font-black text-[9px] mr-2 tracking-widest ${isLiveClass ? 'text-purple-400' : 'text-slate-400'}`}>{a.type}</span> • {(!isLiveClass && a.questionCount) ? `${a.questionCount} Questions` : a.subtitle}</p>
                            </div>
                         </div>
                         <div className="flex items-center gap-6">
                            <span className={`hidden md:block text-[10px] font-bold uppercase tracking-widest ${isLiveClass ? 'text-purple-400' : 'text-slate-400'}`}>{a.duration}</span>
                            {!isLiveClass ? (
                               <span className="text-[10px] font-black uppercase bg-slate-900 text-white px-6 py-2.5 rounded-xl shadow-md group-hover:scale-110 transition-transform">Start</span>
                            ) : (
                               <span className="text-[9px] font-black uppercase bg-purple-700 text-white border-2 border-purple-800 px-5 py-2.5 rounded-xl shadow-md group-hover:bg-purple-800 transition-all">Live Class starts in 1 day</span>
                            )}
                         </div>
                      </div>
                    );
                  }) : (
                    <div className="text-center py-12 text-slate-300 font-black uppercase text-[10px] tracking-[0.2em] border-2 border-dashed border-slate-100 rounded-[2rem]">
                      Rest & Recovery Day
                    </div>
                  )}
                </div>
              </section>
            ))}
          </div>
        )}
      </main>
      
      <aside className="lg:w-[340px] shrink-0">
        <div className="bg-white rounded-[2.5rem] border border-slate-200 p-8 shadow-sm sticky top-24">
          <h3 className="text-[10px] font-black text-slate-600 uppercase tracking-widest mb-6">Mastery by Domain</h3>
          <div className="flex flex-wrap gap-1 p-1 bg-slate-100 rounded-2xl mb-8">
            {[Domain.LR1, Domain.RC].map(dom => (
              <button 
                key={dom} 
                onClick={() => setSidebarDomain(dom)} 
                className={`flex-1 py-2.5 rounded-xl text-[12px] font-black transition-all ${sidebarDomain === dom || (dom === Domain.LR1 && sidebarDomain === Domain.LR2) ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'}`}
              >
                {dom === Domain.LR1 ? 'Logical Reasoning' : 'Reading Comp'}
              </button>
            ))}
          </div>
          <div className="space-y-2 max-h-[500px] overflow-y-auto pr-2 custom-scrollbar">
            {sidebarSkills.map(skill => (
              <div 
                key={skill.id} 
                onClick={() => onSelectSkill(skill.id)} 
                className="p-4 bg-slate-50 rounded-[1.5rem] flex items-center gap-4 cursor-pointer hover:bg-white border border-transparent hover:border-slate-200 transition-all group"
              >
                 <div className={`w-2 h-2 rounded-full shrink-0 ${skill.status === SkillStatus.MASTERED ? 'bg-emerald-500' : (skill.status === SkillStatus.LEARNING ? 'bg-amber-400' : 'bg-slate-300')}`} />
                 <div className="overflow-hidden">
                   <p className="text-[12px] font-bold text-slate-800 truncate group-hover:text-slate-900">{skill.name}</p>
                   <div className="w-full bg-slate-200 h-1 mt-1.5 rounded-full overflow-hidden">
                      <div className={`h-full ${skill.status === SkillStatus.MASTERED ? 'bg-emerald-500' : (skill.status === SkillStatus.LEARNING ? 'bg-amber-400' : 'bg-slate-300')}`} style={{ width: `${skill.pMastery * 100}%` }} />
                   </div>
                 </div>
              </div>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
};

export default PracticePage;


import React, { useState, useMemo } from 'react';
import { Skill, SkillStatus, MasterySummary, EngagementStats, TestResult, Domain } from '../types';
import SkillTrajectory from './SkillTrajectory';

export type ProgressTab = 'Overview' | 'Skills';

interface ProgressPageProps {
  skills: Skill[];
  stats: MasterySummary;
  engagement: EngagementStats;
  pastTests: TestResult[];
  onSelectSkill: (skillId: string) => void;
  initialTab?: ProgressTab;
}

const ScoreChart: React.FC<{ 
  data: number[]; 
  color?: string; 
  height?: number; 
  target?: number;
  id?: string;
  isOverall?: boolean;
  showAsAccuracy?: boolean;
}> = ({ 
  data, 
  color = "#60A5FA", 
  height = 128, 
  target,
  id = "chart",
  isOverall = false,
  showAsAccuracy = false
}) => {
  const floor = 120;
  const ceiling = 180;
  
  const getAccuracy = (score: number) => Math.round(((score - 120) / 60) * 100);

  const { min, max } = useMemo(() => {
    if (data.length === 0) return { min: floor, max: ceiling };
    const allValues = target !== undefined ? [...data, target] : data;
    const dataMin = Math.min(...allValues);
    const dataMax = Math.max(...allValues);
    let range = dataMax - dataMin;
    if (range < 5) range = 10;
    const padding = range * 0.25;
    return { min: Math.max(floor, dataMin - padding), max: Math.min(ceiling, dataMax + padding) };
  }, [data, target]);

  const points = useMemo(() => {
    if (data.length === 0) return [];
    if (data.length === 1) return [{ x: 50, y: 100 - ((data[0] - min) / (max - min || 1)) * 100, value: data[0] }];
    return data.map((val, i) => ({
      x: (i / (data.length - 1)) * 100,
      y: 100 - ((val - min) / (max - min || 1)) * 100,
      value: val
    }));
  }, [data, min, max]);

  const linePath = useMemo(() => {
    if (points.length < 2) return "";
    let d = `M ${points[0].x},${points[0].y}`;
    for (let i = 0; i < points.length - 1; i++) {
      const curr = points[i];
      const next = points[i+1];
      const cp1x = curr.x + (next.x - curr.x) * 0.4;
      const cp2x = next.x - (next.x - curr.x) * 0.4;
      d += ` C ${cp1x},${curr.y} ${cp2x},${next.y} ${next.x},${next.y}`;
    }
    return d;
  }, [points]);

  const areaPath = useMemo(() => linePath ? `${linePath} L 100,100 L 0,100 Z` : "", [linePath]);
  const targetY = target !== undefined ? 100 - ((target - min) / (max - min || 1)) * 100 : null;

  return (
    <div className="relative w-full" style={{ height }}>
      <svg className="absolute inset-0 w-full h-full overflow-visible" viewBox="0 0 100 100" preserveAspectRatio="none">
        <defs>
          <linearGradient id={`grad-${id}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={color} stopOpacity="0.08" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        {targetY !== null && targetY >= 0 && targetY <= 100 && (
          <line x1="0" y1={targetY} x2="100" y2={targetY} stroke="rgba(255,255,255,0.15)" strokeDasharray="1,1" strokeWidth="0.3" />
        )}
        <path d={areaPath} fill={`url(#grad-${id})`} />
        <path d={linePath} fill="none" stroke={color} strokeWidth={isOverall ? 2.5 : 1.5} strokeLinecap="round" strokeLinejoin="round" className="transition-all duration-300" />
      </svg>
      <div className="absolute inset-0 pointer-events-none">
        {points.map((p, i) => (
          <div key={i} className="group pointer-events-auto absolute" style={{ left: `${p.x}%`, top: `${p.y}%`, transform: 'translate(-50%, -50%)' }}>
            <div className={`rounded-full border-2 border-white shadow-sm transition-transform duration-200 group-hover:scale-[1.4] ${isOverall ? 'w-5 h-5' : 'w-4 h-4'}`} style={{ backgroundColor: color }} />
            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-3 px-2 py-1 bg-slate-900 text-white text-[10px] font-black rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap shadow-xl z-10">
              {showAsAccuracy ? `${getAccuracy(p.value)}%` : p.value}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const ProgressPage: React.FC<ProgressPageProps> = ({ skills, stats, engagement, pastTests, onSelectSkill, initialTab }) => {
  const [activeTab, setActiveTab] = useState<ProgressTab>(initialTab || 'Overview');
  const [activeSkillCategory, setActiveSkillCategory] = useState<SkillStatus>(SkillStatus.LEARNING);
  const [activeDomain, setActiveDomain] = useState<Domain>(Domain.LR1);

  const filteredSkills = useMemo(() => {
    // Group LR1 and LR2 together for "Logical Reasoning"
    if (activeDomain === Domain.LR1 || activeDomain === Domain.LR2) {
      return skills.filter(s => s.domain === Domain.LR1 || s.domain === Domain.LR2);
    }
    return skills.filter(s => s.domain === activeDomain);
  }, [skills, activeDomain]);

  const domainLearningSkills = useMemo(() => filteredSkills.filter(s => s.status === SkillStatus.LEARNING), [filteredSkills]);
  const domainMasteredSkills = useMemo(() => filteredSkills.filter(s => s.status === SkillStatus.MASTERED), [filteredSkills]);
  const domainLockedSkills = useMemo(() => filteredSkills.filter(s => s.status === SkillStatus.NOT_READY), [filteredSkills]);

  const baselineTest = useMemo(() => [...pastTests].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())[0], [pastTests]);

  const getPredictedForDomain = (dom: Domain, baseline: number) => {
    const s = skills.filter(sk => sk.domain === dom);
    const avgM = s.length > 0 ? s.reduce((acc, sk) => acc + sk.pMastery, 0) / s.length : 0;
    return Math.max(120 + Math.round(avgM * 60), baseline + 2);
  };

  const lr1Predicted = getPredictedForDomain(Domain.LR1, baselineTest?.lr1Score || 150);
  const lr2Predicted = getPredictedForDomain(Domain.LR2, baselineTest?.lr2Score || 150);
  const lgPredicted = getPredictedForDomain(Domain.LG, baselineTest?.lgScore || 150);
  const rcPredicted = getPredictedForDomain(Domain.RC, baselineTest?.rcScore || 150);

  // For overall score, we only average the scored sections (LR1, LR2, RC)
  const overallPredictedScore = Math.round((lr1Predicted + lr2Predicted + rcPredicted) / 3);
  const targetScoreOverall = Math.min(180, overallPredictedScore + 10);

  const scoreTrendOverall = useMemo(() => {
    const historical = [...pastTests].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()).map(t => t.totalScore);
    return historical.length ? [...historical, overallPredictedScore] : [150, overallPredictedScore];
  }, [pastTests, overallPredictedScore]);

  const domainStats = useMemo(() => ({ total: filteredSkills.length, mastered: domainMasteredSkills.length, learning: domainLearningSkills.length, locked: domainLockedSkills.length }), [filteredSkills, domainMasteredSkills, domainLearningSkills, domainLockedSkills]);

  // Helper to convert scaled score to % accuracy
  const getAccuracy = (score: number) => Math.round(((score - 120) / 60) * 100);

  // Helper to convert scaled score to raw score for display (simulated totals for LSAT)
  const getRawScoreDisplay = (score: number, label: string) => {
    const max = (label === 'LG' || label === 'Exp') ? 23 : (label === 'RC' ? 27 : 25);
    const raw = Math.round(((score - 120) / 60) * max);
    return `${raw}/${max}`;
  };

  return (
    <div className="flex flex-col gap-8 animate-in fade-in duration-500 pb-20">
      <div className="flex items-center gap-1 bg-slate-100 p-1.5 rounded-2xl self-start mb-2">
        {(['Overview', 'Skills'] as ProgressTab[]).map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)} className={`px-6 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${activeTab === tab ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}>{tab}</button>
        ))}
      </div>

      {activeTab === 'Overview' && (
        <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="bg-[#0f172a] rounded-[2.5rem] p-10 text-white flex flex-col shadow-2xl relative overflow-hidden">
             <div className="absolute top-10 right-10 text-right">
                <h3 className="text-white/40 text-[10px] font-black uppercase tracking-[0.2em] mb-2">Overall Predicted LSAT</h3>
                <div className="text-7xl font-black text-white leading-none">{overallPredictedScore}</div>
                <div className="mt-4 inline-flex items-center gap-2 px-3 py-1 bg-white/10 text-emerald-400 rounded-full text-[10px] font-black uppercase tracking-widest border border-white/5">Target: {targetScoreOverall}</div>
             </div>
             <div className="max-w-2xl">
                <h3 className="text-white/60 text-xs font-black uppercase tracking-widest mb-10">Scaled Performance Index</h3>
                <ScoreChart id="main-trend-large" data={scoreTrendOverall} color="#60A5FA" height={220} target={targetScoreOverall} isOverall={true} />
                <div className="mt-8 flex justify-between text-[10px] font-black uppercase tracking-widest text-slate-500">
                  <span>Initial Baseline</span>
                  <span>Latest Diagnostic</span>
                  <span>Projected Potential</span>
                </div>
             </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[
              { 
                title: 'Logical Reasoning', 
                score: Math.round((lr1Predicted + lr2Predicted) / 2), 
                color: '#F59E0B', 
                history: [...pastTests.map(t => Math.round((t.lr1Score + t.lr2Score) / 2)), Math.round((lr1Predicted + lr2Predicted) / 2)] 
              },
              { 
                title: 'Reading Comp', 
                score: rcPredicted, 
                color: '#3B82F6', 
                history: [...pastTests.map(t => t.rcScore), rcPredicted] 
              },
            ].map(sect => (
              <div key={sect.title} className="bg-white rounded-[2.5rem] p-8 border border-slate-200 shadow-lg flex flex-col justify-between min-h-[220px]">
                <div>
                  <h3 className="text-slate-500 text-[10px] font-black uppercase tracking-widest mb-1">{sect.title}</h3>
                  <div className="text-4xl font-black text-slate-900 mb-6 flex items-baseline gap-2">
                    {getAccuracy(sect.score)}%
                    <span className="text-sm text-slate-400 font-bold uppercase">Accuracy</span>
                  </div>
                  <ScoreChart 
                    id={`sect-${sect.title.replace(/\s+/g, '')}`} 
                    data={sect.history} 
                    color={sect.color} 
                    height={60} 
                    showAsAccuracy={true}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-6">
            <h3 className="text-2xl font-black text-slate-900 tracking-tight">Diagnostic History</h3>
            <div className="grid grid-cols-1 gap-4">
              {[...pastTests].reverse().map(test => (
                <div key={test.id} className="bg-white rounded-3xl border border-slate-200 p-8 flex flex-col md:flex-row justify-between items-center gap-8 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex items-center gap-6 shrink-0">
                    <div className="w-16 h-16 bg-slate-900 text-white rounded-2xl flex flex-col items-center justify-center">
                       <span className="text-[8px] font-black uppercase opacity-60 leading-none mb-1">{new Date(test.date).toLocaleString('default', { month: 'short' })}</span>
                       <span className="text-xl font-bold leading-none">{new Date(test.date).getDate()}</span>
                    </div>
                    <div>
                      <h4 className="text-xl font-black text-slate-900">Practice Test {test.id.split('-')[1]}</h4>
                      <p className="text-xs font-bold text-slate-600 uppercase tracking-widest mt-1">Verified • {new Date(test.date).getFullYear()}</p>
                    </div>
                  </div>
                  
                  <div className="flex-1 grid grid-cols-4 gap-4 px-10">
                     {[
                       { label: 'LR1', val: test.lr1Score },
                       { label: 'LR2', val: test.lr2Score },
                       { label: 'Exp', val: test.lgScore },
                       { label: 'RC', val: test.rcScore }
                     ].map(s => {
                       const isExp = s.label === 'Exp';
                       return (
                         <div key={s.label} className={`text-center ${isExp ? 'opacity-40' : ''}`}>
                           <span className="block text-[9px] font-black text-slate-400 uppercase mb-1">{s.label}</span>
                           <span className={`text-lg font-black ${isExp ? 'text-slate-500' : 'text-slate-700'}`}>
                             {getRawScoreDisplay(s.val, s.label)}
                           </span>
                         </div>
                       );
                     })}
                  </div>

                  <div className="flex items-center gap-10 shrink-0">
                    <div className="text-center">
                       <span className="block text-[10px] font-black text-slate-600 uppercase mb-1">Composite</span>
                       <span className="text-3xl font-black text-slate-900">{test.totalScore}</span>
                    </div>
                    <button className="bg-white border-2 border-slate-900 text-slate-900 font-bold px-8 py-3 rounded-xl hover:bg-slate-900 hover:text-white transition-all">Report</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'Skills' && (
        <div className="flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <SkillTrajectory stats={domainStats} activeZone={activeSkillCategory} onZoneClick={setActiveSkillCategory} startingScore={baselineTest?.totalScore || 150} projectedScore={overallPredictedScore} activeDomain={activeDomain} onDomainChange={setActiveDomain} />
          <div className="min-h-[400px]">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {activeSkillCategory === SkillStatus.LEARNING && domainLearningSkills.map(skill => (
                <div key={skill.id} onClick={() => onSelectSkill(skill.id)} className="p-5 bg-white rounded-2xl border border-slate-200 flex items-center justify-between cursor-pointer hover:border-amber-400 hover:shadow-lg transition-all group">
                  <div className="flex items-center gap-3 overflow-hidden">
                    <div className="w-2.5 h-2.5 rounded-full bg-amber-500 shrink-0" />
                    <p className="font-bold text-slate-800 text-sm truncate group-hover:text-amber-700 transition-colors">{skill.name}</p>
                  </div>
                  <span className="text-[10px] font-black uppercase text-amber-700 ml-2">{Math.round(skill.pMastery * 100)}%</span>
                </div>
              ))}
              {activeSkillCategory === SkillStatus.MASTERED && domainMasteredSkills.map(skill => (
                <div key={skill.id} onClick={() => onSelectSkill(skill.id)} className="p-5 bg-white rounded-2xl border border-slate-200 flex items-center justify-between cursor-pointer hover:border-green-400 hover:shadow-lg transition-all group">
                  <div className="flex items-center gap-3 overflow-hidden">
                    <div className="w-2.5 h-2.5 rounded-full bg-green-600 shrink-0" />
                    <p className="font-bold text-slate-800 text-sm truncate group-hover:text-green-700 transition-colors">{skill.name}</p>
                  </div>
                  <span className="text-[10px] font-black uppercase text-green-700 ml-2">100%</span>
                </div>
              ))}
              {activeSkillCategory === SkillStatus.NOT_READY && domainLockedSkills.map(skill => (
                <div key={skill.id} onClick={() => onSelectSkill(skill.id)} className="p-5 bg-white rounded-2xl border border-slate-200 flex items-center justify-between cursor-pointer hover:border-slate-500 hover:shadow-lg transition-all group">
                  <div className="flex items-center gap-3 overflow-hidden">
                    <div className="w-2.5 h-2.5 rounded-full bg-slate-400 shrink-0" />
                    <p className="font-bold text-slate-700 text-sm truncate">{skill.name}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProgressPage;

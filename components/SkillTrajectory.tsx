import React, { useState } from 'react';
import { SkillStatus, MasterySummary, Domain } from '../types';

interface SkillTrajectoryProps {
  stats: MasterySummary;
  activeZone: SkillStatus | null;
  onZoneClick: (zone: SkillStatus) => void;
  startingScore: number;
  projectedScore: number;
  activeDomain: Domain;
  onDomainChange: (domain: Domain) => void;
}

const SkillTrajectory: React.FC<SkillTrajectoryProps> = ({ 
  stats, 
  activeZone, 
  onZoneClick, 
  startingScore, 
  projectedScore,
  activeDomain,
  onDomainChange
}) => {
  const [hoveredZone, setHoveredZone] = useState<SkillStatus | null>(null);
  const effectiveActiveZone = hoveredZone || activeZone;
  const totalSkills = stats.total || 1;
  const masteredPct = (stats.mastered / totalSkills) * 100;
  const learningPct = (stats.learning / totalSkills) * 100;
  const lockedPct = (stats.locked / totalSkills) * 100;

  return (
    <div className="w-full pb-4" id="tutorial-bullseye">
      <div className="bg-white rounded-[2.5rem] p-6 md:p-10 border border-slate-200 shadow-sm relative overflow-hidden">
        {/* Domain Selector - Consolidated to only LR and RC */}
        <div className="flex justify-center mb-12">
          <div className="inline-flex p-1 bg-slate-100 rounded-2xl border border-slate-200 gap-1">
            {[Domain.LR1, Domain.RC].map(dom => (
              <button
                key={dom}
                onClick={() => onDomainChange(dom)}
                className={`px-8 py-2.5 rounded-xl text-[12px] font-black uppercase tracking-widest transition-all ${
                  (dom === Domain.LR1 && (activeDomain === Domain.LR1 || activeDomain === Domain.LR2)) || 
                  (dom === Domain.RC && activeDomain === Domain.RC)
                    ? 'bg-white text-slate-900 shadow-sm' 
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {dom === Domain.LR1 ? 'Logical Reasoning' : 'Reading Comp'}
              </button>
            ))}
          </div>
        </div>

        <div className="relative flex items-center justify-between gap-8 md:gap-16 mb-8">
          <div className="flex flex-col cursor-pointer shrink-0 transition-all duration-300 hover:scale-105" onClick={() => onZoneClick(SkillStatus.MASTERED)}>
            <span className="text-slate-600 text-[10px] font-black uppercase tracking-widest mb-1">Baseline</span>
            <span className="text-5xl md:text-7xl font-black tracking-tighter text-slate-900">{startingScore}</span>
          </div>
          <div className="flex-1 flex flex-col justify-center gap-3">
             <div className="flex h-6 w-full bg-slate-100 rounded-full items-center overflow-hidden border border-slate-200">
                <div className="h-full bg-green-500 transition-all duration-700 cursor-pointer" style={{ width: `${masteredPct}%` }} onMouseEnter={() => setHoveredZone(SkillStatus.MASTERED)} onMouseLeave={() => setHoveredZone(null)} onClick={() => onZoneClick(SkillStatus.MASTERED)} />
                <div className="h-full bg-amber-400 transition-all duration-700 cursor-pointer" style={{ width: `${learningPct}%` }} onMouseEnter={() => setHoveredZone(SkillStatus.LEARNING)} onMouseLeave={() => setHoveredZone(null)} onClick={() => onZoneClick(SkillStatus.LEARNING)} />
                <div className="h-full bg-slate-400 transition-all duration-700 cursor-pointer" style={{ width: `${lockedPct}%` }} onMouseEnter={() => setHoveredZone(SkillStatus.NOT_READY)} onMouseLeave={() => setHoveredZone(null)} onClick={() => onZoneClick(SkillStatus.NOT_READY)} />
             </div>
          </div>
          <div className="flex flex-col items-end cursor-pointer shrink-0 transition-all duration-300 hover:scale-105" onClick={() => onZoneClick(SkillStatus.NOT_READY)}>
            <span className="text-slate-600 text-[10px] font-black uppercase tracking-widest mb-1">Projected</span>
            <span className="text-5xl md:text-7xl font-black tracking-tighter text-slate-900">{projectedScore}</span>
          </div>
        </div>

        <div className="flex justify-center">
          <div className="bg-slate-100 p-1 rounded-2xl flex w-full max-w-2xl">
            {(['MASTERED', 'LEARNING', 'NOT_READY'] as SkillStatus[]).map(zone => (
              <button key={zone} onMouseEnter={() => setHoveredZone(zone)} onMouseLeave={() => setHoveredZone(null)} onClick={() => onZoneClick(zone)} className={`flex-1 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 ${effectiveActiveZone === zone ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}>
                <div className={`w-2 h-2 rounded-full ${zone === SkillStatus.MASTERED ? 'bg-green-500' : zone === SkillStatus.LEARNING ? 'bg-amber-400' : 'bg-slate-400'}`} />
                {zone === SkillStatus.MASTERED ? 'Mastered' : zone === SkillStatus.LEARNING ? 'Learning' : 'Not Ready'} ({zone === SkillStatus.MASTERED ? stats.mastered : zone === SkillStatus.LEARNING ? stats.learning : stats.locked})
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SkillTrajectory;
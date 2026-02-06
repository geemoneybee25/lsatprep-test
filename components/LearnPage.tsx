
import React, { useState, useMemo } from 'react';
import { Skill, Domain } from '../types';

interface LearnPageProps {
  skills: Skill[];
  onTabChange: (tab: 'Study Plan') => void;
  onSelectPracticeSkill: (skillId: string) => void;
  activeLessonId: string | null;
  setActiveLessonId: (id: string | null) => void;
  bookmarkedIds: Set<string>;
  onToggleBookmark: (id: string) => void;
}

type FilterType = 'All' | 'Saved' | 'Logical Reasoning' | 'Reading Comp';

const LearnPage: React.FC<LearnPageProps> = ({ 
  skills, 
  onTabChange, 
  activeLessonId, 
  setActiveLessonId,
  bookmarkedIds,
  onToggleBookmark
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [activeFilter, setActiveFilter] = useState<FilterType>('All');

  const filteredSkills = useMemo(() => {
    return skills.filter(skill => {
      const matchesSearch = skill.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            skill.category.toLowerCase().includes(searchTerm.toLowerCase());
      let matchesFilter = true;
      
      if (activeFilter === 'Saved') {
        matchesFilter = bookmarkedIds.has(skill.id);
      } else if (activeFilter === 'Logical Reasoning') {
        matchesFilter = skill.domain === Domain.LR1 || skill.domain === Domain.LR2;
      } else if (activeFilter === 'Reading Comp') {
        matchesFilter = skill.domain === Domain.RC;
      } else if (activeFilter === 'All') {
        matchesFilter = true;
      }
      
      return matchesSearch && matchesFilter;
    });
  }, [skills, searchTerm, activeFilter, bookmarkedIds]);

  const filterTabs: { label: string; value: FilterType }[] = [
    { label: 'All', value: 'All' },
    { label: 'Logical Reasoning', value: 'Logical Reasoning' },
    { label: 'Reading Comp', value: 'Reading Comp' },
    { label: 'Saved', value: 'Saved' }
  ];

  return (
    <div className="max-w-6xl mx-auto py-8 animate-in fade-in duration-700">
      <div className="mb-12">
        <h1 className="text-4xl font-black text-slate-900 tracking-tight mb-3">Content Library</h1>
        <p className="text-slate-700 font-medium text-lg max-w-2xl">Adaptive LSAT curriculum built to master reasoning and logic.</p>
      </div>

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 mb-16 pb-4 border-b border-slate-200/60">
        <div className="flex flex-wrap items-center gap-2">
          {filterTabs.map((tab) => (
            <button key={tab.value} onClick={() => setActiveFilter(tab.value)} className={`px-5 py-2.5 rounded-xl text-[11px] font-black uppercase tracking-widest transition-all ${activeFilter === tab.value ? 'bg-slate-900 text-white shadow-xl' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'}`}>{tab.label}</button>
          ))}
        </div>
        <div className="relative w-full sm:w-80">
          <input type="text" placeholder="Search library..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full bg-white border-2 border-slate-200 rounded-2xl pl-4 pr-4 py-3 text-sm font-bold text-slate-900 focus:outline-none focus:border-slate-900 shadow-sm" />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {filteredSkills.map((skill) => (
          <div key={skill.id} className="group bg-white rounded-[2.5rem] border border-slate-200 p-8 transition-all hover:shadow-2xl flex flex-col cursor-default">
            <div className="flex justify-between items-start mb-6">
              <div className="px-3 py-1 bg-slate-50 text-slate-500 rounded-lg text-[9px] font-black uppercase tracking-[0.1em]">{skill.domain}</div>
              <button onClick={() => onToggleBookmark(skill.id)} className={`p-2 rounded-xl transition-all ${bookmarkedIds.has(skill.id) ? 'bg-rose-50 text-rose-600' : 'text-slate-400'}`}>
                <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24"><path d="M19 21l-7-5-7 5V5a2 2 0 012-2h10a2 2 0 012 2v16z" /></svg>
              </button>
            </div>
            <h3 className="text-xl font-black text-slate-900 mb-8 leading-tight h-14 overflow-hidden">{skill.name}</h3>
            <button onClick={() => { setActiveLessonId(skill.id); window.scrollTo({ top: 0, behavior: 'smooth' }); }} className="mt-auto w-full bg-slate-900 text-white py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-xl">Learn</button>
          </div>
        ))}
      </div>
    </div>
  );
};

export default LearnPage;

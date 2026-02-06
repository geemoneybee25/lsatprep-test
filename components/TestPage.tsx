
import React, { useState } from 'react';
import { TestResult, TopicPerformance } from '../types';

interface TestPageProps {
  pastTests: TestResult[];
  onNavigateToAnalytics: () => void;
  onAdjustStudyPlan: (date: string, performance: TopicPerformance[]) => void;
}

const PerformanceBadge: React.FC<{ topic: TopicPerformance }> = ({ topic }) => {
  if (topic.score >= 75) return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-green-100 text-green-700 uppercase"><span className="w-1 h-1 rounded-full bg-green-500" /> Above Average</span>;
  if (topic.score >= 50) return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-100 text-amber-700 uppercase"><span className="w-1 h-1 rounded-full bg-amber-500" /> Average</span>;
  return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700 uppercase"><span className="w-1 h-1 rounded-full bg-rose-500" /> Critical Gap</span>;
};

const TestPage: React.FC<TestPageProps> = ({ pastTests, onNavigateToAnalytics, onAdjustStudyPlan }) => {
  const [selectedTest, setSelectedTest] = useState<TestResult | null>(pastTests[0] || null);

  return (
    <div className="max-w-6xl mx-auto py-8 animate-in fade-in duration-700 relative">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-12 gap-6">
        <div><h1 className="text-3xl font-extrabold text-slate-900">Adaptive Simulations</h1><p className="text-slate-500 mt-1">LSAT Diagnostic Benchmarking</p></div>
        <button className="bg-slate-900 text-white px-8 py-4 rounded-2xl font-bold text-lg shadow-xl shadow-slate-200">Start New Test</button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-4 space-y-4">
          <h2 className="text-xl font-bold text-slate-800 mb-4">Past Sessions</h2>
          {pastTests.map(test => (
            <div key={test.id} onClick={() => setSelectedTest(test)} className={`p-5 rounded-2xl border cursor-pointer transition-all ${selectedTest?.id === test.id ? 'border-slate-900 bg-slate-50 shadow-lg' : 'border-slate-200 hover:border-slate-300'}`}>
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{new Date(test.date).toLocaleDateString()}</span>
              <div className="flex justify-between items-center mt-2"><h3 className="font-bold text-slate-900">LSAT Diagnostic</h3><span className="text-xl font-black text-slate-900">{test.totalScore}</span></div>
            </div>
          ))}
        </div>

        <div className="lg:col-span-8">
          {selectedTest ? (
            <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-2xl">
              <div className="bg-slate-950 p-10 text-white flex justify-between items-end">
                <div><h2 className="text-slate-400 font-bold uppercase text-[10px] tracking-widest mb-1">Composite Score</h2><div className="text-7xl font-black leading-none tracking-tighter">{selectedTest.totalScore}</div></div>
                <div className="grid grid-cols-4 gap-6 text-center">
                   {[
                     { l: 'LR1', v: selectedTest.lr1Score },
                     { l: 'LR2', v: selectedTest.lr2Score },
                     { l: 'LG', v: selectedTest.lgScore },
                     { l: 'RC', v: selectedTest.rcScore }
                   ].map(s => (
                     <div key={s.l}><span className="block text-[8px] font-black text-slate-500 uppercase mb-1">{s.l}</span><span className="text-2xl font-black">{s.v}</span></div>
                   ))}
                </div>
              </div>
              <div className="p-10">
                <h3 className="text-xl font-bold mb-6">Topic Performance Breakdown</h3>
                <div className="space-y-3">
                  {selectedTest.performanceBreakdown.map(item => (
                    <div key={item.topic} className="p-5 bg-slate-50 rounded-2xl flex justify-between items-center">
                       <h4 className="font-bold text-slate-800">{item.topic}</h4>
                       <PerformanceBadge topic={item} />
                    </div>
                  ))}
                </div>
                <div className="mt-10 pt-10 border-t border-slate-100 flex justify-center">
                  <button onClick={() => onAdjustStudyPlan(selectedTest.date, selectedTest.performanceBreakdown)} className="bg-slate-900 text-white font-bold px-12 py-4 rounded-xl shadow-xl hover:scale-105 transition-all">Calibrate Study Plan</button>
                </div>
              </div>
            </div>
          ) : <div className="text-center p-20 text-slate-400">Select a diagnostic session.</div>}
        </div>
      </div>
    </div>
  );
};

export default TestPage;

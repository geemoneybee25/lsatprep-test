
import { Domain, Skill, SkillStatus, TestResult } from './types';

export const calculateStatus = (p: number): SkillStatus => {
  if (p < 0.40) return SkillStatus.NOT_READY;
  if (p < 0.85) return SkillStatus.LEARNING;
  return SkillStatus.MASTERED;
};

const LR_SKILL_CATEGORIES: Record<string, string> = {
  "Identify the Conclusion": "Argument Structure",
  "Identify the Role": "Argument Structure",
  "Method of Reasoning": "Argument Structure",
  "Necessary Assumption": "Assumptions",
  "Sufficient Assumption": "Assumptions",
  "Strengthen": "Supporting Arguments",
  "Weaken": "Challenging Arguments",
  "Flaw in Reasoning": "Challenging Arguments",
  "Principle": "Principles and Applications",
  "Parallel Reasoning": "Principles and Applications",
  "Paradox": "Principles and Applications",
  "Evaluate the Argument": "Critical Evaluation",
  "Main Point": "Argument Structure",
  "Most Strongly Supported": "Inference",
  "Must Be True": "Inference"
};

const RC_SKILL_CATEGORIES: Record<string, string> = {
  "Main Point": "Global Understanding",
  "Primary Purpose": "Global Understanding",
  "Passage Organization": "Global Understanding",
  "Specific Details": "Detail Questions",
  "Inferences": "Detail Questions",
  "Author's Attitude": "Author Perspective",
  "Function Questions": "Passage Analysis",
  "Strengthen/Weaken": "Application Questions",
  "Analogous Situations": "Application Questions",
  "Comparative Reading": "Comparative Passages"
};

const LG_SKILL_CATEGORIES: Record<string, string> = {
  "Basic Linear Ordering": "Ordering Games",
  "Complex Linear Ordering": "Ordering Games",
  "Circular Ordering": "Ordering Games",
  "Basic Grouping": "Grouping Games",
  "In/Out Grouping": "Grouping Games",
  "Tiered Grouping": "Grouping Games",
  "Matching Games": "Hybrid Games",
  "Combination Games": "Hybrid Games",
  "Local Questions": "Question Types",
  "Global Questions": "Question Types",
  "Conditional Reasoning": "Logic Fundamentals",
  "Contrapositives": "Logic Fundamentals",
  "Rule Substitution": "Advanced Techniques",
  "Game Board Setup": "Strategic Approaches"
};

const LR_SKILL_NAMES = Object.keys(LR_SKILL_CATEGORIES);
const RC_SKILL_NAMES = Object.keys(RC_SKILL_CATEGORIES);
const LG_SKILL_NAMES = Object.keys(LG_SKILL_CATEGORIES);

const PREREQUISITE_MAP: Record<string, string[]> = {
  "Sufficient Assumption": ["Necessary Assumption"],
  "Method of Reasoning": ["Identify the Conclusion"],
  "Flaw in Reasoning": ["Identify the Conclusion"],
  "Parallel Reasoning": ["Method of Reasoning"],
  "Evaluate the Argument": ["Necessary Assumption", "Strengthen"],
  "Complex Linear Ordering": ["Basic Linear Ordering"],
  "Circular Ordering": ["Basic Linear Ordering"],
  "Tiered Grouping": ["Basic Grouping"],
  "Combination Games": ["Basic Linear Ordering", "Basic Grouping"],
  "Contrapositives": ["Conditional Reasoning"],
  "Rule Substitution": ["Conditional Reasoning", "Game Board Setup"],
  "Passage Organization": ["Main Point"],
  "Function Questions": ["Passage Organization"],
  "Comparative Reading": ["Main Point", "Inferences"],
  "Analogous Situations": ["Inferences"]
};

export const generateMockPastTests = (): TestResult[] => {
  return [
    {
      id: 'test-1',
      date: '2024-05-15T10:00:00Z',
      lr1Score: 158,
      lr2Score: 159,
      lgScore: 162,
      rcScore: 157,
      totalScore: 159,
      performanceBreakdown: [
        { topic: 'Necessary Assumption', score: 65, averageScore: 75 },
        { topic: 'Strengthen', score: 70, averageScore: 80 },
        { topic: 'Basic Linear Ordering', score: 60, averageScore: 72 },
      ]
    },
    {
      id: 'test-2',
      date: '2024-04-22T14:30:00Z',
      lr1Score: 152,
      lr2Score: 150,
      lgScore: 148,
      rcScore: 151,
      totalScore: 150,
      performanceBreakdown: [
        { topic: 'Flaw in Reasoning', score: 55, averageScore: 75 },
      ]
    }
  ];
};

export const generateMockSkills = (): Skill[] => {
  const createSkillsForDomain = (names: string[], categories: Record<string, string>, domain: Domain) => {
    return names.map((name, index) => {
      let pMastery: number;
      if (index < names.length * 0.3) pMastery = 0.25 + Math.random() * 0.25;
      else if (index < names.length * 0.7) pMastery = 0.55 + Math.random() * 0.25;
      else pMastery = 0.88 + Math.random() * 0.11;

      return {
        id: `${domain.toLowerCase().replace(/\s+/g, '')}-skill-${index + 1}`,
        name,
        domain,
        category: categories[name],
        pMastery: Number(pMastery.toFixed(2)),
        status: calculateStatus(pMastery),
        lastPracticed: Math.random() > 0.3 ? new Date(Date.now() - Math.floor(Math.random() * 1000000000)).toISOString() : null,
        attempts: Math.floor(Math.random() * 100)
      };
    });
  };

  // Divide LR skills between LR1 and LR2
  const halfLR = Math.ceil(LR_SKILL_NAMES.length / 2);
  const lr1Names = LR_SKILL_NAMES.slice(0, halfLR);
  const lr2Names = LR_SKILL_NAMES.slice(halfLR);

  const lr1Skills = createSkillsForDomain(lr1Names, LR_SKILL_CATEGORIES, Domain.LR1);
  const lr2Skills = createSkillsForDomain(lr2Names, LR_SKILL_CATEGORIES, Domain.LR2);
  const rcSkills = createSkillsForDomain(RC_SKILL_NAMES, RC_SKILL_CATEGORIES, Domain.RC);
  const lgSkills = createSkillsForDomain(LG_SKILL_NAMES, LG_SKILL_CATEGORIES, Domain.LG);
  
  const allSkills = [...lr1Skills, ...lr2Skills, ...rcSkills, ...lgSkills];

  return allSkills.map(skill => {
    const prereqNames = PREREQUISITE_MAP[skill.name];
    if (prereqNames) {
      const prereqIds = prereqNames.map(pName => {
        const found = allSkills.find(s => s.name === pName);
        return found ? found.id : '';
      }).filter(id => id !== '');
      
      const allPrereqsMastered = prereqIds.every(id => {
        const prereq = allSkills.find(s => s.id === id);
        return prereq && prereq.pMastery >= 0.85;
      });

      if (!allPrereqsMastered) {
        return {
          ...skill,
          prerequisites: prereqIds,
          status: SkillStatus.NOT_READY,
          pMastery: Math.min(skill.pMastery, 0.35)
        };
      }
      return { ...skill, prerequisites: prereqIds };
    }
    return skill;
  });
};

export const INITIAL_SKILLS: Skill[] = generateMockSkills();
export const MOCK_PAST_TESTS: TestResult[] = generateMockPastTests();

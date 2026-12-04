import type {
  AssessmentProfileInput,
  CareerPathRecommendation,
  OpportunityEligibility,
  OpportunityItem,
  ReadinessMetrics,
  StudentProfile,
  StudentStage,
} from './careerSchema.ts';

export const STAGE_LABELS: Record<StudentStage, string> = {
  class10: 'Class 10 Graduate',
  intermediate: 'Class 11–12 / Intermediate',
  undergrad: 'College / B.Tech Explorer',
  final_year: 'Final Year / Job Ready',
};

export function sanitizeTextInput(value: unknown, maxLength = 400): string {
  if (typeof value !== 'string') {
    return '';
  }
  // Strip ASCII control characters except standard spaces/newlines, collapse excess whitespace
  const cleaned = value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
  return cleaned.slice(0, maxLength);
}

export function isSafeHttpUrl(rawUrl: string): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return false;
  }
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function clampScore(value: number, min = 0, max = 100): number {
  if (!Number.isFinite(value)) {
    return min;
  }
  return Math.max(min, Math.min(max, Math.round(value)));
}

export function computeReadinessMetrics(profile: StudentProfile): ReadinessMetrics {
  const totalMilestones = profile.roadmap.length;
  const completedSet = new Set(profile.completedMilestoneIds);
  const completedMilestones = profile.roadmap.filter((m) => completedSet.has(m.id)).length;

  const milestoneProgress =
    totalMilestones > 0 ? Math.round((completedMilestones / totalMilestones) * 100) : 0;

  const skillRatios = profile.skills.map((skill) => {
    const target = Math.max(1, skill.targetLevel);
    return Math.min(1, Math.max(0, skill.currentLevel / target));
  });
  const skillCoverage =
    skillRatios.length > 0
      ? Math.round((skillRatios.reduce((acc, r) => acc + r, 0) / skillRatios.length) * 100)
      : 0;

  const weeklyItems = profile.weeklyPlan.weeklyActions;
  const weeklyDoneCount = weeklyItems.filter(
    (item) => item.completed || profile.completedActionIds.includes(item.id)
  ).length;
  const weeklyProgress =
    weeklyItems.length > 0 ? Math.round((weeklyDoneCount / weeklyItems.length) * 100) : 0;

  const overallReadiness = clampScore(milestoneProgress * 0.45 + skillCoverage * 0.45 + weeklyProgress * 0.1);

  const nextPendingMilestone = profile.roadmap.find((m) => !completedSet.has(m.id));
  const lowestSkill = [...profile.skills].sort(
    (a, b) => a.currentLevel / Math.max(1, a.targetLevel) - b.currentLevel / Math.max(1, b.targetLevel)
  )[0];

  const nextActionFocus = nextPendingMilestone
    ? `Complete "${nextPendingMilestone.title}"`
    : lowestSkill
      ? `Practice ${lowestSkill.name} (${lowestSkill.currentLevel}% -> ${lowestSkill.targetLevel}%)`
      : 'Apply to matched opportunities';

  return {
    overallReadiness,
    milestoneProgress,
    completedMilestones,
    totalMilestones,
    skillCoverage,
    weeklyProgress,
    nextActionFocus,
  };
}

export function evaluateOpportunityEligibility(
  opportunity: OpportunityItem,
  profile: StudentProfile,
  readinessScore?: number
): OpportunityEligibility {
  const readiness = readinessScore ?? computeReadinessMetrics(profile).overallReadiness;
  const stageMatch = opportunity.eligibleStages.includes(profile.stage);

  const studentSkillNames = new Set(
    profile.skills.filter((s) => s.currentLevel >= 40).map((s) => s.name.toLowerCase())
  );
  const required = opportunity.requiredSkills;
  const matchedSkills = required.filter((req) =>
    Array.from(studentSkillNames).some(
      (owned) => owned.includes(req.toLowerCase()) || req.toLowerCase().includes(owned)
    )
  );
  const skillMatchRatio = required.length > 0 ? matchedSkills.length / required.length : 1;

  const matchScore = clampScore(
    (stageMatch ? 40 : 10) + skillMatchRatio * 40 + (readiness >= opportunity.minReadiness ? 20 : 8)
  );

  if (stageMatch && readiness >= opportunity.minReadiness && skillMatchRatio >= 0.5) {
    return {
      eligible: true,
      statusLabel: 'Eligible Now',
      gapReason: 'Your current stage and core skills satisfy all entry requirements.',
      matchScore,
    };
  }

  if (stageMatch && (readiness >= opportunity.minReadiness - 15 || skillMatchRatio >= 0.35)) {
    const missing = required.filter((r) => !matchedSkills.includes(r));
    return {
      eligible: true,
      statusLabel: 'Close Match',
      gapReason:
        missing.length > 0
          ? `Recommended prep: sharpen ${missing.slice(0, 2).join(' & ')} before submission.`
          : `Raise overall readiness from ${readiness}% toward ${opportunity.minReadiness}%.`,
      matchScore,
    };
  }

  const stageText = stageMatch
    ? `Requires ${opportunity.minReadiness}% readiness and ${required.slice(0, 2).join(', ')}.`
    : `Open to ${opportunity.eligibleStages.map((s) => STAGE_LABELS[s]).join(' or ')}.`;

  return {
    eligible: false,
    statusLabel: 'Build Foundation First',
    gapReason: stageText,
    matchScore,
  };
}

export function scoreCareerStreams(
  input: AssessmentProfileInput,
  stage: StudentStage
): CareerPathRecommendation[] {
  const mpcScore = clampScore(
    (input.analyticalInterest * 10 +
      input.buildingInterest * 9 +
      (input.mathComfort === 'high' ? 15 : input.mathComfort === 'moderate' ? 8 : 2)) *
      0.95,
    45,
    98
  );

  const designTechScore = clampScore(
    (input.creativeDesignInterest * 11 +
      input.buildingInterest * 7 +
      (input.preferredWorkStyle === 'product' ? 14 : 6)) *
      0.95,
    42,
    97
  );

  const bioHealthScore = clampScore(
    (input.biologyHealthInterest * 12 +
      input.analyticalInterest * 6 +
      (input.preferredWorkStyle === 'research' ? 12 : 4)) *
      0.95,
    38,
    97
  );

  const finTechScore = clampScore(
    (input.businessFinanceInterest * 11 +
      input.analyticalInterest * 8 +
      (input.preferredWorkStyle === 'people' ? 10 : 5)) *
      0.95,
    40,
    96
  );

  const isSchool = stage === 'class10' || stage === 'intermediate';

  const candidates: CareerPathRecommendation[] = [
    {
      id: 'path-ai-systems',
      title: isSchool ? 'MPC + Computer Science & AI Engineering' : 'Applied AI & Full-Stack Systems Engineer',
      streamOrTrack: isSchool ? 'Class 11–12 MPC · B.Tech CSE / AI & Data Science' : 'Backend + LLM Systems Track',
      matchScore: mpcScore,
      whyItFits:
        'Strong alignment with logical problem-solving and hands-on system building. Combines mathematics foundations with practical software engineering.',
      nextThreeActions: isSchool
        ? [
            'Choose MPC with Computer Science elective in Class 11',
            'Complete a 4-week Python logic & problem-solving sprint',
            'Build 1 small school utility project and publish it on GitHub',
          ]
        : [
            'Strengthen TypeScript, APIs, and structured data modeling',
            'Ship a scoped AI-assisted web tool with automated tests',
            'Enter 1 upcoming student hackathon to validate under deadlines',
          ],
      emergingOutlook: 'High demand across product engineering, automation, and applied AI.',
    },
    {
      id: 'path-product-ux',
      title: isSchool ? 'Design + Human-Centered Computing' : 'Product Engineer & UI/UX Technologist',
      streamOrTrack: isSchool ? 'MPC / Design Aptitude (UCEED / NID) · B.Des / B.Tech' : 'Frontend Architecture & Product Design',
      matchScore: designTechScore,
      whyItFits:
        'Balances creative visual storytelling with interactive software building so users actually understand complex tools.',
      nextThreeActions: isSchool
        ? [
            'Start a weekly sketch-to-wireframe notebook for everyday apps',
            'Learn HTML, CSS, and interactive web fundamentals',
            'Explore UCEED / NID portfolios alongside engineering options',
          ]
        : [
            'Audit 2 real apps for accessibility and workflow clarity',
            'Build an interactive web prototype with clean state management',
            'Document case studies showing problem -> solution -> outcome',
          ],
      emergingOutlook: 'Growing need for engineers who can design intuitive user journeys.',
    },
    {
      id: 'path-biotech',
      title: isSchool ? 'BiPC / Computational Biology & HealthTech' : 'Bioinformatics & HealthTech Developer',
      streamOrTrack: isSchool ? 'Class 11–12 BiPC (or BiPC + Math bridge)' : 'Data Science in Life Sciences',
      matchScore: bioHealthScore,
      whyItFits:
        'Connects curiosity in biology and healthcare with structured scientific inquiry and modern data tools.',
      nextThreeActions: isSchool
        ? [
            'Compare pure clinical paths (MBBS) with Biotech & Biomedical Engineering',
            'Explore beginner Python data analysis for biological datasets',
            'Shadow or interview 1 biomedical researcher or health-tech founder',
          ]
        : [
            'Learn Python Pandas and statistical analysis for lab data',
            'Build a symptom/nutrition awareness or clinical triage prototype',
            'Apply for summer research fellowships at academic labs',
          ],
      emergingOutlook: 'Rapid convergence of genomics, diagnostics, and software tooling.',
    },
    {
      id: 'path-fintech',
      title: isSchool ? 'MEC / Quantitative Economics & FinTech' : 'FinTech Analytics & Product Operations',
      streamOrTrack: isSchool ? 'Class 11–12 MEC · Integrated Data & Economics' : 'Data Analytics + Financial Systems',
      matchScore: finTechScore,
      whyItFits:
        'Pairs commercial awareness and quantitative reasoning with real-world market and product decision making.',
      nextThreeActions: isSchool
        ? [
            'Compare MEC with MPC + Economics electives for quantitative flexibility',
            'Master spreadsheet modeling and introductory SQL queries',
            'Analyze how UPI and digital payment platforms handle user trust',
          ]
        : [
            'Build a personal budget or UPI expense analyzer with SQL/charts',
            'Practice product metrics and case-study breakdowns',
            'Target FinTech analyst or product-ops internships',
          ],
      emergingOutlook: 'Strong growth across digital payments, risk analytics, and SaaS.',
    },
  ];

  return candidates.sort((a, b) => b.matchScore - a.matchScore);
}

export const SHARED_OPPORTUNITIES: OpportunityItem[] = [
  {
    id: 'opp-young-tinkerers',
    title: 'ATL Tinkerpreneur & Student Innovation Bootcamp',
    organizer: 'Atal Innovation Mission',
    category: 'competition',
    eligibleStages: ['class10', 'intermediate'],
    requiredSkills: ['Problem Solving', 'Python Basics'],
    minReadiness: 20,
    deadlineDays: 14,
    mode: 'Online',
    reward: 'Mentorship + National Showcase Certificate',
    url: 'https://aim.gov.in/',
  },
  {
    id: 'opp-nptel-foundation',
    title: 'NPTEL Programming & Career Readiness Track',
    organizer: 'IIT Madras / SWAYAM',
    category: 'scholarship',
    eligibleStages: ['class10', 'intermediate', 'undergrad'],
    requiredSkills: ['Python Basics', 'Logical Reasoning'],
    minReadiness: 15,
    deadlineDays: 21,
    mode: 'Online',
    reward: 'Verified Academic Credit & Fee Waiver Option',
    url: 'https://nptel.ac.in/',
  },
  {
    id: 'opp-sih-prep',
    title: 'Smart India Hackathon Student Problem Sprint',
    organizer: 'Ministry of Education Innovation Cell',
    category: 'hackathon',
    eligibleStages: ['undergrad', 'final_year'],
    requiredSkills: ['Web APIs', 'Git & GitHub', 'TypeScript / React'],
    minReadiness: 45,
    deadlineDays: 11,
    mode: 'Hybrid',
    reward: 'INR 1,00,000 Track Prize + National Finals',
    url: 'https://www.sih.gov.in/',
  },
  {
    id: 'opp-gsoc-prep',
    title: 'Open-Source Contributor & GSoC Readiness Cohort',
    organizer: 'Open Source India Fellowship',
    category: 'scholarship',
    eligibleStages: ['intermediate', 'undergrad', 'final_year'],
    requiredSkills: ['Git & GitHub', 'Python Basics'],
    minReadiness: 40,
    deadlineDays: 28,
    mode: 'Online',
    reward: 'Stipend + Maintainer Code Reviews',
    url: 'https://summerofcode.withgoogle.com/',
  },
  {
    id: 'opp-hyd-buildathon',
    title: 'Hyderabad Campus Full-Stack & AI Buildathon',
    organizer: 'InTheLoop x Campus Innovation Network',
    category: 'hackathon',
    eligibleStages: ['undergrad', 'final_year'],
    requiredSkills: ['TypeScript / React', 'Web APIs'],
    minReadiness: 50,
    deadlineDays: 5,
    mode: 'In-Person',
    reward: 'Fast-Track Internship Interviews + Grants',
    url: 'https://hack2skill.com/',
  },
  {
    id: 'opp-product-intern',
    title: 'Software Engineering Summer Intern (Student Track)',
    organizer: 'Early-Stage Product & FinTech Startups',
    category: 'internship',
    eligibleStages: ['undergrad', 'final_year'],
    requiredSkills: ['TypeScript / React', 'Data Structures', 'Testing & Reliability'],
    minReadiness: 65,
    deadlineDays: 9,
    mode: 'Hybrid',
    reward: 'INR 25,000–40,000/mo Stipend + PPO Path',
    url: 'https://internshala.com/',
  },
];

export const PRESET_JOURNEY_STAGES: Record<StudentStage, StudentProfile> = {
  class10: {
    id: 'aarav-class10',
    name: 'Aarav Sharma',
    stage: 'class10',
    stageLabel: STAGE_LABELS.class10,
    location: 'Hyderabad, Telangana',
    currentAcademic: 'Completed Class 10 Boards (88%) — Unsure between MPC, MEC, or Design',
    targetCareer: 'MPC Stream -> AI & Robotics Software Engineer',
    interests: ['Building apps & gadgets', 'Math puzzles', 'How recommendation engines work'],
    weeklyHours: 8,
    completedMilestoneIds: ['c10-m1'],
    completedActionIds: ['c10-w1'],
    applicationStatuses: {
      'opp-young-tinkerers': 'saved',
      'opp-nptel-foundation': 'not_started',
    },
    skills: [
      {
        id: 'sk-logic',
        name: 'Logical Reasoning',
        category: 'Core',
        currentLevel: 65,
        targetLevel: 85,
        dailyTask: 'Solve 3 algorithmic puzzles on Bebras or Brilliant',
        resourceTitle: 'CS50x Scratch to Logic Foundations',
        resourceUrl: 'https://cs50.harvard.edu/x/',
      },
      {
        id: 'sk-python',
        name: 'Python Basics',
        category: 'Technical',
        currentLevel: 35,
        targetLevel: 75,
        dailyTask: 'Write 1 small script using loops and functions (30 mins)',
        resourceTitle: 'Python.org Official Beginner Tutorial',
        resourceUrl: 'https://docs.python.org/3/tutorial/',
      },
      {
        id: 'sk-problem',
        name: 'Problem Solving',
        category: 'Build',
        currentLevel: 45,
        targetLevel: 80,
        dailyTask: 'Break down 1 everyday student problem into inputs & outputs',
        resourceTitle: 'MIT OpenCourseWare Intro to Computational Thinking',
        resourceUrl: 'https://ocw.mit.edu/',
      },
      {
        id: 'sk-comm',
        name: 'Project Documentation',
        category: 'Career',
        currentLevel: 30,
        targetLevel: 70,
        dailyTask: 'Write a 5-line summary of what you learned today',
        resourceTitle: 'GitHub Docs: Writing Clear READMEs',
        resourceUrl: 'https://docs.github.com/',
      },
    ],
    roadmap: [
      {
        id: 'c10-m1',
        title: 'Complete Stream Aptitude & Interest Diagnostic',
        description: 'Compare MPC, BiPC, MEC, and Polytechnic based on math comfort and curiosity.',
        timeframe: 'short_term',
        estimatedWeeks: 1,
        linkedSkillIds: ['sk-logic'],
        deliverable: 'Chosen Class 11–12 stream decision sheet',
      },
      {
        id: 'c10-m2',
        title: 'Lock Class 11 MPC + Computer Science Elective',
        description: 'Finalize junior college subject combination keeping both engineering and design open.',
        timeframe: 'short_term',
        estimatedWeeks: 2,
        linkedSkillIds: ['sk-logic'],
        deliverable: 'Enrolled subject plan + weekly study timetable',
      },
      {
        id: 'c10-m3',
        title: 'Ship First Python Study Timetable CLI Tool',
        description: 'Learn variables, conditionals, and files by building a real Class 11 exam planner.',
        timeframe: 'mid_term',
        estimatedWeeks: 4,
        linkedSkillIds: ['sk-python', 'sk-problem'],
        deliverable: 'Working Python script pushed to GitHub',
      },
      {
        id: 'c10-m4',
        title: 'Enter ATL Tinkerpreneur Student Innovation Challenge',
        description: 'Submit your problem pitch and prototype video before the 14-day window closes.',
        timeframe: 'mid_term',
        estimatedWeeks: 3,
        linkedSkillIds: ['sk-problem', 'sk-comm'],
        deliverable: '2-minute prototype demo + submission link',
      },
      {
        id: 'c10-m5',
        title: 'Build Foundation for JEE / EAPCET & UCEED Pathways',
        description: 'Balance core Physics & Math fundamentals with 4 hrs/week of practical coding.',
        timeframe: 'long_term',
        estimatedWeeks: 24,
        linkedSkillIds: ['sk-logic', 'sk-python'],
        deliverable: 'Term 1 math score > 85% + 2 GitHub mini-projects',
      },
      {
        id: 'c10-m6',
        title: 'Alternative Pathway: 3-Year CS Polytechnic + Lateral B.Tech',
        description: 'Hands-on diploma route if you prefer immediate lab/hardware building over entrance exams.',
        timeframe: 'alternative',
        estimatedWeeks: 12,
        linkedSkillIds: ['sk-python', 'sk-problem'],
        deliverable: 'Polytechnic entrance shortlist & campus visit',
      },
    ],
    activeProject: {
      id: 'proj-c10-planner',
      title: 'Class 11 Smart Revision & Marks Tracker (Python)',
      problemStatement:
        'Class 11 students switching from Class 10 struggle to balance MPC chapters alongside coding practice.',
      techStack: ['Python 3', 'JSON Storage', 'GitHub'],
      difficulty: 'Starter',
      estimatedHours: 8,
      steps: [
        'Define 3 subjects (Math, Physics, CS) and weekly target hours in a Python dictionary.',
        'Add a command-line prompt to log daily completed topics and save them to a local JSON file.',
        'Calculate weak-topic alerts automatically when a subject falls below 70% weekly target.',
        'Publish the code with screenshots and setup instructions in your very first GitHub repository.',
      ],
      githubShowcaseTip: 'Pin this repository and explain the real student problem you built it to solve.',
    },
    weeklyPlan: {
      agentHeadline: 'Week 1 Focus: Lock your Class 11 stream & write your first 50 lines of Python',
      proactiveNudge:
        'ATL Tinkerpreneur closes in 14 days — pairing your Class 11 Revision Tracker idea with that bootcamp gives you a guided deadline.',
      weeklyActions: [
        {
          id: 'c10-w1',
          pillar: 'Learn',
          title: 'Compare MPC vs MEC career outcomes in Discover tab',
          minutes: 45,
          reason: 'Confirms Class 11 subject choice before admission deadlines.',
          completed: true,
        },
        {
          id: 'c10-w2',
          pillar: 'Learn',
          title: 'Practice Python loops & functions (3 exercises)',
          minutes: 120,
          reason: 'Closes your biggest technical gap (35% -> 75%).',
          completed: false,
        },
        {
          id: 'c10-w3',
          pillar: 'Build',
          title: 'Complete Step 1 & 2 of the Smart Revision Tracker project',
          minutes: 150,
          reason: 'Turns passive tutorials into your first portfolio artifact.',
          completed: false,
        },
        {
          id: 'c10-w4',
          pillar: 'Apply',
          title: 'Register team/solo slot for ATL Tinkerpreneur Bootcamp',
          minutes: 45,
          reason: 'Deadline in 14 days; your stage is 100% eligible now.',
          completed: false,
        },
      ],
      proposedChange: {
        id: 'prop-c10-git',
        summary: 'Add "Create First GitHub Profile & Student Pack" milestone',
        rationale:
          'Starting GitHub in Class 11 builds a 3-year verified commit history before college internships.',
        milestoneToAdd: {
          id: 'c10-m-git',
          title: 'Set Up GitHub Profile & First Public Repository',
          description: 'Learn git init, commit, and push while publishing your Smart Revision Tracker.',
          timeframe: 'short_term',
          estimatedWeeks: 1,
          linkedSkillIds: ['sk-comm'],
          deliverable: 'Public GitHub profile URL with 1 pinned repository',
        },
      },
    },
  },

  intermediate: {
    id: 'aarav-inter',
    name: 'Aarav Sharma',
    stage: 'intermediate',
    stageLabel: STAGE_LABELS.intermediate,
    location: 'Hyderabad, Telangana',
    currentAcademic: 'Class 12 MPC (89%) — Preparing for B.Tech Admissions & Building Early Portfolio',
    targetCareer: 'B.Tech CSE (AI & Systems) -> Software Product Builder',
    interests: ['Web apps', 'Data visualization', 'Competitive problem solving'],
    weeklyHours: 10,
    completedMilestoneIds: ['int-m1', 'int-m2'],
    completedActionIds: ['int-w1'],
    applicationStatuses: {
      'opp-nptel-foundation': 'applied',
      'opp-gsoc-prep': 'preparing',
    },
    skills: [
      {
        id: 'sk-py',
        name: 'Python Basics',
        category: 'Technical',
        currentLevel: 72,
        targetLevel: 85,
        dailyTask: 'Solve 2 array/string logic problems cleanly without hints',
        resourceTitle: 'NeetCode Roadmap Fundamentals',
        resourceUrl: 'https://neetcode.io/',
      },
      {
        id: 'sk-git',
        name: 'Git & GitHub',
        category: 'Build',
        currentLevel: 58,
        targetLevel: 85,
        dailyTask: 'Practice branching and writing descriptive pull-request notes',
        resourceTitle: 'GitHub Skills Interactive Courses',
        resourceUrl: 'https://skills.github.com/',
      },
      {
        id: 'sk-web',
        name: 'HTML, CSS & JavaScript',
        category: 'Technical',
        currentLevel: 48,
        targetLevel: 80,
        dailyTask: 'Build 1 responsive UI component with keyboard navigation',
        resourceTitle: 'MDN Web Docs Learning Area',
        resourceUrl: 'https://developer.mozilla.org/',
      },
      {
        id: 'sk-logic',
        name: 'Logical Reasoning',
        category: 'Core',
        currentLevel: 76,
        targetLevel: 90,
        dailyTask: 'Review 1 JEE/EAPCET coordinate geometry or probability set',
        resourceTitle: 'Khan Academy Probability & Linear Algebra',
        resourceUrl: 'https://www.khanacademy.org/',
      },
    ],
    roadmap: [
      {
        id: 'int-m1',
        title: 'Build 2 Foundational GitHub Repositories',
        description: 'Demonstrate consistent coding habits beyond textbook coursework.',
        timeframe: 'short_term',
        estimatedWeeks: 3,
        linkedSkillIds: ['sk-py', 'sk-git'],
        deliverable: '2 documented repositories with live demo screenshots',
      },
      {
        id: 'int-m2',
        title: 'Earn NPTEL Python / Problem Solving Certificate',
        description: 'Add verified IIT faculty coursework before entering engineering Year 1.',
        timeframe: 'short_term',
        estimatedWeeks: 8,
        linkedSkillIds: ['sk-py'],
        deliverable: 'NPTEL Elite certificate',
      },
      {
        id: 'int-m3',
        title: 'Shortlist Target Engineering Branches & Colleges',
        description: 'Compare CSE, AI/DS, ECE, and IIIT/state college placement & curriculum depth.',
        timeframe: 'mid_term',
        estimatedWeeks: 4,
        linkedSkillIds: ['sk-logic'],
        deliverable: 'Ranked 8-college counseling preference sheet',
      },
      {
        id: 'int-m4',
        title: 'Ship Interactive Web App Using Public Data API',
        description: 'Learn fetch(), async state, and error handling by building a real browser app.',
        timeframe: 'mid_term',
        estimatedWeeks: 5,
        linkedSkillIds: ['sk-web', 'sk-git'],
        deliverable: 'Deployed web app URL',
      },
      {
        id: 'int-m5',
        title: 'Alternative Pathway: B.Sc Data Science (IITM Online) + Projects',
        description: 'Flexible accredited degree track alongside self-paced software internships.',
        timeframe: 'alternative',
        estimatedWeeks: 12,
        linkedSkillIds: ['sk-py', 'sk-logic'],
        deliverable: 'Qualifier exam readiness check',
      },
    ],
    activeProject: {
      id: 'proj-int-college',
      title: 'College Cutoff & Branch Comparator Web Tool',
      problemStatement:
        'Class 12 students waste days cross-checking scattered PDFs for EAPCET/JEE branch cutoffs and curriculum.',
      techStack: ['HTML5', 'Tailwind CSS', 'TypeScript', 'JSON Dataset'],
      difficulty: 'Intermediate',
      estimatedHours: 14,
      steps: [
        'Structure a clean JSON dataset of 15 engineering colleges with branch cutoffs and fees.',
        'Build accessible range filters by rank, city, and branch preference.',
        'Render side-by-side comparison cards showing curriculum subjects and placement trends.',
        'Deploy on Vercel or GitHub Pages and share with classmates for feedback.',
      ],
      githubShowcaseTip: 'Include real user feedback from 3 peers in your README impact section.',
    },
    weeklyPlan: {
      agentHeadline: 'Bridge Class 12 math strength into interactive web engineering before college Day 1',
      proactiveNudge:
        'You already hit 72% in Python Basics. Shifting 4 hours/week to JavaScript & Git unlocks the Open-Source Readiness Cohort in 28 days.',
      weeklyActions: [
        {
          id: 'int-w1',
          pillar: 'Learn',
          title: 'Complete NPTEL Week 4 assignment quiz',
          minutes: 90,
          reason: 'Keeps verified academic certification on track.',
          completed: true,
        },
        {
          id: 'int-w2',
          pillar: 'Build',
          title: 'Implement rank filter logic in College Cutoff Comparator',
          minutes: 180,
          reason: 'Bridges HTML/CSS/JS gap (48% -> 80%).',
          completed: false,
        },
        {
          id: 'int-w3',
          pillar: 'Apply',
          title: 'Make 1 starter documentation PR for Open-Source Cohort',
          minutes: 120,
          reason: 'Builds Git confidence before GSoC cohort review.',
          completed: false,
        },
      ],
    },
  },

  undergrad: {
    id: 'aarav-undergrad',
    name: 'Aarav Sharma',
    stage: 'undergrad',
    stageLabel: STAGE_LABELS.undergrad,
    location: 'ACE Engineering College, Hyderabad',
    currentAcademic: 'B.Tech CSE Year 2 (8.4 CGPA) — Transitioning from Tutorials to Real Hackathons',
    targetCareer: 'Full-Stack & Applied AI Software Engineer',
    interests: ['Full-stack TypeScript', 'LLM workflows', 'Hackathons & open source'],
    weeklyHours: 14,
    completedMilestoneIds: ['ug-m1', 'ug-m2'],
    completedActionIds: ['ug-w1'],
    applicationStatuses: {
      'opp-hyd-buildathon': 'preparing',
      'opp-sih-prep': 'saved',
      'opp-gsoc-prep': 'applied',
    },
    skills: [
      {
        id: 'sk-ts',
        name: 'TypeScript / React',
        category: 'Technical',
        currentLevel: 68,
        targetLevel: 90,
        dailyTask: 'Refactor 1 component to strict TypeScript types and accessible ARIA controls',
        resourceTitle: 'React Official Docs + TypeScript Handbook',
        resourceUrl: 'https://react.dev/',
      },
      {
        id: 'sk-api',
        name: 'Web APIs',
        category: 'Technical',
        currentLevel: 54,
        targetLevel: 85,
        dailyTask: 'Build and validate 1 Express JSON endpoint with proper HTTP status codes',
        resourceTitle: 'Express & Node REST API Guide',
        resourceUrl: 'https://expressjs.com/',
      },
      {
        id: 'sk-dsa',
        name: 'Data Structures',
        category: 'Core',
        currentLevel: 50,
        targetLevel: 85,
        dailyTask: 'Solve 1 graph or hash-map problem and analyze O(n) complexity',
        resourceTitle: 'Striver A2Z DSA Sheet',
        resourceUrl: 'https://takeuforward.org/',
      },
      {
        id: 'sk-test',
        name: 'Testing & Reliability',
        category: 'Build',
        currentLevel: 38,
        targetLevel: 80,
        dailyTask: 'Write 2 Vitest unit tests covering edge cases for API validation',
        resourceTitle: 'Vitest & Testing Library Guides',
        resourceUrl: 'https://vitest.dev/',
      },
      {
        id: 'sk-git',
        name: 'Git & GitHub',
        category: 'Career',
        currentLevel: 78,
        targetLevel: 90,
        dailyTask: 'Review commit history and add CI workflow checks to active repo',
        resourceTitle: 'GitHub Actions Quickstart',
        resourceUrl: 'https://docs.github.com/actions',
      },
    ],
    roadmap: [
      {
        id: 'ug-m1',
        title: 'Master React State, Routing & Strict TypeScript',
        description: 'Move beyond static landing pages into multi-view interactive web apps.',
        timeframe: 'short_term',
        estimatedWeeks: 3,
        linkedSkillIds: ['sk-ts'],
        deliverable: 'Zero-any TypeScript frontend codebase',
      },
      {
        id: 'ug-m2',
        title: 'Set Up Automated Testing & Clean Git Workflow',
        description: 'Differentiate your repos from tutorial clones with real unit and UI tests.',
        timeframe: 'short_term',
        estimatedWeeks: 2,
        linkedSkillIds: ['sk-test', 'sk-git'],
        deliverable: 'Passing Vitest suite in GitHub repository',
      },
      {
        id: 'ug-m3',
        title: 'Ship Full-Stack AI Prototype for Hyderabad Buildathon',
        description: 'Connect Express backend + Gemini API + structured validation in 5 days.',
        timeframe: 'short_term',
        estimatedWeeks: 2,
        linkedSkillIds: ['sk-api', 'sk-ts', 'sk-test'],
        deliverable: 'Live incognito-accessible deployment + GitHub repo',
      },
      {
        id: 'ug-m4',
        title: 'Complete 120 Core DSA Problems + System Design Basics',
        description: 'Prepare for Year 3 summer internship online assessments and technical interviews.',
        timeframe: 'mid_term',
        estimatedWeeks: 10,
        linkedSkillIds: ['sk-dsa'],
        deliverable: 'Tracked DSA mastery log across Trees, Graphs, and DP',
      },
      {
        id: 'ug-m5',
        title: 'Secure First Summer Software Engineering Internship',
        description: 'Target product startups and Smart India Hackathon finalist networks.',
        timeframe: 'long_term',
        estimatedWeeks: 14,
        linkedSkillIds: ['sk-ts', 'sk-api', 'sk-dsa'],
        deliverable: 'Signed internship offer letter',
      },
      {
        id: 'ug-m6',
        title: 'Alternative Pathway: Paid Open-Source Fellowship (GSoC / LFX)',
        description: 'Contribute deeply to an established OSS project if campus placements are limited.',
        timeframe: 'alternative',
        estimatedWeeks: 12,
        linkedSkillIds: ['sk-git', 'sk-test'],
        deliverable: '3 merged PRs in target open-source organization',
      },
    ],
    activeProject: {
      id: 'proj-ug-careeros',
      title: 'Campus Opportunity & Skill-Gap Radar (Full-Stack)',
      problemStatement:
        'College students miss hackathons and internships because eligibility rules and deadlines live across 12+ sites.',
      techStack: ['React 19', 'TypeScript', 'Express', 'Gemini API', 'Vitest'],
      difficulty: 'Capstone',
      estimatedHours: 22,
      steps: [
        'Model student skill levels and opportunity eligibility rules in pure shared TypeScript.',
        'Create validated Express `/api/*` routes for AI career path and project planning.',
        'Build an accessible dashboard with keyboard navigation and zero-clutter metrics.',
        'Write Vitest unit + API integration + component tests verifying >90% core logic.',
      ],
      githubShowcaseTip: 'Highlight your automated test suite and live deployment link at the top of README.',
    },
    weeklyPlan: {
      agentHeadline: 'Sprint to Hyderabad Buildathon (5 days left) while lifting Testing & API reliability',
      proactiveNudge:
        'Your Testing & Reliability score is 38% while Buildathon judging heavily rewards working, verified builds. Prioritize 2 hours of Vitest + Express validation today.',
      weeklyActions: [
        {
          id: 'ug-w1',
          pillar: 'Learn',
          title: 'Write Express payload validation & error-handling patterns',
          minutes: 120,
          reason: 'Strengthens Web APIs (54% -> 85%) before demo day.',
          completed: true,
        },
        {
          id: 'ug-w2',
          pillar: 'Build',
          title: 'Add Vitest unit & React component tests to active project',
          minutes: 180,
          reason: 'Closes Testing & Reliability skill gap (38% -> 80%).',
          completed: false,
        },
        {
          id: 'ug-w3',
          pillar: 'Learn',
          title: 'Complete 4 Graph & Sliding Window DSA problems',
          minutes: 150,
          reason: 'Builds readiness for upcoming Summer Intern OAs.',
          completed: false,
        },
        {
          id: 'ug-w4',
          pillar: 'Apply',
          title: 'Finalize & submit Hyderabad Buildathon live incognito link',
          minutes: 90,
          reason: 'Deadline in 5 days; fast-track interview opportunity.',
          completed: false,
        },
      ],
      proposedChange: {
        id: 'prop-ug-mock',
        summary: 'Add "Complete 2 Timed Mock System + Coding Interviews" milestone',
        rationale:
          'You are 65% ready for Summer Intern applications; mock walkthroughs prevent last-minute interview freezes.',
        milestoneToAdd: {
          id: 'ug-m-mock',
          title: 'Run 2 Timed Project Walkthrough & DSA Mock Interviews',
          description: 'Practice explaining architecture trade-offs and solving 1 medium DSA problem in 35 mins.',
          timeframe: 'mid_term',
          estimatedWeeks: 2,
          linkedSkillIds: ['sk-dsa', 'sk-api'],
          deliverable: 'Recorded 5-min architecture walkthrough + feedback notes',
        },
      },
    },
  },

  final_year: {
    id: 'aarav-final',
    name: 'Aarav Sharma',
    stage: 'final_year',
    stageLabel: STAGE_LABELS.final_year,
    location: 'ACE Engineering College, Hyderabad',
    currentAcademic: 'B.Tech CSE Final Year (8.7 CGPA) — Converting Projects & Internships into Full-Time Offers',
    targetCareer: 'Software Development Engineer I (Full-Stack / AI Systems)',
    interests: ['Distributed backends', 'Production reliability', 'Product engineering roles'],
    weeklyHours: 16,
    completedMilestoneIds: ['fy-m1', 'fy-m2', 'fy-m3'],
    completedActionIds: ['fy-w1', 'fy-w2'],
    applicationStatuses: {
      'opp-product-intern': 'applied',
      'opp-hyd-buildathon': 'applied',
      'opp-sih-prep': 'preparing',
    },
    skills: [
      {
        id: 'sk-ts',
        name: 'TypeScript / React',
        category: 'Technical',
        currentLevel: 88,
        targetLevel: 92,
        dailyTask: 'Optimize bundle performance & review React concurrency patterns',
        resourceTitle: 'Patterns.dev Engineering Guides',
        resourceUrl: 'https://www.patterns.dev/',
      },
      {
        id: 'sk-api',
        name: 'Web APIs',
        category: 'Technical',
        currentLevel: 82,
        targetLevel: 90,
        dailyTask: 'Practice rate limiting, caching, and database indexing scenarios',
        resourceTitle: 'System Design Primer',
        resourceUrl: 'https://github.com/donnemartin/system-design-primer',
      },
      {
        id: 'sk-dsa',
        name: 'Data Structures',
        category: 'Core',
        currentLevel: 76,
        targetLevel: 90,
        dailyTask: 'Solve 2 company-tagged medium problems under 40 mins total',
        resourceTitle: 'InterviewBit Timed Practice',
        resourceUrl: 'https://www.interviewbit.com/',
      },
      {
        id: 'sk-test',
        name: 'Testing & Reliability',
        category: 'Build',
        currentLevel: 74,
        targetLevel: 85,
        dailyTask: 'Audit error boundaries and integration test assertions',
        resourceTitle: 'Martin Fowler Testing Pyramid',
        resourceUrl: 'https://martinfowler.com/',
      },
    ],
    roadmap: [
      {
        id: 'fy-m1',
        title: 'Ship 2 Production-Tested Capstone Case Studies',
        description: 'Each project has live URL, architecture diagram, and automated tests.',
        timeframe: 'short_term',
        estimatedWeeks: 2,
        linkedSkillIds: ['sk-ts', 'sk-api'],
        deliverable: 'Portfolio case studies with measurable performance benchmarks',
      },
      {
        id: 'fy-m2',
        title: 'Tailor Technical Resume for Backend & Full-Stack SDE Tracks',
        description: 'Quantify internship impact, latency improvements, and hackathon outcomes.',
        timeframe: 'short_term',
        estimatedWeeks: 1,
        linkedSkillIds: ['sk-test'],
        deliverable: '1-page ATS-verified engineering resume',
      },
      {
        id: 'fy-m3',
        title: 'Pass 80% Benchmark on Timed Coding Assessments',
        description: 'Consistent speed and edge-case accuracy across DP, Trees, and Graphs.',
        timeframe: 'short_term',
        estimatedWeeks: 4,
        linkedSkillIds: ['sk-dsa'],
        deliverable: '5 consecutive timed mock OA passes',
      },
      {
        id: 'fy-m4',
        title: 'Apply to 15 Target Product Companies & PPO Conversions',
        description: 'Track referrals, online assessments, and technical round feedback loops.',
        timeframe: 'mid_term',
        estimatedWeeks: 6,
        linkedSkillIds: ['sk-api', 'sk-dsa'],
        deliverable: 'Active pipeline of 5+ technical interviews',
      },
      {
        id: 'fy-m5',
        title: 'Alternative Pathway: Early-Stage Startup Founding Engineer Track',
        description: 'Leverage hackathon wins and shipped full-stack apps for direct founder outreach.',
        timeframe: 'alternative',
        estimatedWeeks: 4,
        linkedSkillIds: ['sk-ts', 'sk-test'],
        deliverable: '10 personalized Loom demo outreach messages sent',
      },
    ],
    activeProject: {
      id: 'proj-fy-telemetry',
      title: 'Distributed Job Queue & Webhook Reliability Inspector',
      problemStatement:
        'Interviewers test final-year candidates on retries, idempotency, and real production failure modes.',
      techStack: ['Node.js', 'TypeScript', 'Express', 'React', 'Vitest'],
      difficulty: 'Capstone',
      estimatedHours: 18,
      steps: [
        'Implement an exponential-backoff retry queue with idempotency keys.',
        'Expose clean metrics endpoints with strict Zod-style schema validation.',
        'Build an accessible dashboard showing retry timelines and dead-letter inspection.',
        'Benchmark 1,000 concurrent events and publish test coverage in README.',
      ],
      githubShowcaseTip: 'Lead with your benchmark numbers (throughput & p95 latency) in bullet 1.',
    },
    weeklyPlan: {
      agentHeadline: 'Convert 79% readiness into full-time SDE offers via targeted applications & DSA speed',
      proactiveNudge:
        'Summer/PPO Software Engineer applications close in 9 days — your readiness meets the 65% threshold. Submit 5 tailored applications before Friday.',
      weeklyActions: [
        {
          id: 'fy-w1',
          pillar: 'Learn',
          title: 'Timed 45-min System Design drill on API rate limiting',
          minutes: 90,
          reason: 'Elevates Web APIs to interview-ready 90%.',
          completed: true,
        },
        {
          id: 'fy-w2',
          pillar: 'Build',
          title: 'Add benchmark & test summary section to Capstone README',
          minutes: 90,
          reason: 'Helps recruiters verify engineering rigor in 30 seconds.',
          completed: true,
        },
        {
          id: 'fy-w3',
          pillar: 'Apply',
          title: 'Submit tailored applications for SDE Intern-to-PPO openings',
          minutes: 150,
          reason: 'Deadline in 9 days; 100% eligible match.',
          completed: false,
        },
        {
          id: 'fy-w4',
          pillar: 'Learn',
          title: 'Complete 2 timed medium DSA sets with edge-case checklist',
          minutes: 120,
          reason: 'Closes final DSA gap (76% -> 90%).',
          completed: false,
        },
      ],
    },
  },
};

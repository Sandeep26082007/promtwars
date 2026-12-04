export type StudentStage = 'class10' | 'intermediate' | 'undergrad' | 'final_year';

export type WorkspaceTab = 'overview' | 'discover' | 'roadmap' | 'build' | 'opportunities';

export type MilestoneTimeframe = 'short_term' | 'mid_term' | 'long_term' | 'alternative';

export type OpportunityCategory = 'hackathon' | 'internship' | 'scholarship' | 'competition';

export type ApplicationStatus = 'not_started' | 'saved' | 'preparing' | 'applied';

export interface SkillNode {
  id: string;
  name: string;
  category: 'Core' | 'Technical' | 'Build' | 'Career';
  currentLevel: number; // 0-100
  targetLevel: number; // 0-100
  dailyTask: string;
  resourceTitle: string;
  resourceUrl: string;
}

export interface RoadmapMilestone {
  id: string;
  title: string;
  description: string;
  timeframe: MilestoneTimeframe;
  estimatedWeeks: number;
  linkedSkillIds: string[];
  deliverable: string;
}

export interface ProjectBlueprint {
  id: string;
  title: string;
  problemStatement: string;
  techStack: string[];
  difficulty: 'Starter' | 'Intermediate' | 'Capstone';
  estimatedHours: number;
  steps: string[];
  githubShowcaseTip: string;
}

export interface OpportunityItem {
  id: string;
  title: string;
  organizer: string;
  category: OpportunityCategory;
  eligibleStages: StudentStage[];
  requiredSkills: string[];
  minReadiness: number;
  deadlineDays: number;
  mode: 'In-Person' | 'Online' | 'Hybrid';
  reward: string;
  url: string;
}

export interface WeeklyActionItem {
  id: string;
  pillar: 'Learn' | 'Build' | 'Apply';
  title: string;
  minutes: number;
  reason: string;
  completed: boolean;
}

export interface ProposedAgentChange {
  id: string;
  summary: string;
  rationale: string;
  milestoneToAdd: RoadmapMilestone;
}

export interface AgentPlanResponse {
  agentHeadline: string;
  proactiveNudge: string;
  weeklyActions: WeeklyActionItem[];
  proposedChange?: ProposedAgentChange;
}

export interface CareerPathRecommendation {
  id: string;
  title: string;
  streamOrTrack: string;
  matchScore: number;
  whyItFits: string;
  nextThreeActions: string[];
  emergingOutlook: string;
}

export interface AssessmentProfileInput {
  analyticalInterest: number; // 1-5
  buildingInterest: number; // 1-5
  creativeDesignInterest: number; // 1-5
  biologyHealthInterest: number; // 1-5
  businessFinanceInterest: number; // 1-5
  preferredWorkStyle: 'systems' | 'people' | 'research' | 'product';
  mathComfort: 'high' | 'moderate' | 'building';
}

export interface StudentProfile {
  id: string;
  name: string;
  stage: StudentStage;
  stageLabel: string;
  location: string;
  currentAcademic: string;
  targetCareer: string;
  interests: string[];
  weeklyHours: number;
  completedMilestoneIds: string[];
  completedActionIds: string[];
  applicationStatuses: Record<string, ApplicationStatus>;
  skills: SkillNode[];
  roadmap: RoadmapMilestone[];
  activeProject: ProjectBlueprint;
  weeklyPlan: AgentPlanResponse;
}

export interface ReadinessMetrics {
  overallReadiness: number;
  milestoneProgress: number;
  completedMilestones: number;
  totalMilestones: number;
  skillCoverage: number;
  weeklyProgress: number;
  nextActionFocus: string;
}

export interface OpportunityEligibility {
  eligible: boolean;
  statusLabel: 'Eligible Now' | 'Close Match' | 'Build Foundation First';
  gapReason: string;
  matchScore: number;
}

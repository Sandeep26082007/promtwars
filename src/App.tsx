import React, { useEffect, useMemo, useState } from 'react';
import { BuildLearnPanel } from './components/BuildLearnPanel.tsx';
import { CareerAgentRail } from './components/CareerAgentRail.tsx';
import { DiscoverPanel } from './components/DiscoverPanel.tsx';
import { JourneyStrip } from './components/JourneyStrip.tsx';
import { OpportunitiesPanel } from './components/OpportunitiesPanel.tsx';
import { OverviewPanel } from './components/OverviewPanel.tsx';
import { ProfileModal } from './components/ProfileModal.tsx';
import { RoadmapPanel } from './components/RoadmapPanel.tsx';
import { TopBar } from './components/TopBar.tsx';
import {
  computeReadinessMetrics,
  PRESET_JOURNEY_STAGES,
  STAGE_LABELS,
} from './shared/careerEngine.ts';
import type {
  AgentPlanResponse,
  ApplicationStatus,
  ProjectBlueprint,
  RoadmapMilestone,
  StudentProfile,
  StudentStage,
  WorkspaceTab,
} from './shared/careerSchema.ts';

const STORAGE_KEY = 'pathcraft_career_os_v1';

function loadInitialProfiles(): Record<StudentStage, StudentProfile> {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<Record<StudentStage, StudentProfile>>;
        if (parsed && parsed.class10 && parsed.undergrad) {
          return {
            ...PRESET_JOURNEY_STAGES,
            ...parsed,
          };
        }
      }
    }
  } catch {
    // Ignore storage read errors in restricted incognito environments
  }
  return PRESET_JOURNEY_STAGES;
}

export default function App() {
  const [profilesByStage, setProfilesByStage] =
    useState<Record<StudentStage, StudentProfile>>(loadInitialProfiles);
  const [activeStage, setActiveStage] = useState<StudentStage>('class10');
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('overview');
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [announcement, setAnnouncement] = useState('');

  const profile = profilesByStage[activeStage];

  useEffect(() => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profilesByStage));
      }
    } catch {
      // Safe fallback when storage is unavailable
    }
  }, [profilesByStage]);

  const metrics = useMemo(() => computeReadinessMetrics(profile), [profile]);

  const updateActiveProfile = (updater: (prev: StudentProfile) => StudentProfile) => {
    setProfilesByStage((prev) => ({
      ...prev,
      [activeStage]: updater(prev[activeStage]),
    }));
  };

  const handleSelectStage = (stage: StudentStage) => {
    setActiveStage(stage);
    setAnnouncement(`Switched journey view to ${STAGE_LABELS[stage]}.`);
  };

  const handleToggleMilestone = (milestoneId: string) => {
    updateActiveProfile((prev) => {
      const exists = prev.completedMilestoneIds.includes(milestoneId);
      const nextIds = exists
        ? prev.completedMilestoneIds.filter((id) => id !== milestoneId)
        : [...prev.completedMilestoneIds, milestoneId];
      setAnnouncement(exists ? 'Milestone marked in progress.' : 'Milestone marked complete.');
      return {
        ...prev,
        completedMilestoneIds: nextIds,
      };
    });
  };

  const handleToggleWeeklyAction = (actionId: string) => {
    updateActiveProfile((prev) => {
      const nextActions = prev.weeklyPlan.weeklyActions.map((act) =>
        act.id === actionId ? { ...act, completed: !act.completed } : act
      );
      const exists = prev.completedActionIds.includes(actionId);
      const nextActionIds = exists
        ? prev.completedActionIds.filter((id) => id !== actionId)
        : [...prev.completedActionIds, actionId];

      return {
        ...prev,
        completedActionIds: nextActionIds,
        weeklyPlan: {
          ...prev.weeklyPlan,
          weeklyActions: nextActions,
        },
      };
    });
  };

  const handleBoostSkill = (skillId: string, delta: number) => {
    updateActiveProfile((prev) => ({
      ...prev,
      skills: prev.skills.map((skill) =>
        skill.id === skillId
          ? { ...skill, currentLevel: Math.min(100, skill.currentLevel + delta) }
          : skill
      ),
    }));
    setAnnouncement('Logged skill practice session.');
  };

  const handleUpdateProject = (project: ProjectBlueprint) => {
    updateActiveProfile((prev) => ({
      ...prev,
      activeProject: project,
    }));
    setAnnouncement(`Updated active project blueprint: ${project.title}`);
  };

  const handleReplaceRoadmap = (milestones: RoadmapMilestone[]) => {
    updateActiveProfile((prev) => ({
      ...prev,
      roadmap: milestones,
      completedMilestoneIds: [],
    }));
    setAnnouncement('Adapted roadmap milestones to your target career.');
  };

  const handleApplyCareerGoal = (careerTitle: string) => {
    updateActiveProfile((prev) => ({
      ...prev,
      targetCareer: careerTitle,
    }));
    setAnnouncement(`Target career updated to ${careerTitle}.`);
  };

  const handleUpdateApplicationStatus = (opportunityId: string, status: ApplicationStatus) => {
    updateActiveProfile((prev) => ({
      ...prev,
      applicationStatuses: {
        ...prev.applicationStatuses,
        [opportunityId]: status,
      },
    }));
  };

  const handleUpdateWeeklyPlan = (plan: AgentPlanResponse) => {
    updateActiveProfile((prev) => ({
      ...prev,
      completedActionIds: [],
      weeklyPlan: plan,
    }));
    setAnnouncement('Personal Career Agent generated an updated weekly action plan.');
  };

  const handleApproveProposedMilestone = (milestone: RoadmapMilestone) => {
    updateActiveProfile((prev) => {
      const alreadyExists = prev.roadmap.some((m) => m.id === milestone.id);
      return {
        ...prev,
        roadmap: alreadyExists ? prev.roadmap : [milestone, ...prev.roadmap],
        weeklyPlan: {
          ...prev.weeklyPlan,
          proposedChange: undefined,
        },
      };
    });
    setAnnouncement(`Added "${milestone.title}" to your roadmap.`);
  };

  const handleDismissProposal = () => {
    updateActiveProfile((prev) => ({
      ...prev,
      weeklyPlan: {
        ...prev.weeklyPlan,
        proposedChange: undefined,
      },
    }));
  };

  const handleSaveProfile = (updates: {
    name: string;
    location: string;
    stage: StudentStage;
    currentAcademic: string;
    targetCareer: string;
    weeklyHours: number;
  }) => {
    setActiveStage(updates.stage);
    setProfilesByStage((prev) => ({
      ...prev,
      [updates.stage]: {
        ...prev[updates.stage],
        name: updates.name,
        location: updates.location,
        stage: updates.stage,
        stageLabel: STAGE_LABELS[updates.stage],
        currentAcademic: updates.currentAcademic,
        targetCareer: updates.targetCareer,
        weeklyHours: updates.weeklyHours,
      },
    }));
    setAnnouncement('Student profile saved.');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-blue-700 focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
      >
        Skip to main content
      </a>

      <div aria-live="polite" className="sr-only">
        {announcement}
      </div>

      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenProfileModal={() => setIsProfileOpen(true)}
      />

      <JourneyStrip profile={profile} onSelectStage={handleSelectStage} />

      <main
        id="main-content"
        className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6 lg:py-8"
      >
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-8">
            {activeTab === 'overview' && (
              <OverviewPanel
                profile={profile}
                metrics={metrics}
                onNavigateTab={setActiveTab}
                onToggleMilestone={handleToggleMilestone}
              />
            )}

            {activeTab === 'discover' && (
              <DiscoverPanel
                profile={profile}
                onApplyCareerGoal={handleApplyCareerGoal}
              />
            )}

            {activeTab === 'roadmap' && (
              <RoadmapPanel
                profile={profile}
                onToggleMilestone={handleToggleMilestone}
                onReplaceRoadmap={handleReplaceRoadmap}
              />
            )}

            {activeTab === 'build' && (
              <BuildLearnPanel
                profile={profile}
                onBoostSkill={handleBoostSkill}
                onUpdateProject={handleUpdateProject}
              />
            )}

            {activeTab === 'opportunities' && (
              <OpportunitiesPanel
                profile={profile}
                metrics={metrics}
                onUpdateApplicationStatus={handleUpdateApplicationStatus}
              />
            )}
          </div>

          <div className="lg:col-span-4 lg:sticky lg:top-20">
            <CareerAgentRail
              profile={profile}
              metrics={metrics}
              onToggleWeeklyAction={handleToggleWeeklyAction}
              onUpdateWeeklyPlan={handleUpdateWeeklyPlan}
              onApproveProposedMilestone={handleApproveProposedMilestone}
              onDismissProposal={handleDismissProposal}
            />
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1400px] flex-col gap-2 px-4 py-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>Pathcraft Career OS — Open-access student career guidance without login walls.</p>
          <p>
            Active Stage: {STAGE_LABELS[profile.stage]} <span aria-hidden="true">·</span> Readiness{' '}
            <span className="font-mono tabular-nums text-slate-700">{metrics.overallReadiness}%</span>
          </p>
        </div>
      </footer>

      <ProfileModal
        key={profile.id + profile.stage}
        profile={profile}
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        onSaveProfile={handleSaveProfile}
      />
    </div>
  );
}

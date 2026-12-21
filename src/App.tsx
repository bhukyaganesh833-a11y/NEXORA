import React, { useState, useEffect } from 'react';
import { 
  AppNavigationTab, 
  DivisionId, 
  UserRole, 
  SoftwareProject, 
  AgentProfile, 
  AgentExecutionLog 
} from './types';
import { StorageService } from './services/storage';

// Enterprise Platform Components
import { EnterpriseSidebar } from './components/layout/EnterpriseSidebar';
import { EnterpriseTopNav } from './components/layout/EnterpriseTopNav';
import { MainDashboard } from './components/dashboard/MainDashboard';
import { ManagerAgentWorkspace } from './components/manager/ManagerAgentWorkspace';
import { AIAgentManagement } from './components/agents/AIAgentManagement';
import { FrontendAgentConsole } from './components/agents/FrontendAgentConsole';
import { BackendAgentConsole } from './components/agents/BackendAgentConsole';
import { TestingAgentConsole } from './components/agents/TestingAgentConsole';
import { ProjectProgressWorkflow } from './components/workflow/ProjectProgressWorkflow';
import { GeneratedFilesExplorer } from './components/files/GeneratedFilesExplorer';
import { TestingReportsView } from './components/testing/TestingReportsView';
import { ClientDeliveryWorkspace } from './components/delivery/ClientDeliveryWorkspace';
import { ProjectRequirementsView } from './components/projects/ProjectRequirementsView';
import { ProjectManagement } from './components/projects/ProjectManagement';
import { AgentWorkspace } from './components/workspace/AgentWorkspace';
import { ClientWorkspace } from './components/client/ClientWorkspace';
import { OrchestrationConsole } from './components/orchestrator/OrchestrationConsole';
import { ProjectFileManager } from './components/files/ProjectFileManager';
import { ClientAcquisitionDashboard } from './components/acquisition/ClientAcquisitionDashboard';
import { ClientCommunicationCenter } from './components/communication/ClientCommunicationCenter';

// Enterprise Divisions & Hub (Preserving 100% of Dual-Division Features)
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { CommandSearchStrip } from './components/layout/CommandSearchStrip';
import { FilterSidebar } from './components/layout/FilterSidebar';
import { HomeHub } from './components/home/HomeHub';
import { AIDivisionDashboard } from './components/ai-division/AIDivisionDashboard';
import { InternshipDashboard } from './components/internship-division/InternshipDashboard';
import { CEODashboard } from './components/ceo/CEODashboard';
import { NEXORAChatAssistant } from './components/ai-assistant/NEXORAChatAssistant';

export default function App() {
  // Primary Platform Navigation
  const [activeTab, setActiveTab] = useState<AppNavigationTab>('dashboard');
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentRole, setCurrentRole] = useState<UserRole>('executive');
  const [isAssistantOpen, setIsAssistantOpen] = useState(false);
  const [triggerCreateProject, setTriggerCreateProject] = useState(false);
  const [selectedProjectIdForDetail, setSelectedProjectIdForDetail] = useState<string | undefined>(undefined);

  // Software Platform State
  const [softwareProjects, setSoftwareProjects] = useState<SoftwareProject[]>(() => StorageService.getSoftwareProjects());
  const [agentProfiles, setAgentProfiles] = useState<AgentProfile[]>(() => StorageService.getAgentProfiles());
  const [agentLogs, setAgentLogs] = useState<AgentExecutionLog[]>(() => StorageService.getAgentLogs());

  // Divisions Hub State (Commercial & Internship Divisions)
  const [activeDivision, setActiveDivision] = useState<DivisionId>('hub');
  const [isDarkMode, setIsDarkMode] = useState(true);
  const [selectedTier, setSelectedTier] = useState('enterprise');
  const [selectedTrackOrAgent, setSelectedTrackOrAgent] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [budgetRangeMax, setBudgetRangeMax] = useState(75000);
  const [selectedCapabilities, setSelectedCapabilities] = useState<string[]>([
    'Autonomous Multi-Turn Triage',
    'SOC-2 Type II Signed Audit',
  ]);

  // Existing Division Entities State
  const [enquiries, setEnquiries] = useState(() => StorageService.getEnquiries());
  const [leads, setLeads] = useState(() => StorageService.getLeads());
  const [products, setProducts] = useState(() => StorageService.getProducts());
  const [handovers, setHandovers] = useState(() => StorageService.getHandovers());
  const [applications, setApplications] = useState(() => StorageService.getApplications());
  const [teams, setTeams] = useState(() => StorageService.getTeams());
  const [mentors, setMentors] = useState(() => StorageService.getMentors());
  const [tasks, setTasks] = useState(() => StorageService.getTasks());
  const [submissions, setSubmissions] = useState(() => StorageService.getSubmissions());
  const [subscriptions, setSubscriptions] = useState(() => StorageService.getSubscriptions());

  // Force dark enterprise theme by default
  useEffect(() => {
    document.documentElement.classList.add('dark');
  }, []);

  // Synchronize and refresh state across all modules
  const refreshAllState = () => {
    setSoftwareProjects(StorageService.getSoftwareProjects());
    setAgentProfiles(StorageService.getAgentProfiles());
    setAgentLogs(StorageService.getAgentLogs());
    setEnquiries(StorageService.getEnquiries());
    setLeads(StorageService.getLeads());
    setProducts(StorageService.getProducts());
    setHandovers(StorageService.getHandovers());
    setApplications(StorageService.getApplications());
    setTeams(StorageService.getTeams());
    setMentors(StorageService.getMentors());
    setTasks(StorageService.getTasks());
    setSubmissions(StorageService.getSubmissions());
    setSubscriptions(StorageService.getSubscriptions());
  };

  useEffect(() => {
    const handleStorageUpdate = () => {
      refreshAllState();
    };
    window.addEventListener('nexora-storage-updated', handleStorageUpdate);
    return () => window.removeEventListener('nexora-storage-updated', handleStorageUpdate);
  }, []);

  const handleChangeRole = (role: UserRole) => {
    setCurrentRole(role);
    StorageService.updateUserRole(role);
  };

  const handleOpenNewProject = () => {
    setActiveTab('projects');
    setTriggerCreateProject(true);
  };

  const handleSelectProjectFromDashboard = (project: SoftwareProject) => {
    setSelectedProjectIdForDetail(project.id);
    setActiveTab('projects');
  };

  const handleToggleCapability = (cap: string) => {
    if (selectedCapabilities.includes(cap)) {
      setSelectedCapabilities(selectedCapabilities.filter((c) => c !== cap));
    } else {
      setSelectedCapabilities([...selectedCapabilities, cap]);
    }
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedStatus('all');
    setSelectedTrackOrAgent('all');
    setBudgetRangeMax(75000);
    setSelectedCapabilities([]);
  };

  const projectStats = StorageService.getProjectStats();

  return (
    <div className="min-h-screen bg-[#060a14] text-slate-100 flex overflow-x-hidden font-sans">
      {/* Desktop Collapsible Enterprise Sidebar */}
      <div className="hidden lg:block shrink-0">
        <EnterpriseSidebar
          activeTab={activeTab}
          onSelectTab={(tab) => {
            setActiveTab(tab);
            if (tab !== 'projects') setSelectedProjectIdForDetail(undefined);
          }}
          totalProjectsCount={projectStats.total}
          activeProjectsCount={projectStats.active}
          isCollapsed={isSidebarCollapsed}
          onToggleCollapsed={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
          onOpenNewProject={handleOpenNewProject}
        />
      </div>

      {/* Mobile Sidebar Overlay Drawer */}
      {isMobileSidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/80 backdrop-blur-sm"
            onClick={() => setIsMobileSidebarOpen(false)}
          />
          <div className="relative z-50 w-72 h-full bg-[#080d1a] border-r border-slate-800">
            <EnterpriseSidebar
              activeTab={activeTab}
              onSelectTab={(tab) => {
                setActiveTab(tab);
                setIsMobileSidebarOpen(false);
                if (tab !== 'projects') setSelectedProjectIdForDetail(undefined);
              }}
              totalProjectsCount={projectStats.total}
              activeProjectsCount={projectStats.active}
              isCollapsed={false}
              onToggleCollapsed={() => setIsMobileSidebarOpen(false)}
              onOpenNewProject={() => {
                setIsMobileSidebarOpen(false);
                handleOpenNewProject();
              }}
            />
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 bg-[#060a14]">
        {/* Top Navigation Header */}
        <EnterpriseTopNav
          activeTab={activeTab}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onOpenNewProject={handleOpenNewProject}
          onOpenAssistant={() => setIsAssistantOpen(true)}
          currentRole={currentRole}
          onChangeRole={handleChangeRole}
          onToggleMobileSidebar={() => setIsMobileSidebarOpen(!isMobileSidebarOpen)}
        />

        {/* Viewport Content Router */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          {/* 1. DASHBOARD OVERVIEW */}
          {activeTab === 'dashboard' && (
            <MainDashboard
              projects={softwareProjects}
              agents={agentProfiles}
              logs={agentLogs}
              searchQuery={searchQuery}
              onNavigateTab={(tab) => {
                setActiveTab(tab);
                if (tab !== 'projects') setSelectedProjectIdForDetail(undefined);
              }}
              onOpenNewProject={handleOpenNewProject}
              onSelectProject={handleSelectProjectFromDashboard}
            />
          )}

          {/* MULTI-AGENT ORCHESTRATOR (9-STEP COORDINATED WORKFLOW) */}
          {activeTab === 'orchestrator' && (
            <OrchestrationConsole
              projects={softwareProjects}
              activeProjectId={selectedProjectIdForDetail}
              onRefreshData={refreshAllState}
              onOpenNewProject={handleOpenNewProject}
              onNavigateToFiles={() => setActiveTab('generated_files')}
              onNavigateToDelivery={() => setActiveTab('client_delivery')}
            />
          )}

          {/* 2. CREATE NEW PROJECT */}
          {activeTab === 'create_project' && (
            <ProjectManagement
              projects={softwareProjects}
              onRefreshData={refreshAllState}
              selectedProjectId={selectedProjectIdForDetail}
              onClearSelectedProject={() => setSelectedProjectIdForDetail(undefined)}
              openCreateModal={true}
              onResetCreateModal={() => setActiveTab('projects')}
              globalSearchQuery={searchQuery}
            />
          )}

          {/* 3. PROJECT REQUIREMENTS */}
          {activeTab === 'requirements' && (
            <ProjectRequirementsView
              projects={softwareProjects}
              activeProjectId={selectedProjectIdForDetail}
              onRefreshData={refreshAllState}
              onNavigateToManager={() => setActiveTab('agent_manager')}
              onNavigateToCreate={handleOpenNewProject}
            />
          )}

          {/* 4. AI AGENT TEAM OVERVIEW */}
          {(activeTab === 'agents_team' || activeTab === 'agents') && (
            <AIAgentManagement
              agents={agentProfiles}
              projects={softwareProjects}
              onRefreshData={refreshAllState}
              onNavigateToWorkspace={() => setActiveTab('agent_workspace')}
              onNavigateToManagerWorkspace={() => setActiveTab('agent_manager')}
              onSelectAgent={(role) => {
                if (role === 'manager') setActiveTab('agent_manager');
                else if (role === 'frontend') setActiveTab('agent_frontend');
                else if (role === 'backend') setActiveTab('agent_backend');
                else if (role === 'testing') setActiveTab('agent_testing');
              }}
            />
          )}

          {/* 5. FRONTEND AGENT CONSOLE */}
          {activeTab === 'agent_frontend' && (
            <FrontendAgentConsole
              projects={softwareProjects}
              activeProjectId={selectedProjectIdForDetail}
              onRefreshData={refreshAllState}
              onNavigateToFiles={() => setActiveTab('generated_files')}
            />
          )}

          {/* 6. BACKEND AGENT CONSOLE */}
          {activeTab === 'agent_backend' && (
            <BackendAgentConsole
              projects={softwareProjects}
              activeProjectId={selectedProjectIdForDetail}
              onRefreshData={refreshAllState}
              onNavigateToFiles={() => setActiveTab('generated_files')}
            />
          )}

          {/* 7. TESTING AGENT CONSOLE */}
          {activeTab === 'agent_testing' && (
            <TestingAgentConsole
              projects={softwareProjects}
              activeProjectId={selectedProjectIdForDetail}
              onRefreshData={refreshAllState}
              onNavigateToReports={() => setActiveTab('testing_reports')}
            />
          )}

          {/* 8. MANAGER AGENT WORKSPACE */}
          {(activeTab === 'agent_manager' || activeTab === 'manager_agent') && (
            <ManagerAgentWorkspace
              projects={softwareProjects}
              agents={agentProfiles}
              logs={agentLogs}
              onRefreshData={refreshAllState}
              onNavigateToProjects={() => setActiveTab('projects')}
              onNavigateToWorkspace={() => setActiveTab('agent_workspace')}
              initialProjectId={selectedProjectIdForDetail}
            />
          )}

          {/* 9. PROJECT PROGRESS WORKFLOW */}
          {activeTab === 'workflow_progress' && (
            <ProjectProgressWorkflow
              projects={softwareProjects}
              activeProjectId={selectedProjectIdForDetail}
              onRefreshData={refreshAllState}
              onNavigateToAgent={(agent) => {
                if (agent === 'manager') setActiveTab('agent_manager');
                else if (agent === 'frontend') setActiveTab('agent_frontend');
                else if (agent === 'backend') setActiveTab('agent_backend');
                else if (agent === 'testing') setActiveTab('agent_testing');
              }}
              onNavigateToFiles={() => setActiveTab('generated_files')}
              onNavigateToTesting={() => setActiveTab('testing_reports')}
              onNavigateToDelivery={() => setActiveTab('client_delivery')}
            />
          )}

          {/* 10. GENERATED FILES EXPLORER */}
          {activeTab === 'generated_files' && (
            <GeneratedFilesExplorer
              projects={softwareProjects}
              activeProjectId={selectedProjectIdForDetail}
              onRefreshData={refreshAllState}
              onNavigateToAgent={(agent) => {
                if (agent === 'manager') setActiveTab('agent_manager');
                else if (agent === 'frontend') setActiveTab('agent_frontend');
                else if (agent === 'backend') setActiveTab('agent_backend');
                else if (agent === 'testing') setActiveTab('agent_testing');
              }}
            />
          )}

          {/* 10B. PROJECT FILE MANAGEMENT SYSTEM */}
          {activeTab === 'project_files' && (
            <ProjectFileManager
              projects={softwareProjects}
              activeProjectId={selectedProjectIdForDetail}
              onRefreshData={refreshAllState}
              onOpenNewProject={handleOpenNewProject}
              onNavigateToOrchestrator={() => setActiveTab('orchestrator')}
            />
          )}

          {/* 11. TESTING REPORTS */}
          {activeTab === 'testing_reports' && (
            <TestingReportsView
              projects={softwareProjects}
              activeProjectId={selectedProjectIdForDetail}
              onRefreshData={refreshAllState}
              onNavigateToConsole={() => setActiveTab('agent_testing')}
            />
          )}

          {/* 12. CLIENT DELIVERY */}
          {activeTab === 'client_delivery' && (
            <ClientDeliveryWorkspace
              projects={softwareProjects}
              activeProjectId={selectedProjectIdForDetail}
              onRefreshData={refreshAllState}
              onNavigateToFiles={() => setActiveTab('generated_files')}
              onNavigateToFileManager={() => setActiveTab('project_files')}
              onNavigateToTesting={() => setActiveTab('testing_reports')}
            />
          )}

          {/* 13. CLIENT ACQUISITION & SELLBIRD INTEGRATION */}
          {activeTab === 'client_acquisition' && (
            <ClientAcquisitionDashboard initialView="pipeline" />
          )}

          {activeTab === 'sellbird_settings' && (
            <ClientAcquisitionDashboard initialView="settings" />
          )}

          {activeTab === 'client_communication' && (
            <ClientCommunicationCenter />
          )}

          {/* PROJECT MANAGEMENT */}
          {activeTab === 'projects' && (
            <ProjectManagement
              projects={softwareProjects}
              onRefreshData={refreshAllState}
              selectedProjectId={selectedProjectIdForDetail}
              onClearSelectedProject={() => setSelectedProjectIdForDetail(undefined)}
              openCreateModal={triggerCreateProject}
              onResetCreateModal={() => setTriggerCreateProject(false)}
              globalSearchQuery={searchQuery}
            />
          )}

          {/* AGENT WORKSPACE */}
          {activeTab === 'agent_workspace' && (
            <AgentWorkspace
              projects={softwareProjects}
              agents={agentProfiles}
              logs={agentLogs}
              onRefresh={refreshAllState}
              onNavigateToProject={(id) => {
                setSelectedProjectIdForDetail(id);
                setActiveTab('projects');
              }}
            />
          )}

          {/* CLIENT WORKSPACE */}
          {activeTab === 'client_workspace' && (
            <ClientWorkspace
              projects={softwareProjects}
              onRefreshData={refreshAllState}
              onOpenNewProject={handleOpenNewProject}
            />
          )}

          {/* TAB 6: DIVISIONS HUB (Full preservation of existing Dual-Division & CEO Portal) */}
          {activeTab === 'divisions_hub' && (
            <div className="bg-[#090d19] rounded-3xl border border-slate-800 shadow-xl overflow-hidden flex flex-col">
              {/* Dual-Division Navbar */}
              <Navbar
                activeDivision={activeDivision}
                onSelectDivision={setActiveDivision}
                currentRole={currentRole}
                onChangeRole={handleChangeRole}
                onOpenAssistant={() => setIsAssistantOpen(true)}
                enquiriesCount={enquiries.length}
                leadsCount={leads.length}
                applicationsCount={applications.length}
                isDarkMode={isDarkMode}
                onToggleTheme={() => setIsDarkMode(!isDarkMode)}
              />

              <div className="p-4 sm:p-6 space-y-6">
                <CommandSearchStrip
                  activeDivision={activeDivision}
                  onSelectDivision={setActiveDivision}
                  searchQuery={searchQuery}
                  onSearchChange={setSearchQuery}
                  selectedTier={selectedTier}
                  onTierChange={setSelectedTier}
                  selectedTrackOrAgent={selectedTrackOrAgent}
                  onTrackOrAgentChange={setSelectedTrackOrAgent}
                  onQuickSearchSubmit={() => {}}
                  onOpenAssistant={() => setIsAssistantOpen(true)}
                />

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  <aside className="lg:col-span-3 lg:sticky lg:top-20 space-y-4">
                    <FilterSidebar
                      activeDivision={activeDivision}
                      selectedStatus={selectedStatus}
                      onStatusChange={setSelectedStatus}
                      selectedCapabilities={selectedCapabilities}
                      onToggleCapability={handleToggleCapability}
                      onResetFilters={handleResetFilters}
                      onApplyFilters={() => {}}
                      budgetRangeMax={budgetRangeMax}
                      onBudgetRangeChange={setBudgetRangeMax}
                    />
                  </aside>

                  <main className="lg:col-span-9 space-y-6">
                    {activeDivision === 'hub' && (
                      <HomeHub
                        onSelectDivision={setActiveDivision}
                        onOpenAssistant={() => setIsAssistantOpen(true)}
                        enquiriesCount={enquiries.length}
                        leadsCount={leads.length}
                        handoversCount={handovers.length}
                        applicationsCount={applications.length}
                        teamsCount={teams.length}
                        submissionsCount={submissions.length}
                        currentRole={currentRole}
                        onNewEnquiry={() => setActiveDivision('ai_agent')}
                        onNewApplication={() => setActiveDivision('internship')}
                      />
                    )}

                    {activeDivision === 'ai_agent' && (
                      <AIDivisionDashboard
                        enquiries={enquiries}
                        leads={leads}
                        products={products}
                        handovers={handovers}
                        onRefreshData={refreshAllState}
                      />
                    )}

                    {activeDivision === 'internship' && (
                      <InternshipDashboard
                        applications={applications}
                        teams={teams}
                        mentors={mentors}
                        tasks={tasks}
                        submissions={submissions}
                        onRefreshData={refreshAllState}
                      />
                    )}

                    {activeDivision === 'ceo' && (
                      <CEODashboard
                        analytics={StorageService.getCEOAnalytics()}
                        subscriptions={subscriptions}
                        subscriptionPlans={StorageService.getSubscriptionPlans()}
                        leads={leads}
                        handovers={handovers}
                        teams={teams}
                        applications={applications}
                        onRefreshData={refreshAllState}
                        onNavigateDivision={(div) => setActiveDivision(div)}
                      />
                    )}
                  </main>
                </div>
              </div>

              <Footer onRefreshData={refreshAllState} />
            </div>
          )}
        </main>
      </div>

      {/* Universal Slide-Over AI Copilot Assistant */}
      <NEXORAChatAssistant
        isOpen={isAssistantOpen}
        onClose={() => setIsAssistantOpen(false)}
        activeDivision={activeDivision}
        userRole={currentRole}
        onNavigateDivision={setActiveDivision}
      />
    </div>
  );
}

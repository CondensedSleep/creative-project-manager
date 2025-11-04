import React, { useState } from 'react';
import { Project } from '../types';
import CreateProjectModal from './CreateProjectModal';

interface HeaderProps {
  projects: Project[];
  currentProject: Project | null;
  onProjectChange: (project: Project) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onRefresh: () => void;
  onOpenTagManager: () => void;
}

const Header: React.FC<HeaderProps> = ({
  projects,
  currentProject,
  onProjectChange,
  searchQuery,
  onSearchChange,
  onRefresh,
  onOpenTagManager,
}) => {
  const [isCreateProjectOpen, setIsCreateProjectOpen] = useState(false);

  const handleCreateProject = async (name: string, description: string) => {
    await window.electronAPI.createProject(name, description);
    onRefresh();
  };

  return (
    <header className="bg-[#252526] border-b border-[#3e3e42] px-4 py-2 flex items-center gap-4">
      <h1 className="text-sm font-semibold text-[#cccccc]">PROJECT MANAGER</h1>
      
      <select
        value={currentProject?.id || ''}
        onChange={(e) => {
          const project = projects.find(p => p.id === parseInt(e.target.value));
          if (project) onProjectChange(project);
        }}
        className="px-2 py-1 bg-[#3c3c3c] text-[#cccccc] text-sm border-none focus:outline-none focus:bg-[#4e4e4e]"
      >
        <option value="">Select Project</option>
        {projects.map(project => (
          <option key={project.id} value={project.id}>
            {project.name}
          </option>
        ))}
      </select>

      <button
        onClick={() => setIsCreateProjectOpen(true)}
        className="px-2 py-1 bg-[#0e639c] text-[#ffffff] text-xs hover:bg-[#1177bb] transition-colors"
      >
        + New Project
      </button>

      <input
        type="text"
        value={searchQuery}
        onChange={(e) => onSearchChange(e.target.value)}
        placeholder="Search..."
        className="flex-1 px-2 py-1 bg-[#3c3c3c] text-[#cccccc] text-sm border-none placeholder-[#6a6a6a] focus:outline-none focus:bg-[#4e4e4e]"
      />

      <button
        onClick={onOpenTagManager}
        className="px-2 py-1 bg-[#3c3c3c] text-[#cccccc] text-xs hover:bg-[#4e4e4e] transition-colors"
      >
        Tags
      </button>

      <CreateProjectModal
        isOpen={isCreateProjectOpen}
        onClose={() => setIsCreateProjectOpen(false)}
        onSubmit={handleCreateProject}
      />
    </header>
  );
};

export default Header;

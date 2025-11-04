import React, { useState, useEffect } from 'react';
import { DragDropContext, DropResult } from 'react-beautiful-dnd';
import Header from './components/Header';
import Timeline from './components/Timeline';
import Sidebar from './components/Sidebar';
import TagManager from './components/TagManager';
import EditTaskModal from './components/EditTaskModal';
import EditNoteModal from './components/EditNoteModal';
import EditMilestoneModal from './components/EditMilestoneModal';
import { Project, Milestone, Task, Note, Tag, Folder } from './types';

function App() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [currentProject, setCurrentProject] = useState<Project | null>(null);
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isTagManagerOpen, setIsTagManagerOpen] = useState(false);
  const [apiAvailable, setApiAvailable] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [editingMilestone, setEditingMilestone] = useState<Milestone | null>(null);

  useEffect(() => {
    // Check if electronAPI is available
    if (window.electronAPI) {
      setApiAvailable(true);
      loadProjects();
    } else {
      console.error('electronAPI is not available. Make sure the app is running in Electron.');
    }
  }, []);

  useEffect(() => {
    if (currentProject) {
      loadProjectData(currentProject.id);
    }
  }, [currentProject]);

  const loadProjects = async () => {
    const projects = await window.electronAPI.getProjects();
    setProjects(projects);
    if (projects.length > 0 && !currentProject) {
      setCurrentProject(projects[0]);
    }
  };

  const loadProjectData = async (projectId: number) => {
    const [milestones, tasks, notes, tags, folders] = await Promise.all([
      window.electronAPI.getMilestones(projectId),
      window.electronAPI.getTasks(projectId),
      window.electronAPI.getNotes(projectId),
      window.electronAPI.getTags(projectId),
      window.electronAPI.getFolders(projectId),
    ]);

    setMilestones(milestones);
    setTasks(tasks);
    setNotes(notes);
    setTags(tags);
    setFolders(folders);
  };

  const handleDragStart = (start: any) => {
    console.log('Drag started:', start);
  };

  const handleDragEnd = async (result: DropResult) => {
    const { source, destination, draggableId, type } = result;

    console.log('Drag ended:', { source, destination, draggableId, type });

    if (!destination) {
      console.log('No destination - drag cancelled');
      return;
    }
    if (source.droppableId === destination.droppableId && source.index === destination.index) {
      console.log('Same position - no change');
      return;
    }

    // Handle dragging tasks to milestones
    if (type === 'TASK') {
      const taskId = parseInt(draggableId.replace('task-', ''));
      console.log('Moving task:', taskId);
      
      if (destination.droppableId === 'tasks-list') {
        // Unlink from milestone
        console.log('Unlinking task from milestone');
        await window.electronAPI.unlinkTaskFromMilestone(taskId);
      } else if (destination.droppableId.startsWith('milestone-') && destination.droppableId.includes('-tasks')) {
        // Link to milestone - extract milestone ID from "milestone-X-tasks"
        const milestoneId = parseInt(destination.droppableId.split('-')[1]);
        console.log('Linking task to milestone:', milestoneId);
        await window.electronAPI.linkTaskToMilestone(taskId, milestoneId);
      }
      
      if (currentProject) {
        loadProjectData(currentProject.id);
      }
    }

    // Handle dragging notes to milestones
    if (type === 'NOTE') {
      const noteId = parseInt(draggableId.replace('note-', ''));
      console.log('Moving note:', noteId);
      
      if (destination.droppableId === 'notes-list') {
        // Unlink from milestone
        console.log('Unlinking note from milestone');
        await window.electronAPI.unlinkNoteFromMilestone(noteId);
      } else if (destination.droppableId.startsWith('milestone-') && destination.droppableId.includes('-notes')) {
        // Link to milestone - extract milestone ID from "milestone-X-notes"
        const milestoneId = parseInt(destination.droppableId.split('-')[1]);
        console.log('Linking note to milestone:', milestoneId);
        await window.electronAPI.linkNoteToMilestone(noteId, milestoneId);
      }
      
      if (currentProject) {
        loadProjectData(currentProject.id);
      }
    }
  };

  const handleEditTask = async (id: number, title: string, description: string, completed: boolean, tagIds: number[]) => {
    await window.electronAPI.updateTask(id, title, description, completed);
    await window.electronAPI.syncTaskTags(id, tagIds);
    if (currentProject) {
      loadProjectData(currentProject.id);
    }
  };

  const handleEditNote = async (id: number, title: string, content: string, tagIds: number[]) => {
    await window.electronAPI.updateNote(id, title, content);
    await window.electronAPI.syncNoteTags(id, tagIds);
    if (currentProject) {
      loadProjectData(currentProject.id);
    }
  };

  const handleEditMilestone = async (id: number, title: string, description: string, dueDate: string) => {
    await window.electronAPI.updateMilestone(id, title, description, dueDate);
    if (currentProject) {
      loadProjectData(currentProject.id);
    }
  };

  if (!apiAvailable) {
    return (
      <div className="h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-800 mb-2">Loading...</h1>
          <p className="text-gray-600">
            Please run this app through Electron.
            <br />
            Run: <code className="bg-gray-200 px-2 py-1 rounded">npm run dev</code>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-[#1e1e1e]">
      <Header
        projects={projects}
        currentProject={currentProject}
        onProjectChange={setCurrentProject}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onRefresh={loadProjects}
        onOpenTagManager={() => setIsTagManagerOpen(true)}
      />
      
      <DragDropContext onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
        <div className="flex-1 flex overflow-hidden">
          <Timeline
            milestones={milestones}
            tasks={tasks}
            notes={notes}
            onRefresh={() => currentProject && loadProjectData(currentProject.id)}
            currentProject={currentProject}
            onEditTask={setEditingTask}
            onEditNote={setEditingNote}
            onEditMilestone={setEditingMilestone}
          />
          
          <Sidebar
            tasks={tasks}
            notes={notes}
            folders={folders}
            tags={tags}
            onRefresh={() => currentProject && loadProjectData(currentProject.id)}
            currentProject={currentProject}
            searchQuery={searchQuery}
            onEditTask={setEditingTask}
            onEditNote={setEditingNote}
          />
        </div>
      </DragDropContext>

      <TagManager
        isOpen={isTagManagerOpen}
        onClose={() => setIsTagManagerOpen(false)}
        currentProject={currentProject}
        onRefresh={() => currentProject && loadProjectData(currentProject.id)}
      />

      <EditTaskModal
        isOpen={!!editingTask}
        onClose={() => setEditingTask(null)}
        task={editingTask}
        onSubmit={handleEditTask}
        projectId={currentProject?.id || null}
      />

      <EditNoteModal
        isOpen={!!editingNote}
        onClose={() => setEditingNote(null)}
        note={editingNote}
        onSubmit={handleEditNote}
        projectId={currentProject?.id || null}
      />

      <EditMilestoneModal
        isOpen={!!editingMilestone}
        onClose={() => setEditingMilestone(null)}
        milestone={editingMilestone}
        onSubmit={handleEditMilestone}
      />
    </div>
  );
}

export default App;

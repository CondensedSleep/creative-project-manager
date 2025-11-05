import React, { useState, useEffect } from 'react';
import { DragDropContext, DropResult } from 'react-beautiful-dnd';
import Header from './components/Header';
import Timeline from './components/Timeline';
import Sidebar from './components/Sidebar';
import TagManager from './components/TagManager';
import TaskModal from './components/TaskModal';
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

    console.log('=== Loaded project data ===');
    console.log('Tasks:', tasks.map((t: any) => ({ id: t.id, title: t.title, milestone_id: t.milestone_id, order_index: t.order_index })));
    console.log('Notes:', notes.map((n: any) => ({ id: n.id, title: n.title, milestone_id: n.milestone_id, order_index: n.order_index })));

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
    const { source, destination, draggableId } = result;

    if (!destination) {
      return;
    }
    
    if (source.droppableId === destination.droppableId && source.index === destination.index) {
      return;
    }

    console.log('=== Drag ended ===');
    console.log('Source:', source);
    console.log('Destination:', destination);
    console.log('DraggableId:', draggableId);

    // Parse draggableId to determine item type and ID
    // Format can be: "sidebar-task-123", "sidebar-note-456", "milestone-task-123", "milestone-note-456"
    let isTask: boolean;
    let itemId: number;
    
    if (draggableId.includes('task')) {
      isTask = true;
      itemId = parseInt(draggableId.split('-').pop()!);
    } else {
      isTask = false;
      itemId = parseInt(draggableId.split('-').pop()!);
    }
    
    console.log(`Parsed: isTask=${isTask}, itemId=${itemId}`);
    
    // Determine source and destination milestone IDs
    const sourceMilestoneId = source.droppableId.startsWith('milestone-') 
      ? parseInt(source.droppableId.replace('milestone-', ''))
      : null;
    
    const destMilestoneId = destination.droppableId.startsWith('milestone-')
      ? parseInt(destination.droppableId.replace('milestone-', ''))
      : null;
    
    // Check if source or destination is sidebar
    const sourceIsSidebar = source.droppableId === 'tasks-list' || source.droppableId === 'notes-list';
    const destIsSidebar = destination.droppableId === 'tasks-list' || destination.droppableId === 'notes-list';
    
    console.log(`Source milestone: ${sourceMilestoneId}, Dest milestone: ${destMilestoneId}`);
    console.log(`Source is sidebar: ${sourceIsSidebar}, Dest is sidebar: ${destIsSidebar}`);
    
    // Handle sidebar reordering (items stay in sidebar, just reorder)
    if (sourceIsSidebar && destIsSidebar && source.droppableId === destination.droppableId) {
      console.log('Reordering within sidebar');
      
      // Get ALL items in the sidebar (regardless of milestone assignment)
      const items = source.droppableId === 'tasks-list' 
        ? [...tasks]
        : [...notes];
      
      console.log(`Sidebar items before reorder:`, items.map((item: any) => ({ id: item.id, sidebar_order: item.sidebar_order_index })));
      
      if (items.length === 0) {
        console.log('No items to reorder');
        return;
      }
      
      // Remove the moved item
      const movedItemIndex = source.index;
      const allItems = [...items];
      
      if (movedItemIndex >= allItems.length || movedItemIndex < 0) {
        console.log('Invalid source index');
        return;
      }
      
      const [movedItem] = allItems.splice(movedItemIndex, 1);
      
      // Insert at new position
      allItems.splice(destination.index, 0, movedItem);
      
      // Prepare updates for ALL items with their new sidebar order (NOT milestone order)
      const updates = allItems.map((item: any, index: number) => ({
        id: item.id,
        orderIndex: index
      }));
      
      console.log('Sidebar updates:', updates);
      
      // Execute batch update for SIDEBAR order only
      if (isTask) {
        await window.electronAPI.batchUpdateSidebarTaskOrders(updates);
      } else {
        await window.electronAPI.batchUpdateSidebarNoteOrders(updates);
      }
      
      // Reload data
      if (currentProject) {
        await loadProjectData(currentProject.id);
      }
      return;
    }
    
    // Prevent dropping milestone items back into sidebar
    if (!sourceIsSidebar && destIsSidebar) {
      console.log('Cannot drop milestone items back into sidebar');
      return;
    }
    
    // If moving within the same milestone, just reorder
    if (sourceMilestoneId === destMilestoneId && sourceMilestoneId !== null) {
      console.log(`Reordering within milestone ${destMilestoneId}: moving item ${itemId} from index ${source.index} to ${destination.index}`);
      if (currentProject && destMilestoneId !== null) {
        await reorderMilestoneItems(destMilestoneId, itemId, destination.index, isTask, false);
      }
    } else {
      // Moving from sidebar to milestone, or between different milestones
      console.log(`Moving between locations: ${source.droppableId} -> ${destination.droppableId}`);
      
      // Update milestone assignment first
      if (isTask) {
        await window.electronAPI.updateTaskMilestone(itemId, destMilestoneId, destination.index);
      } else {
        await window.electronAPI.updateNoteMilestone(itemId, destMilestoneId, destination.index);
      }
      
      // Then reorder - pass true to indicate item is new to this milestone
      if (destMilestoneId && currentProject) {
        await reorderMilestoneItems(destMilestoneId, itemId, destination.index, isTask, true);
      }
    }
    
    // Reload data once at the end
    if (currentProject) {
      await loadProjectData(currentProject.id);
    }
  };

  const reorderMilestoneItems = async (milestoneId: number, movedItemId: number, newIndex: number, isTask: boolean, itemMovedFromElsewhere: boolean = false) => {
    console.log(`=== reorderMilestoneItems called ===`);
    console.log(`milestoneId: ${milestoneId}, movedItemId: ${movedItemId}, newIndex: ${newIndex}, isTask: ${isTask}, itemMovedFromElsewhere: ${itemMovedFromElsewhere}`);
    
    // Get all items in this milestone
    const milestoneTasks = tasks
      .filter((t: any) => t.milestone_id === milestoneId)
      .map((t: any) => ({ ...t, itemType: 'task' }));
    
    const milestoneNotes = notes
      .filter((n: any) => n.milestone_id === milestoneId)
      .map((n: any) => ({ ...n, itemType: 'note' }));
    
    console.log(`Found ${milestoneTasks.length} tasks and ${milestoneNotes.length} notes in milestone`);
    
    // Combine and sort by current order_index
    let allItems = [...milestoneTasks, ...milestoneNotes]
      .sort((a: any, b: any) => a.order_index - b.order_index);
    
    console.log(`All items before reorder:`, allItems.map((item: any) => ({ id: item.id, type: item.itemType, order: item.order_index })));
    
    // Remove the moved item from its current position (only if it's already in this milestone)
    const movedItemIndex = allItems.findIndex((item: any) => 
      item.id === movedItemId && item.itemType === (isTask ? 'task' : 'note')
    );
    
    console.log(`Found moved item at index: ${movedItemIndex}`);
    
    if (movedItemIndex !== -1) {
      const [movedItem] = allItems.splice(movedItemIndex, 1);
      // Insert at new position
      allItems.splice(newIndex, 0, movedItem);
    } else if (itemMovedFromElsewhere) {
      // Item is being added to this milestone for the first time
      console.log(`Item not found in current state (moved from elsewhere), will be picked up on reload`);
      // Don't add it manually here - it's already in the database with the correct milestone_id
      // Just return and let the reload handle it
      return;
    }
    
    console.log(`All items after reorder:`, allItems.map((item: any) => ({ id: item.id, type: item.itemType, order: item.order_index })));
    
    // Prepare batch updates
    const taskUpdates: Array<{ id: number, milestoneId: number, orderIndex: number }> = [];
    const noteUpdates: Array<{ id: number, milestoneId: number, orderIndex: number }> = [];
    
    for (let i = 0; i < allItems.length; i++) {
      const item = allItems[i];
      if (item.order_index !== i) {
        if (item.itemType === 'task') {
          taskUpdates.push({ id: item.id, milestoneId, orderIndex: i });
        } else {
          noteUpdates.push({ id: item.id, milestoneId, orderIndex: i });
        }
      }
    }
    
    console.log(`Task updates:`, taskUpdates);
    console.log(`Note updates:`, noteUpdates);
    
    // Execute batch updates
    if (taskUpdates.length > 0) {
      await window.electronAPI.batchUpdateTaskOrders(taskUpdates);
    }
    if (noteUpdates.length > 0) {
      await window.electronAPI.batchUpdateNoteOrders(noteUpdates);
    }
  };

  const handleTaskSubmit = async (title: string, description: string, tagIds: number[], subtasks: any[], taskId?: number, completed?: boolean) => {
    if (taskId) {
      // Editing
      await window.electronAPI.updateTask(taskId, title, description, completed || false);
      await window.electronAPI.syncTaskTags(taskId, tagIds);
      
      // Delete all existing subtasks and recreate them
      await window.electronAPI.deleteAllSubtasksForTask(taskId);
      for (let i = 0; i < subtasks.length; i++) {
        const subtask = subtasks[i];
        const subtaskId = await window.electronAPI.createSubtask(taskId, subtask.title, i, undefined);
        
        // Create nested subtasks
        for (let j = 0; j < subtask.subtasks.length; j++) {
          await window.electronAPI.createSubtask(taskId, subtask.subtasks[j].title, j, subtaskId as number);
        }
      }
    }
    // Note: Creating is handled in Sidebar
    if (currentProject) {
      loadProjectData(currentProject.id);
    }
    setEditingTask(null);
  };

  const handleEditNote = async (id: number, title: string, content: string, tagIds: number[]) => {
    await window.electronAPI.updateNote(id, title, content);
    await window.electronAPI.syncNoteTags(id, tagIds);
    if (currentProject) {
      loadProjectData(currentProject.id);
    }
  };

  const handleEditMilestone = async (id: number, title: string, description: string, startDate: string | null, endDate: string | null) => {
    await window.electronAPI.updateMilestone(id, title, description, startDate, endDate);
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

      <TaskModal
        isOpen={!!editingTask}
        onClose={() => setEditingTask(null)}
        task={editingTask}
        onSubmit={handleTaskSubmit}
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

import React, { useState } from 'react';
import { Droppable, Draggable } from 'react-beautiful-dnd';
import { Task, Note, Folder, Tag, Project } from '../types';
import TaskModal from './TaskModal';
import CreateNoteModal from './CreateNoteModal';
import ViewNoteModal from './ViewNoteModal';

interface SidebarProps {
  tasks: Task[];
  notes: Note[];
  folders: Folder[];
  tags: Tag[];
  onRefresh: () => void;
  currentProject: Project | null;
  searchQuery: string;
  onEditNote: (note: Note) => void;
}

const Sidebar: React.FC<SidebarProps> = ({
  tasks,
  notes,
  onRefresh,
  currentProject,
  searchQuery,
  onEditNote,
}) => {
  const [isCreateTaskOpen, setIsCreateTaskOpen] = useState(false);
  const [isCreateNoteOpen, setIsCreateNoteOpen] = useState(false);
  const [viewNoteModalOpen, setViewNoteModalOpen] = useState(false);
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  const handleCreateTask = async (title: string, description: string, tagIds: number[], subtasks: any[]) => {
    if (!currentProject) return;
    const taskId = await window.electronAPI.createTask(currentProject.id, title, description);
    
    for (const tagId of tagIds) {
      await window.electronAPI.addTagToTask(taskId as number, tagId);
    }

    // Create subtasks
    for (let i = 0; i < subtasks.length; i++) {
      const subtask = subtasks[i];
      const subtaskId = await window.electronAPI.createSubtask(taskId as number, subtask.title, i, undefined);
      
      // Create nested subtasks
      for (let j = 0; j < subtask.subtasks.length; j++) {
        await window.electronAPI.createSubtask(taskId as number, subtask.subtasks[j].title, j, subtaskId as number);
      }
    }
    
    onRefresh();
  };

  const handleTaskSubmit = async (title: string, description: string, tagIds: number[], subtasks: any[], taskId?: number, completed?: boolean) => {
    if (taskId) {
      // Editing existing task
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
    } else {
      // Creating new task
      await handleCreateTask(title, description, tagIds, subtasks);
      return;
    }
    onRefresh();
  };

  const handleCreateNote = async (title: string, content: string, tagIds: number[]) => {
    if (!currentProject) return;
    const noteId = await window.electronAPI.createNote(currentProject.id, title, content);
    
    for (const tagId of tagIds) {
      await window.electronAPI.addTagToNote(noteId as number, tagId);
    }
    
    onRefresh();
  };

  const filterBySearch = (items: (Task | Note)[]) => {
    if (!searchQuery) return items;
    return items.filter(item =>
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ('description' in item && item.description?.toLowerCase().includes(searchQuery.toLowerCase())) ||
      ('content' in item && item.content?.toLowerCase().includes(searchQuery.toLowerCase()))
    );
  };

  const filteredTasks = filterBySearch(tasks) as Task[];
  const filteredNotes = filterBySearch(notes) as Note[];

  return (
    <div className="w-80 bg-[#252526] border-l border-[#3e3e42] flex flex-col text-sm">
      <div className="flex-1 overflow-y-auto">
        <div className="flex items-center justify-between px-3 py-2 bg-[#2d2d30] border-b border-[#3e3e42]">
          <h3 className="text-xs font-semibold text-[#cccccc] uppercase tracking-wide">Tasks</h3>
          <button onClick={() => setIsCreateTaskOpen(true)} className="text-[#cccccc] hover:text-white text-lg leading-none" title="Add Task">+</button>
        </div>
        <Droppable droppableId="tasks-list">
          {(provided, snapshot) => (
            <div ref={provided.innerRef} {...provided.droppableProps} className={`min-h-[100px] ${snapshot.isDraggingOver ? 'bg-[#2a2d2e]' : ''}`}>
              {filteredTasks.map((task, index) => (
                <Draggable key={task.id} draggableId={`sidebar-task-${task.id}`} index={index}>
                  {(provided, snapshot) => (
                    <div>
                      <div ref={provided.innerRef} {...provided.draggableProps} className={`flex items-start gap-2 px-3 py-1.5 border-b border-[#3e3e42] hover:bg-[#2a2d2e] ${snapshot.isDragging ? 'bg-[#2a2d2e]' : ''}`}>
                        <div {...provided.dragHandleProps} className="cursor-grab active:cursor-grabbing text-[#6a6a6a] hover:text-[#cccccc] mt-0.5 text-xs flex-shrink-0" title="Drag to milestone">⋮⋮</div>
                        <input type="checkbox" checked={task.completed} onChange={async (e) => { e.stopPropagation(); await window.electronAPI.updateTask(task.id, task.title, task.description, !task.completed); onRefresh(); }} className="w-4 h-4 flex-shrink-0 cursor-pointer bg-[#3c3c3c] border border-[#6a6a6a] rounded appearance-none checked:bg-[#6a6a6a] checked:border-[#6a6a6a]" style={{ marginTop: '2px' }} />
                        <div className="flex-1 min-w-0 flex items-center gap-2">
                          <p className={`text-[13px] flex-1 min-w-0 ${task.completed ? 'line-through text-[#6a6a6a]' : 'text-[#cccccc]'}`}>{task.title}</p>
                          {task.tags.length > 0 && (
                            <div className="flex flex-wrap gap-1 justify-end">
                              {task.tags.map(tag => (<span key={tag.id} className="text-[10px] px-1 py-0.5" style={{ backgroundColor: tag.color + '40', color: tag.color }}>{tag.name}</span>))}
                            </div>
                          )}
                        </div>
                        <div className="flex gap-1 flex-shrink-0">
                          <button onClick={(e) => { e.stopPropagation(); setEditingTask(task); }} className="text-[#cccccc] hover:text-white text-xs px-1" title="Edit task">✎</button>
                          <button onClick={async (e) => { e.stopPropagation(); if (window.confirm('Delete this task?')) { await window.electronAPI.deleteTask(task.id); onRefresh(); }}} className="text-[#cccccc] hover:text-[#f48771] text-xs">×</button>
                        </div>
                      </div>
                      {/* Render subtasks inside the draggable container */}
                      {task.subtasks && task.subtasks.length > 0 && (
                        <div className="ml-8">
                          {task.subtasks.map((subtask) => (
                            <div key={subtask.id}>
                              <div className="flex items-start gap-2 px-3 py-1 border-b border-[#3e3e42] hover:bg-[#2a2d2e]">
                                <span className="text-[10px] text-[#6a6a6a] mt-0.5">└─</span>
                                <input 
                                  type="checkbox" 
                                  checked={subtask.completed} 
                                  onChange={async (e) => { 
                                    e.stopPropagation(); 
                                    await window.electronAPI.updateSubtask(subtask.id, subtask.title, !subtask.completed); 
                                    onRefresh(); 
                                  }} 
                                  className="w-3.5 h-3.5 flex-shrink-0 cursor-pointer bg-[#3c3c3c] border border-[#6a6a6a] rounded appearance-none checked:bg-[#6a6a6a] checked:border-[#6a6a6a]" 
                                  style={{ marginTop: '2px' }}
                                />
                                <p className={`text-[12px] flex-1 ${subtask.completed ? 'line-through text-[#6a6a6a]' : 'text-[#9d9d9d]'}`}>
                                  {subtask.title}
                                </p>
                              </div>
                              {/* Render nested subtasks */}
                              {subtask.subtasks && subtask.subtasks.length > 0 && (
                                <div className="ml-6">
                                  {subtask.subtasks.map((nested) => (
                                    <div key={nested.id} className="flex items-start gap-2 px-3 py-1 border-b border-[#3e3e42] hover:bg-[#2a2d2e]">
                                      <span className="text-[9px] text-[#6a6a6a] mt-0.5">└─</span>
                                      <input 
                                        type="checkbox" 
                                        checked={nested.completed} 
                                        onChange={async (e) => { 
                                          e.stopPropagation(); 
                                          await window.electronAPI.updateSubtask(nested.id, nested.title, !nested.completed); 
                                          onRefresh(); 
                                        }} 
                                        className="w-3.5 h-3.5 flex-shrink-0 cursor-pointer bg-[#3c3c3c] border border-[#6a6a6a] rounded appearance-none checked:bg-[#6a6a6a] checked:border-[#6a6a6a]" 
                                        style={{ marginTop: '1px' }}
                                      />
                                      <p className={`text-[11px] flex-1 ${nested.completed ? 'line-through text-[#6a6a6a]' : 'text-[#858585]'}`}>
                                        {nested.title}
                                      </p>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </Draggable>
              ))}
              {provided.placeholder}
              {filteredTasks.length === 0 && (<p className="text-[#6a6a6a] text-center py-8 text-xs">{searchQuery ? 'No tasks match your search' : 'No tasks yet'}</p>)}
            </div>
          )}
        </Droppable>
      </div>
      <div className="flex-1 overflow-y-auto border-t border-[#3e3e42]">
        <div className="flex items-center justify-between px-3 py-2 bg-[#2d2d30] border-b border-[#3e3e42]">
          <h3 className="text-xs font-semibold text-[#cccccc] uppercase tracking-wide">Notes</h3>
          <button onClick={() => setIsCreateNoteOpen(true)} className="text-[#cccccc] hover:text-white text-lg leading-none" title="Add Note">+</button>
        </div>
        <Droppable droppableId="notes-list">
          {(provided, snapshot) => (
            <div ref={provided.innerRef} {...provided.droppableProps} className={`min-h-[100px] ${snapshot.isDraggingOver ? 'bg-[#2a2d2e]' : ''}`}>
              {filteredNotes.map((note, index) => {
                const preview = note.content ? note.content.substring(0, 60) + (note.content.length > 60 ? '...' : '') : 'No content';
                return (
                  <Draggable key={note.id} draggableId={`sidebar-note-${note.id}`} index={index}>
                    {(provided, snapshot) => (
                      <div ref={provided.innerRef} {...provided.draggableProps} className={`flex items-start gap-2 px-3 py-1.5 border-b border-[#3e3e42] hover:bg-[#2a2d2e] ${snapshot.isDragging ? 'bg-[#2a2d2e]' : ''}`}>
                        <div {...provided.dragHandleProps} className="cursor-grab active:cursor-grabbing text-[#6a6a6a] hover:text-[#cccccc] mt-0.5 text-xs flex-shrink-0" title="Drag to milestone">⋮⋮</div>
                        <div 
                          className="flex-1 min-w-0 cursor-pointer"
                          onClick={() => {
                            setSelectedNote(note);
                            setViewNoteModalOpen(true);
                          }}
                        >
                          <div className="flex items-center gap-2">
                            <p className="text-[13px] text-[#d4a574] flex-1 min-w-0">{note.title}</p>
                            {note.tags.length > 0 && (
                              <div className="flex flex-wrap gap-1 justify-end">
                                {note.tags.map(tag => (<span key={tag.id} className="text-[10px] px-1 py-0.5" style={{ backgroundColor: tag.color + '40', color: tag.color }}>{tag.name}</span>))}
                              </div>
                            )}
                          </div>
                          <p className="text-[11px] text-[#6a6a6a] mt-0.5 truncate">{preview}</p>
                        </div>
                        <div className="flex gap-1 flex-shrink-0">
                          <button onClick={(e) => { e.stopPropagation(); onEditNote(note); }} className="text-[#cccccc] hover:text-white text-xs px-1" title="Edit note">✎</button>
                          <button onClick={async (e) => { e.stopPropagation(); if (window.confirm('Delete this note?')) { await window.electronAPI.deleteNote(note.id); onRefresh(); }}} className="text-[#cccccc] hover:text-[#f48771] text-xs">×</button>
                        </div>
                      </div>
                    )}
                  </Draggable>
                );
              })}
              {provided.placeholder}
              {filteredNotes.length === 0 && (<p className="text-[#6a6a6a] text-center py-8 text-xs">{searchQuery ? 'No notes match your search' : 'No notes yet'}</p>)}
            </div>
          )}
        </Droppable>
      </div>
      <TaskModal 
        isOpen={isCreateTaskOpen || !!editingTask} 
        onClose={() => {
          setIsCreateTaskOpen(false);
          setEditingTask(null);
        }} 
        onSubmit={handleTaskSubmit} 
        projectId={currentProject?.id || null}
        task={editingTask}
      />
      <CreateNoteModal isOpen={isCreateNoteOpen} onClose={() => setIsCreateNoteOpen(false)} onSubmit={handleCreateNote} projectId={currentProject?.id || null} />
      <ViewNoteModal
        isOpen={viewNoteModalOpen}
        onClose={() => {
          setViewNoteModalOpen(false);
          setSelectedNote(null);
        }}
        note={selectedNote}
        onEdit={(note) => {
          setViewNoteModalOpen(false);
          onEditNote(note);
        }}
      />
    </div>
  );
};

export default Sidebar;

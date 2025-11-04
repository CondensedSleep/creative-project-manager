import React, { useState } from 'react';
import { Droppable, Draggable } from 'react-beautiful-dnd';
import { Task, Note, Folder, Tag, Project } from '../types';
import CreateTaskModal from './CreateTaskModal';
import CreateNoteModal from './CreateNoteModal';

interface SidebarProps {
  tasks: Task[];
  notes: Note[];
  folders: Folder[];
  tags: Tag[];
  onRefresh: () => void;
  currentProject: Project | null;
  searchQuery: string;
  onEditTask: (task: Task) => void;
  onEditNote: (note: Note) => void;
}

const Sidebar: React.FC<SidebarProps> = ({
  tasks,
  notes,
  onRefresh,
  currentProject,
  searchQuery,
  onEditTask,
  onEditNote,
}) => {
  const [isCreateTaskOpen, setIsCreateTaskOpen] = useState(false);
  const [isCreateNoteOpen, setIsCreateNoteOpen] = useState(false);

  const handleCreateTask = async (title: string, description: string, tagIds: number[]) => {
    if (!currentProject) return;
    const taskId = await window.electronAPI.createTask(currentProject.id, title, description);
    
    for (const tagId of tagIds) {
      await window.electronAPI.addTagToTask(taskId as number, tagId);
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
        <Droppable droppableId="tasks-list" type="TASK">
          {(provided, snapshot) => (
            <div ref={provided.innerRef} {...provided.droppableProps} className={`min-h-[100px] ${snapshot.isDraggingOver ? 'bg-[#2a2d2e]' : ''}`}>
              {filteredTasks.map((task, index) => (
                <Draggable key={task.id} draggableId={`task-${task.id}`} index={index}>
                  {(provided, snapshot) => (
                    <div ref={provided.innerRef} {...provided.draggableProps} className={`flex items-start gap-2 px-3 py-1.5 border-b border-[#3e3e42] hover:bg-[#2a2d2e] ${snapshot.isDragging ? 'bg-[#2a2d2e]' : ''}`}>
                      <div {...provided.dragHandleProps} className="cursor-grab active:cursor-grabbing text-[#6a6a6a] hover:text-[#cccccc] mt-0.5 text-xs" title="Drag to milestone">⋮⋮</div>
                      <input type="checkbox" checked={task.completed} onChange={async (e) => { e.stopPropagation(); await window.electronAPI.updateTask(task.id, task.title, task.description, !task.completed); onRefresh(); }} className="w-3.5 h-3.5 mt-0.5 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className={`text-[13px] ${task.completed ? 'line-through text-[#6a6a6a]' : 'text-[#cccccc]'}`}>{task.title}</p>
                        {task.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-1">
                            {task.tags.map(tag => (<span key={tag.id} className="text-[10px] px-1 py-0.5" style={{ backgroundColor: tag.color + '40', color: tag.color }}>{tag.name}</span>))}
                          </div>
                        )}
                      </div>
                      <div className="flex gap-1 flex-shrink-0">
                        <button onClick={(e) => { e.stopPropagation(); onEditTask(task); }} className="text-[#cccccc] hover:text-white text-xs px-1" title="Edit task">✎</button>
                        <button onClick={async (e) => { e.stopPropagation(); if (window.confirm('Delete this task?')) { await window.electronAPI.deleteTask(task.id); onRefresh(); }}} className="text-[#cccccc] hover:text-[#f48771] text-xs">×</button>
                      </div>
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
        <Droppable droppableId="notes-list" type="NOTE">
          {(provided, snapshot) => (
            <div ref={provided.innerRef} {...provided.droppableProps} className={`min-h-[100px] ${snapshot.isDraggingOver ? 'bg-[#2a2d2e]' : ''}`}>
              {filteredNotes.map((note, index) => (
                <Draggable key={note.id} draggableId={`note-${note.id}`} index={index}>
                  {(provided, snapshot) => (
                    <div ref={provided.innerRef} {...provided.draggableProps} className={`flex items-start gap-2 px-3 py-1.5 border-b border-[#3e3e42] hover:bg-[#2a2d2e] ${snapshot.isDragging ? 'bg-[#2a2d2e]' : ''}`}>
                      <div {...provided.dragHandleProps} className="cursor-grab active:cursor-grabbing text-[#6a6a6a] hover:text-[#cccccc] mt-0.5 text-xs" title="Drag to milestone">⋮⋮</div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[13px] text-[#d4a574]">{note.title}</p>
                        {note.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-1">
                            {note.tags.map(tag => (<span key={tag.id} className="text-[10px] px-1 py-0.5" style={{ backgroundColor: tag.color + '40', color: tag.color }}>{tag.name}</span>))}
                          </div>
                        )}
                      </div>
                      <div className="flex gap-1 flex-shrink-0">
                        <button onClick={(e) => { e.stopPropagation(); onEditNote(note); }} className="text-[#cccccc] hover:text-white text-xs px-1" title="Edit note">✎</button>
                        <button onClick={async (e) => { e.stopPropagation(); if (window.confirm('Delete this note?')) { await window.electronAPI.deleteNote(note.id); onRefresh(); }}} className="text-[#cccccc] hover:text-[#f48771] text-xs">×</button>
                      </div>
                    </div>
                  )}
                </Draggable>
              ))}
              {provided.placeholder}
              {filteredNotes.length === 0 && (<p className="text-[#6a6a6a] text-center py-8 text-xs">{searchQuery ? 'No notes match your search' : 'No notes yet'}</p>)}
            </div>
          )}
        </Droppable>
      </div>
      <CreateTaskModal isOpen={isCreateTaskOpen} onClose={() => setIsCreateTaskOpen(false)} onSubmit={handleCreateTask} projectId={currentProject?.id || null} />
      <CreateNoteModal isOpen={isCreateNoteOpen} onClose={() => setIsCreateNoteOpen(false)} onSubmit={handleCreateNote} projectId={currentProject?.id || null} />
    </div>
  );
};

export default Sidebar;

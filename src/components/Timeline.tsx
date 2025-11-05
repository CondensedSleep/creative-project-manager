import React, { useState, useCallback } from 'react';
import { Droppable, Draggable } from 'react-beautiful-dnd';
import { Milestone, Task, Note, Project } from '../types';
import CreateMilestoneModal from './CreateMilestoneModal';
import ViewNoteModal from './ViewNoteModal';

type MilestoneItem = (Task | Note) & { itemType: 'task' | 'note' };

interface TimelineProps {
  milestones: Milestone[];
  tasks: Task[];
  notes: Note[];
  onRefresh: () => void;
  currentProject: Project | null;
  onEditTask: (task: Task) => void;
  onEditNote: (note: Note) => void;
  onEditMilestone: (milestone: Milestone) => void;
}

const Timeline: React.FC<TimelineProps> = React.memo(({ 
  milestones, 
  tasks, 
  notes, 
  onRefresh, 
  currentProject,
  onEditTask,
  onEditNote,
  onEditMilestone,
}) => {
  const [isCreateMilestoneOpen, setIsCreateMilestoneOpen] = useState(false);
  const [viewNoteModalOpen, setViewNoteModalOpen] = useState(false);
  const [selectedNote, setSelectedNote] = useState<Note | null>(null);

  const handleCreateMilestone = useCallback(async (title: string, startDate: string | null, endDate: string | null) => {
    if (!currentProject) return;
    const order = milestones.length;
    await window.electronAPI.createMilestone(currentProject.id, title, startDate, endDate, order);
    onRefresh();
  }, [currentProject, milestones.length, onRefresh]);

  const getItemsForMilestone = useCallback((milestoneId: number): MilestoneItem[] => {
    const milestoneTasks = tasks
      .filter(t => t.milestone_id === milestoneId)
      .map(t => ({ ...t, itemType: 'task' as const }));
    
    const milestoneNotes = notes
      .filter(n => n.milestone_id === milestoneId)
      .map(n => ({ ...n, itemType: 'note' as const }));
    
    const allItems = [...milestoneTasks, ...milestoneNotes];
    allItems.sort((a, b) => a.order_index - b.order_index);
    
    return allItems;
  }, [tasks, notes]);

  return (
    <div className="flex-1 overflow-y-auto bg-[#1e1e1e]">
      <div className="flex items-center justify-between px-4 py-2.5 bg-[#2d2d30] border-b border-[#3e3e42] sticky top-0 z-10">
        <h2 className="text-sm font-semibold text-[#cccccc] uppercase tracking-wide">Timeline</h2>
        <button
          onClick={() => setIsCreateMilestoneOpen(true)}
          className="px-2.5 py-1 bg-[#0e639c] text-[#ffffff] text-xs hover:bg-[#1177bb] border-none"
          title="Add Milestone"
        >
          + Milestone
        </button>
      </div>

      <div className="flex px-4 py-3 gap-4">
        {/* Vertical Timeline */}
        <div className="relative" style={{ width: '32px', flexShrink: 0 }}>
          {/* White Vertical Line - extends through all milestones */}
          {milestones.length > 0 && (
            <div className="absolute left-2 top-2 w-0.5 bg-white" 
                 style={{ height: 'calc(100% - 16px)' }}></div>
          )}
        </div>

        {/* Milestones Content */}
        <div className="flex-1 space-y-3">
          {milestones.map((milestone) => {
            const items = getItemsForMilestone(milestone.id);
            
            return (
              <div key={milestone.id} className="relative bg-[#252526] border border-[#3e3e42]">
                {/* Milestone marker on timeline - larger white filled circle aligned with tasks/notes */}
                <div className="absolute top-[10px]" style={{ left: '-33px' }}>
                  <div className="w-3.5 h-3.5 rounded-full bg-white"></div>
                </div>
                
                {/* Line from milestone marker to first item (if items exist) */}
                {items.length > 0 && (
                  <div 
                    className="absolute w-0.5 bg-white"
                    style={{ 
                      left: '-27px',
                      top: '17px', // Start just below the milestone marker
                      height: '46px' // Extend down to connect with the first item's marker
                    }}
                  ></div>
                )}
                
                {/* Milestone header */}
              <div className="flex items-start justify-between px-3 py-2 bg-[#2d2d30] border-b border-[#3e3e42]">
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-semibold text-[#cccccc]">{milestone.title}</h3>
                  {(milestone.start_date || milestone.end_date) && (
                    <div className="flex items-center gap-2 mt-0.5">
                      {milestone.start_date && milestone.end_date && (
                        <p className="text-[11px] text-[#6a6a6a]">
                          {new Date(milestone.start_date).toLocaleDateString()} → {new Date(milestone.end_date).toLocaleDateString()}
                        </p>
                      )}
                      {milestone.start_date && !milestone.end_date && (
                        <p className="text-[11px] text-[#6a6a6a]">
                          From {new Date(milestone.start_date).toLocaleDateString()}
                        </p>
                      )}
                      {!milestone.start_date && milestone.end_date && (
                        <p className="text-[11px] text-[#4fc1ff]">
                          Until {new Date(milestone.end_date).toLocaleDateString()}
                        </p>
                      )}
                    </div>
                  )}
                  {milestone.description && (
                    <p className="text-xs text-[#969696] mt-1">{milestone.description}</p>
                  )}
                </div>
                <div className="flex gap-1 flex-shrink-0 ml-2">
                  <button
                    onClick={() => onEditMilestone(milestone)}
                    className="text-[#cccccc] hover:text-white text-xs px-1.5 py-0.5"
                    title="Edit milestone"
                  >
                    ✎
                  </button>
                  <button
                    onClick={async () => {
                      if (window.confirm('Delete this milestone?')) {
                        await window.electronAPI.deleteMilestone(milestone.id);
                        onRefresh();
                      }
                    }}
                    className="text-[#cccccc] hover:text-[#f48771] text-xs px-1.5"
                  >
                    ×
                  </button>
                </div>
              </div>

              {items.length === 0 && (
                <p className="text-[#6a6a6a] text-center py-6 text-xs">
                  Drop tasks and notes here
                </p>
              )}

              {/* Unified Droppable Area for Tasks and Notes */}
              <Droppable droppableId={`milestone-${milestone.id}`}>
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    className={`relative min-h-[40px] px-3 py-2 ${
                      snapshot.isDraggingOver ? 'bg-[#2a2d2e]' : ''
                    }`}
                  >
                    {items.length > 0 && (
                      <div className="space-y-1">
                        {items.map((item, index) => {
                          if (item.itemType === 'task') {
                            const task = item as Task & { itemType: 'task' };
                            return (
                              <Draggable key={`milestone-task-${task.id}`} draggableId={`milestone-task-${task.id}`} index={index}>
                                {(provided, snapshot) => (
                                  <div className="relative">
                                    {/* Task marker on timeline - white when complete, gray when incomplete */}
                                    <div className="absolute top-[10px]" style={{ left: '-42px' }}>
                                      <div className={`w-2 h-2 rounded-full border ${
                                        task.completed 
                                          ? 'bg-white border-white' 
                                          : 'bg-transparent border-[#6a6a6a]'
                                      }`} style={{ borderWidth: '1.5px' }}></div>
                                    </div>
                                    
                                    {/* Line segment extending down from this task's marker */}
                                    {index < items.length - 1 ? (
                                      <div 
                                        className={`absolute w-0.5 ${task.completed ? 'bg-white' : 'bg-[#6a6a6a]'}`}
                                        style={{ 
                                          left: '-39px',
                                          top: '10px', // Start at the marker position
                                          bottom: '-14px' // Extend well past the bottom to overlap with next segment
                                        }}
                                      ></div>
                                    ) : (
                                      // Last item - extend to the bottom of the item
                                      <div 
                                        className={`absolute w-0.5 ${task.completed ? 'bg-white' : 'bg-[#6a6a6a]'}`}
                                        style={{ 
                                          left: '-39px',
                                          top: '10px', // Start at the marker position
                                          bottom: '0px' // Extend to the bottom of this item
                                        }}
                                      ></div>
                                    )}
                                    
                                    <div
                                      ref={provided.innerRef}
                                      {...provided.draggableProps}
                                      className={`flex items-start gap-2 px-2 py-1.5 bg-[#1e1e1e] border-l-2 border-[#0e639c] hover:bg-[#2a2d2e] ${
                                        snapshot.isDragging ? 'bg-[#2a2d2e] shadow-lg' : ''
                                      }`}
                                    >
                                      <div
                                        {...provided.dragHandleProps}
                                        className="cursor-grab active:cursor-grabbing text-[#6a6a6a] hover:text-[#cccccc] mt-0.5 text-xs flex-shrink-0"
                                        title="Drag to reorder"
                                      >
                                        ⋮⋮
                                      </div>
                                      <input
                                        type="checkbox"
                                        checked={task.completed}
                                        onChange={async (e) => {
                                          e.stopPropagation();
                                          await window.electronAPI.updateTask(
                                            task.id,
                                            task.title,
                                            task.description,
                                            !task.completed
                                          );
                                          onRefresh();
                                        }}
                                        className="w-4 h-4 flex-shrink-0 cursor-pointer bg-[#3c3c3c] border border-[#6a6a6a] rounded appearance-none checked:bg-[#6a6a6a] checked:border-[#6a6a6a]"
                                        style={{ marginTop: '2px' }}
                                      />
                                      <div className="flex-1 min-w-0 flex items-center gap-2">
                                        <span className={`text-[13px] flex-1 min-w-0 ${task.completed ? 'line-through text-[#6a6a6a]' : 'text-[#cccccc]'}`}>
                                          {task.title}
                                        </span>
                                        {task.tags.length > 0 && (
                                          <div className="flex flex-wrap gap-1 justify-end">
                                            {task.tags.map(tag => (
                                              <span
                                                key={tag.id}
                                                className="text-[10px] px-1 py-0.5"
                                                style={{ backgroundColor: tag.color + '40', color: tag.color }}
                                              >
                                                {tag.name}
                                              </span>
                                            ))}
                                          </div>
                                        )}
                                      </div>
                                      <div className="flex gap-1 flex-shrink-0">
                                        <button
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            onEditTask(task);
                                          }}
                                          className="text-[#cccccc] hover:text-white text-xs px-1"
                                          title="Edit task"
                                        >
                                          ✎
                                        </button>
                                        <button
                                          onClick={async (e) => {
                                            e.stopPropagation();
                                            if (window.confirm('Delete this task?')) {
                                              await window.electronAPI.deleteTask(task.id);
                                              onRefresh();
                                            }
                                          }}
                                          className="text-[#cccccc] hover:text-[#f48771] text-xs px-1"
                                          title="Delete task"
                                        >
                                          ×
                                        </button>
                                      </div>
                                    </div>
                                    {/* Subtasks */}
                                    {task.subtasks && task.subtasks.length > 0 && (
                                      <div className="ml-8 space-y-0.5 mt-0.5">
                                        {task.subtasks.map((subtask) => (
                                          <div key={subtask.id}>
                                            <div className="flex items-start gap-2 px-2 py-1">
                                              <input
                                                type="checkbox"
                                                checked={subtask.completed}
                                                onChange={async (e) => {
                                                  e.stopPropagation();
                                                  await window.electronAPI.updateSubtask(
                                                    subtask.id,
                                                    subtask.title,
                                                    !subtask.completed
                                                  );
                                                  onRefresh();
                                                }}
                                                className="w-3.5 h-3.5 flex-shrink-0 cursor-pointer bg-[#3c3c3c] border border-[#6a6a6a] rounded appearance-none checked:bg-[#6a6a6a] checked:border-[#6a6a6a]"
                                                style={{ marginTop: '2px' }}
                                              />
                                              <span className={`text-[12px] ${subtask.completed ? 'line-through text-[#6a6a6a]' : 'text-[#9d9d9d]'}`}>
                                                └─ {subtask.title}
                                              </span>
                                            </div>
                                            {/* Nested Subtasks */}
                                            {subtask.subtasks && subtask.subtasks.length > 0 && (
                                              <div className="ml-6 space-y-0.5">
                                                {subtask.subtasks.map((nested) => (
                                                  <div key={nested.id} className="flex items-start gap-2 px-2 py-1">
                                                    <input
                                                      type="checkbox"
                                                      checked={nested.completed}
                                                      onChange={async (e) => {
                                                        e.stopPropagation();
                                                        await window.electronAPI.updateSubtask(
                                                          nested.id,
                                                          nested.title,
                                                          !nested.completed
                                                        );
                                                        onRefresh();
                                                      }}
                                                      className="w-3.5 h-3.5 flex-shrink-0 cursor-pointer bg-[#3c3c3c] border border-[#6a6a6a] rounded appearance-none checked:bg-[#6a6a6a] checked:border-[#6a6a6a]"
                                                      style={{ marginTop: '1px' }}
                                                    />
                                                    <span className={`text-[11px] ${nested.completed ? 'line-through text-[#6a6a6a]' : 'text-[#858585]'}`}>
                                                      └─ {nested.title}
                                                    </span>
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
                            );
                          } else {
                            const note = item as Note & { itemType: 'note' };
                            const preview = note.content ? note.content.substring(0, 80) + (note.content.length > 80 ? '...' : '') : 'No content';
                            return (
                              <Draggable key={`milestone-note-${note.id}`} draggableId={`milestone-note-${note.id}`} index={index}>
                                {(provided, snapshot) => (
                                  <div className="relative">
                                    {/* Note marker on timeline - always white */}
                                    <div className="absolute top-[10px]" style={{ left: '-42px' }}>
                                      <div className="w-2 h-2 rounded-full bg-white"></div>
                                    </div>
                                    
                                    {/* Line segment extending down from this note's marker - always white */}
                                    {index < items.length - 1 ? (
                                      <div 
                                        className="absolute w-0.5 bg-white"
                                        style={{ 
                                          left: '-39px',
                                          top: '10px', // Start at the marker position
                                          bottom: '-14px' // Extend well past the bottom to overlap with next segment
                                        }}
                                      ></div>
                                    ) : (
                                      // Last item - extend to the bottom of the item
                                      <div 
                                        className="absolute w-0.5 bg-white"
                                        style={{ 
                                          left: '-39px',
                                          top: '10px', // Start at the marker position
                                          bottom: '0px' // Extend to the bottom of this item
                                        }}
                                      ></div>
                                    )}
                                    
                                    <div
                                      ref={provided.innerRef}
                                      {...provided.draggableProps}
                                      className={`flex items-start gap-2 px-2 py-1.5 bg-[#1e1e1e] border-l-2 border-[#d4a574] hover:bg-[#2a2d2e] ${
                                        snapshot.isDragging ? 'bg-[#2a2d2e] shadow-lg' : ''
                                      }`}
                                    >
                                    <div
                                      {...provided.dragHandleProps}
                                      className="cursor-grab active:cursor-grabbing text-[#6a6a6a] hover:text-[#cccccc] mt-0.5 text-xs flex-shrink-0"
                                      title="Drag to reorder"
                                    >
                                      ⋮⋮
                                    </div>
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
                                            {note.tags.map(tag => (
                                              <span
                                                key={tag.id}
                                                className="text-[10px] px-1 py-0.5"
                                                style={{ backgroundColor: tag.color + '40', color: tag.color }}
                                              >
                                                {tag.name}
                                              </span>
                                            ))}
                                          </div>
                                        )}
                                      </div>
                                      <p className="text-[11px] text-[#6a6a6a] mt-0.5 truncate">{preview}</p>
                                    </div>
                                    <div className="flex gap-1 flex-shrink-0">
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          onEditNote(note);
                                        }}
                                        className="text-[#cccccc] hover:text-white text-xs px-1"
                                        title="Edit note"
                                      >
                                        ✎
                                      </button>
                                      <button
                                        onClick={async (e) => {
                                          e.stopPropagation();
                                          if (window.confirm('Delete this note?')) {
                                            await window.electronAPI.deleteNote(note.id);
                                            onRefresh();
                                          }
                                        }}
                                        className="text-[#cccccc] hover:text-[#f48771] text-xs px-1"
                                        title="Delete note"
                                      >
                                        ×
                                      </button>
                                    </div>
                                  </div>
                                  </div>
                                )}
                              </Draggable>
                            );
                          }
                        })}
                      </div>
                    )}
                    {provided.placeholder}
                  </div>
                )}
              </Droppable>
            </div>
          );
        })}
        </div>
      </div>

      <CreateMilestoneModal
        isOpen={isCreateMilestoneOpen}
        onClose={() => setIsCreateMilestoneOpen(false)}
        onSubmit={handleCreateMilestone}
      />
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
});

export default Timeline;

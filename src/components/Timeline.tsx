import React, { useState } from 'react';
import { Droppable } from 'react-beautiful-dnd';
import { Milestone, Task, Note, Project } from '../types';
import CreateMilestoneModal from './CreateMilestoneModal';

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

const Timeline: React.FC<TimelineProps> = ({ 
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

  const handleCreateMilestone = async (title: string, date: string) => {
    if (!currentProject) return;
    const order = milestones.length;
    await window.electronAPI.createMilestone(currentProject.id, title, date, order);
    onRefresh();
  };

  const getItemsForMilestone = (milestoneId: number) => {
    const milestoneTasks = tasks.filter(t => t.milestone_id === milestoneId);
    const milestoneNotes = notes.filter(n => n.milestone_id === milestoneId);
    
    return {
      tasks: milestoneTasks,
      notes: milestoneNotes,
    };
  };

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

      <div className="px-4 py-3 space-y-3">
        {milestones.map((milestone) => {
          const items = getItemsForMilestone(milestone.id);
          
          return (
            <div key={milestone.id} className="bg-[#252526] border border-[#3e3e42]">
              <div className="flex items-start justify-between px-3 py-2 bg-[#2d2d30] border-b border-[#3e3e42]">
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-semibold text-[#cccccc]">{milestone.title}</h3>
                  <div className="flex items-center gap-3 mt-0.5">
                    <p className="text-[11px] text-[#6a6a6a]">{new Date(milestone.date).toLocaleDateString()}</p>
                    {milestone.due_date && (
                      <p className="text-[11px] text-[#4fc1ff]">Due: {new Date(milestone.due_date).toLocaleDateString()}</p>
                    )}
                  </div>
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

              {items.tasks.length === 0 && items.notes.length === 0 && (
                <p className="text-[#6a6a6a] text-center py-6 text-xs">
                  Drop tasks and notes here
                </p>
              )}

              {/* Tasks Droppable Area */}
              <Droppable droppableId={`milestone-${milestone.id}-tasks`} type="TASK">
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    className={`min-h-[40px] ${
                      snapshot.isDraggingOver ? 'bg-[#2a2d2e]' : ''
                    }`}
                  >
                    {items.tasks.length > 0 && (
                      <div className="px-3 py-2">
                        <h4 className="text-[11px] font-semibold text-[#6a6a6a] uppercase tracking-wide mb-1.5">Tasks</h4>
                        <div className="space-y-1">
                          {items.tasks.map((task) => (
                            <div 
                              key={task.id} 
                              className="flex items-start gap-2 px-2 py-1.5 bg-[#1e1e1e] border-l-2 border-[#0e639c] hover:bg-[#2a2d2e]"
                            >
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
                                className="w-3.5 h-3.5 mt-0.5 flex-shrink-0"
                              />
                              <div className="flex-1 min-w-0">
                                <span className={`text-[13px] block ${task.completed ? 'line-through text-[#6a6a6a]' : 'text-[#cccccc]'}`}>
                                  {task.title}
                                </span>
                                {task.tags.length > 0 && (
                                  <div className="flex flex-wrap gap-1 mt-1">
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
                              <button
                                onClick={() => onEditTask(task)}
                                className="text-[#cccccc] hover:text-white text-xs px-1 flex-shrink-0"
                                title="Edit task"
                              >
                                ✎
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    {provided.placeholder}
                  </div>
                )}
              </Droppable>

              {/* Notes Droppable Area */}
              <Droppable droppableId={`milestone-${milestone.id}-notes`} type="NOTE">
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    className={`min-h-[40px] ${
                      snapshot.isDraggingOver ? 'bg-[#2a2d2e]' : ''
                    }`}
                  >
                    {items.notes.length > 0 && (
                      <div className="px-3 py-2">
                        <h4 className="text-[11px] font-semibold text-[#6a6a6a] uppercase tracking-wide mb-1.5">Notes</h4>
                        <div className="space-y-1">
                          {items.notes.map((note) => (
                            <div 
                              key={note.id} 
                              className="flex items-start gap-2 px-2 py-1.5 bg-[#1e1e1e] border-l-2 border-[#d4a574] hover:bg-[#2a2d2e]"
                            >
                              <div className="flex-1 min-w-0">
                                <p className="text-[13px] text-[#d4a574]">{note.title}</p>
                                {note.tags.length > 0 && (
                                  <div className="flex flex-wrap gap-1 mt-1">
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
                              <button
                                onClick={() => onEditNote(note)}
                                className="text-[#cccccc] hover:text-white text-xs px-1 flex-shrink-0"
                                title="Edit note"
                              >
                                ✎
                              </button>
                            </div>
                          ))}
                        </div>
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

      <CreateMilestoneModal
        isOpen={isCreateMilestoneOpen}
        onClose={() => setIsCreateMilestoneOpen(false)}
        onSubmit={handleCreateMilestone}
      />
    </div>
  );
};

export default Timeline;

import React, { useState, useEffect } from 'react';
import { Tag, Task } from '../types';

interface SubtaskInput {
  title: string;
  completed: boolean;
  parent_subtask_id: number | null;
  subtasks: { title: string; completed: boolean }[];
  showNestedInput?: boolean;
  newNestedText?: string;
}

interface TaskModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (title: string, description: string, tagIds: number[], subtasks: SubtaskInput[], taskId?: number, completed?: boolean) => void;
  projectId: number | null;
  task?: Task | null; // If provided, we're editing; otherwise creating
}

const TaskModal: React.FC<TaskModalProps> = ({ isOpen, onClose, onSubmit, projectId, task }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [completed, setCompleted] = useState(false);
  const [tags, setTags] = useState<Tag[]>([]);
  const [selectedTagIds, setSelectedTagIds] = useState<number[]>([]);
  const [subtasks, setSubtasks] = useState<SubtaskInput[]>([]);
  const [newSubtaskText, setNewSubtaskText] = useState('');

  const isEditing = !!task;

  useEffect(() => {
    if (isOpen && projectId) {
      loadTags();
    }
    if (isOpen && task) {
      // Populate fields for editing
      setTitle(task.title);
      setDescription(task.description || '');
      setCompleted(task.completed);
      setSelectedTagIds(task.tags.map(t => t.id));
      // Map existing subtasks to the input format
      setSubtasks(task.subtasks.map(st => ({
        title: st.title,
        completed: st.completed,
        parent_subtask_id: null,
        subtasks: st.subtasks.map(nested => ({
          title: nested.title,
          completed: nested.completed
        }))
      })));
    } else if (isOpen) {
      // Reset for creating new task
      setTitle('');
      setDescription('');
      setCompleted(false);
      setSelectedTagIds([]);
      setSubtasks([]);
    }
  }, [isOpen, projectId, task]);

  const loadTags = async () => {
    if (!projectId) return;
    const projectTags = await window.electronAPI.getTags(projectId);
    setTags(projectTags);
  };

  const toggleTag = (tagId: number) => {
    setSelectedTagIds(prev =>
      prev.includes(tagId)
        ? prev.filter(id => id !== tagId)
        : [...prev, tagId]
    );
  };

  const addSubtask = () => {
    if (newSubtaskText.trim()) {
      setSubtasks([...subtasks, { title: newSubtaskText.trim(), parent_subtask_id: null, completed: false, subtasks: [], showNestedInput: false, newNestedText: '' }]);
      setNewSubtaskText('');
    }
  };

  const toggleNestedInput = (parentIndex: number) => {
    const updated = [...subtasks];
    updated[parentIndex].showNestedInput = !updated[parentIndex].showNestedInput;
    updated[parentIndex].newNestedText = '';
    setSubtasks(updated);
  };

  const updateNestedInputText = (parentIndex: number, text: string) => {
    const updated = [...subtasks];
    updated[parentIndex].newNestedText = text;
    setSubtasks(updated);
  };

  const addNestedSubtask = (parentIndex: number) => {
    const nestedTitle = subtasks[parentIndex].newNestedText || '';
    if (nestedTitle.trim()) {
      const updated = [...subtasks];
      updated[parentIndex].subtasks.push({ title: nestedTitle.trim(), completed: false });
      updated[parentIndex].showNestedInput = false;
      updated[parentIndex].newNestedText = '';
      setSubtasks(updated);
    }
  };

  const removeSubtask = (index: number) => {
    setSubtasks(subtasks.filter((_, i) => i !== index));
  };

  const removeNestedSubtask = (parentIndex: number, nestedIndex: number) => {
    const updated = [...subtasks];
    updated[parentIndex].subtasks = updated[parentIndex].subtasks.filter((_, i) => i !== nestedIndex);
    setSubtasks(updated);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim()) {
      onSubmit(
        title.trim(),
        description.trim(),
        selectedTagIds,
        subtasks,
        task?.id,
        completed
      );
      setTitle('');
      setDescription('');
      setSelectedTagIds([]);
      setSubtasks([]);
      setCompleted(false);
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" onClick={onClose}>
      <div className="bg-[#252526] rounded shadow-xl w-full max-w-md max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
        <form onSubmit={handleSubmit}>
          <div className="px-4 py-3 border-b border-[#3e3e42]">
            <h2 className="text-base font-medium text-[#cccccc]">
              {isEditing ? 'Edit Task' : 'Create New Task'}
            </h2>
          </div>

          <div className="p-4 space-y-3">
            <div>
              <label className="block text-xs font-medium text-[#cccccc] mb-1">
                Task Title *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-2 py-1.5 bg-[#3c3c3c] border border-[#3e3e42] rounded text-[13px] text-[#cccccc] focus:outline-none focus:border-[#007acc]"
                placeholder="Write chapter outline"
                autoFocus
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#cccccc] mb-1">
                Description
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-2 py-1.5 bg-[#3c3c3c] border border-[#3e3e42] rounded text-[13px] text-[#cccccc] focus:outline-none focus:border-[#007acc] resize-none"
                placeholder="Optional description..."
                rows={3}
              />
            </div>

            {isEditing && (
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="completed"
                  checked={completed}
                  onChange={(e) => setCompleted(e.target.checked)}
                  className="w-4 h-4"
                />
                <label htmlFor="completed" className="text-xs font-medium text-[#cccccc]">
                  Mark as completed
                </label>
              </div>
            )}

            {tags.length > 0 && (
              <div>
                <label className="block text-xs font-medium text-[#cccccc] mb-2">
                  Tags (optional)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {tags.map((tag) => (
                    <button
                      key={tag.id}
                      type="button"
                      onClick={() => toggleTag(tag.id)}
                      className={`px-2 py-0.5 rounded text-[10px] font-medium transition-all border ${
                        selectedTagIds.includes(tag.id)
                          ? 'border-current'
                          : 'border-transparent opacity-60 hover:opacity-100'
                      }`}
                      style={{
                        backgroundColor: tag.color + '30',
                        color: tag.color
                      }}
                    >
                      {tag.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#cccccc] mb-2">
                Subtasks
              </label>
              <div className="space-y-1.5">
                {subtasks.map((subtask, index) => (
                  <div key={index} className="space-y-1">
                    <div className="flex items-center gap-2 bg-[#2d2d30] px-2 py-1.5 rounded">
                      <span className="text-[13px] text-[#cccccc] flex-1">{subtask.title}</span>
                      <button
                        type="button"
                        onClick={() => toggleNestedInput(index)}
                        className="text-[10px] text-[#007acc] hover:text-[#4daafc]"
                      >
                        {subtask.showNestedInput ? 'cancel' : '+ nested'}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeSubtask(index)}
                        className="text-[#cccccc] hover:text-[#f48771]"
                      >
                        ×
                      </button>
                    </div>
                    {subtask.showNestedInput && (
                      <div className="flex gap-2 ml-6">
                        <input
                          type="text"
                          value={subtask.newNestedText || ''}
                          onChange={(e) => updateNestedInputText(index, e.target.value)}
                          onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addNestedSubtask(index))}
                          className="flex-1 px-2 py-1 bg-[#3c3c3c] border border-[#3e3e42] rounded text-[12px] text-[#cccccc] focus:outline-none focus:border-[#007acc]"
                          placeholder="Nested subtask..."
                          autoFocus
                        />
                        <button
                          type="button"
                          onClick={() => addNestedSubtask(index)}
                          className="px-2 py-1 bg-[#0e639c] text-[#cccccc] rounded hover:bg-[#1177bb] text-[11px]"
                        >
                          Add
                        </button>
                      </div>
                    )}
                    {subtask.subtasks.map((nested, nestedIndex) => (
                      <div key={nestedIndex} className="flex items-center gap-2 bg-[#2d2d30] px-2 py-1.5 rounded ml-6">
                        <span className="text-[11px] text-[#9d9d9d]">└─</span>
                        <span className="text-[12px] text-[#cccccc] flex-1">{nested.title}</span>
                        <button
                          type="button"
                          onClick={() => removeNestedSubtask(index, nestedIndex)}
                          className="text-[#cccccc] hover:text-[#f48771]"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                ))}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newSubtaskText}
                    onChange={(e) => setNewSubtaskText(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addSubtask())}
                    className="flex-1 px-2 py-1.5 bg-[#3c3c3c] border border-[#3e3e42] rounded text-[13px] text-[#cccccc] focus:outline-none focus:border-[#007acc]"
                    placeholder="Add a subtask..."
                  />
                  <button
                    type="button"
                    onClick={addSubtask}
                    className="px-3 py-1.5 bg-[#0e639c] text-[#cccccc] rounded hover:bg-[#1177bb] text-[13px]"
                  >
                    Add
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="px-4 py-3 border-t border-[#3e3e42] flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 text-[#cccccc] bg-[#3c3c3c] rounded hover:bg-[#505050] transition-colors text-[13px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-3 py-1.5 bg-[#0e639c] text-[#cccccc] rounded hover:bg-[#1177bb] transition-colors text-[13px]"
            >
              {isEditing ? 'Save Changes' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default TaskModal;

import React, { useState, useEffect } from 'react';
import { Tag, Project } from '../types';

interface TagManagerProps {
  isOpen: boolean;
  onClose: () => void;
  currentProject: Project | null;
  onRefresh: () => void;
}

const TagManager: React.FC<TagManagerProps> = ({ isOpen, onClose, currentProject, onRefresh }) => {
  const [tags, setTags] = useState<Tag[]>([]);
  const [newTagName, setNewTagName] = useState('');
  const [newTagColor, setNewTagColor] = useState('#3B82F6');

  useEffect(() => {
    if (isOpen && currentProject) {
      loadTags();
    }
  }, [isOpen, currentProject]);

  const loadTags = async () => {
    if (!currentProject) return;
    const tags = await window.electronAPI.getTags(currentProject.id);
    setTags(tags);
  };

  const handleCreateTag = async () => {
    if (!currentProject || !newTagName.trim()) return;

    await window.electronAPI.createTag(currentProject.id, newTagName.trim(), newTagColor);
    setNewTagName('');
    setNewTagColor('#3B82F6');
    loadTags();
    onRefresh();
  };

  const handleDeleteTag = async (tagId: number) => {
    if (!window.confirm('Delete this tag?')) return;
    await window.electronAPI.deleteTag(tagId);
    loadTags();
    onRefresh();
  };

  const handleUpdateTag = async (tagId: number, name: string, color: string) => {
    await window.electronAPI.updateTag(tagId, name, color);
    loadTags();
    onRefresh();
  };

  if (!isOpen) return null;

  const colorPresets = [
    '#EF4444', '#F97316', '#F59E0B', '#EAB308', '#84CC16',
    '#22C55E', '#10B981', '#14B8A6', '#06B6D4', '#0EA5E9',
    '#3B82F6', '#6366F1', '#8B5CF6', '#A855F7', '#D946EF',
    '#EC4899', '#F43F5E', '#64748B', '#6B7280', '#78716C'
  ];

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <h2 className="text-xl font-semibold text-gray-800">Manage Tags</h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 text-2xl leading-none"
          >
            ×
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1">
          {/* Create New Tag */}
          <div className="mb-6 p-4 bg-gray-50 rounded-lg">
            <h3 className="font-semibold text-gray-700 mb-3">Create New Tag</h3>
            <div className="flex gap-3">
              <input
                type="text"
                value={newTagName}
                onChange={(e) => setNewTagName(e.target.value)}
                placeholder="Tag name..."
                className="flex-1 px-3 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
                onKeyPress={(e) => e.key === 'Enter' && handleCreateTag()}
              />
              <input
                type="color"
                value={newTagColor}
                onChange={(e) => setNewTagColor(e.target.value)}
                className="w-16 h-10 border border-gray-300 rounded cursor-pointer"
              />
              <button
                onClick={handleCreateTag}
                disabled={!newTagName.trim()}
                className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
              >
                Create
              </button>
            </div>

            {/* Color Presets */}
            <div className="mt-3">
              <p className="text-xs text-gray-600 mb-2">Quick color presets:</p>
              <div className="flex flex-wrap gap-2">
                {colorPresets.map((color) => (
                  <button
                    key={color}
                    onClick={() => setNewTagColor(color)}
                    className={`w-8 h-8 rounded border-2 transition-all ${
                      newTagColor === color ? 'border-gray-800 scale-110' : 'border-gray-300'
                    }`}
                    style={{ backgroundColor: color }}
                    title={color}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Existing Tags */}
          <div>
            <h3 className="font-semibold text-gray-700 mb-3">Existing Tags</h3>
            {tags.length === 0 ? (
              <p className="text-gray-400 text-center py-8">
                No tags yet. Create your first tag above!
              </p>
            ) : (
              <div className="space-y-2">
                {tags.map((tag) => (
                  <div
                    key={tag.id}
                    className="flex items-center gap-3 p-3 border border-gray-200 rounded hover:bg-gray-50 transition-colors"
                  >
                    <div
                      className="w-6 h-6 rounded border border-gray-300"
                      style={{ backgroundColor: tag.color }}
                    />
                    <span className="flex-1 font-medium text-gray-800">{tag.name}</span>
                    <span
                      className="px-3 py-1 rounded text-sm font-medium"
                      style={{ backgroundColor: tag.color + '20', color: tag.color }}
                    >
                      Preview
                    </span>
                    <button
                      onClick={() => {
                        const newName = window.prompt('New tag name:', tag.name);
                        if (newName && newName.trim()) {
                          handleUpdateTag(tag.id, newName.trim(), tag.color);
                        }
                      }}
                      className="px-3 py-1 text-sm text-blue-600 hover:text-blue-800"
                    >
                      Rename
                    </button>
                    <button
                      onClick={() => {
                        const newColor = window.prompt('New color (hex):', tag.color);
                        if (newColor && /^#[0-9A-F]{6}$/i.test(newColor)) {
                          handleUpdateTag(tag.id, tag.name, newColor);
                        }
                      }}
                      className="px-3 py-1 text-sm text-blue-600 hover:text-blue-800"
                    >
                      Change Color
                    </button>
                    <button
                      onClick={() => handleDeleteTag(tag.id)}
                      className="px-3 py-1 text-sm text-red-600 hover:text-red-800"
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="px-6 py-4 border-t border-gray-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-200 text-gray-800 rounded hover:bg-gray-300 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default TagManager;

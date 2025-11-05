import React, { useState, useEffect } from 'react';
import { Milestone } from '../types';

interface EditMilestoneModalProps {
  isOpen: boolean;
  onClose: () => void;
  milestone: Milestone | null;
  onSubmit: (id: number, title: string, description: string, startDate: string | null, endDate: string | null) => void;
}

const EditMilestoneModal: React.FC<EditMilestoneModalProps> = ({ isOpen, onClose, milestone, onSubmit }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  useEffect(() => {
    if (isOpen && milestone) {
      setTitle(milestone.title);
      setDescription(milestone.description || '');
      setStartDate(milestone.start_date || '');
      setEndDate(milestone.end_date || '');
    }
  }, [isOpen, milestone]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (milestone && title.trim()) {
      onSubmit(milestone.id, title.trim(), description.trim(), startDate || null, endDate || null);
      onClose();
    }
  };

  if (!isOpen || !milestone) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50">
      <div className="bg-[#252526] border border-[#3e3e42] w-full max-w-md">
        <form onSubmit={handleSubmit}>
          <div className="px-4 py-3 border-b border-[#3e3e42] bg-[#2d2d30]">
            <h2 className="text-sm font-semibold text-[#cccccc]">Edit Milestone</h2>
          </div>

          <div className="p-4 space-y-3">
            <div>
              <label className="block text-xs font-medium text-[#cccccc] mb-1.5">
                Title *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-[#3c3c3c] border border-[#3e3e42] text-[#cccccc] text-sm focus:outline-none focus:border-[#0e639c]"
                autoFocus
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#cccccc] mb-1.5">
                Description
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-[#3c3c3c] border border-[#3e3e42] text-[#cccccc] text-sm focus:outline-none focus:border-[#0e639c] resize-none"
                placeholder="Optional description..."
                rows={3}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#cccccc] mb-1.5">
                Start Date
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-[#3c3c3c] border border-[#3e3e42] text-[#cccccc] text-sm focus:outline-none focus:border-[#0e639c]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#cccccc] mb-1.5">
                End Date
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-[#3c3c3c] border border-[#3e3e42] text-[#cccccc] text-sm focus:outline-none focus:border-[#0e639c]"
              />
            </div>
          </div>

          <div className="px-4 py-3 border-t border-[#3e3e42] bg-[#2d2d30] flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 text-xs text-[#cccccc] bg-[#3c3c3c] border border-[#3e3e42] hover:bg-[#464647]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-3 py-1.5 text-xs bg-[#0e639c] text-white hover:bg-[#1177bb] border-none"
            >
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditMilestoneModal;

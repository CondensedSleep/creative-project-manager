import React, { useState } from 'react';

interface CreateMilestoneModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (title: string, startDate: string | null, endDate: string | null) => void;
}

const CreateMilestoneModal: React.FC<CreateMilestoneModalProps> = ({ isOpen, onClose, onSubmit }) => {
  const [title, setTitle] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim()) {
      onSubmit(title.trim(), startDate || null, endDate || null);
      setTitle('');
      setStartDate('');
      setEndDate('');
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50">
      <div className="bg-[#252526] border border-[#3e3e42] w-full max-w-md">
        <form onSubmit={handleSubmit}>
          <div className="px-4 py-3 border-b border-[#3e3e42] bg-[#2d2d30]">
            <h2 className="text-sm font-semibold text-[#cccccc]">Create Milestone</h2>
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
                placeholder="Milestone title"
                autoFocus
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#cccccc] mb-1.5">
                Start Date (optional)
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
                End Date (optional)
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
              Create
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateMilestoneModal;

import React from 'react';
import { Note } from '../types';

interface ViewNoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  note: Note | null;
  onEdit: (note: Note) => void;
}

const ViewNoteModal: React.FC<ViewNoteModalProps> = ({ isOpen, onClose, note, onEdit }) => {
  if (!isOpen || !note) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50" onClick={onClose}>
      <div className="bg-[#252526] border border-[#3e3e42] w-full max-w-2xl max-h-[80vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
        <div className="px-4 py-3 border-b border-[#3e3e42] bg-[#2d2d30] flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#d4a574]">{note.title}</h2>
          <div className="flex gap-2">
            <button
              onClick={() => onEdit(note)}
              className="text-[#cccccc] hover:text-white text-xs px-2 py-1 bg-[#3c3c3c] border border-[#3e3e42] hover:bg-[#464647]"
            >
              ✎ Edit
            </button>
            <button
              onClick={onClose}
              className="text-[#cccccc] hover:text-white text-lg px-2 leading-none"
              title="Close"
            >
              ×
            </button>
          </div>
        </div>

        <div className="p-4 overflow-y-auto flex-1">
          {note.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 mb-3">
              {note.tags.map(tag => (
                <span
                  key={tag.id}
                  className="text-[10px] px-1.5 py-0.5"
                  style={{ backgroundColor: tag.color + '40', color: tag.color }}
                >
                  {tag.name}
                </span>
              ))}
            </div>
          )}
          
          <div className="text-sm text-[#cccccc] whitespace-pre-wrap leading-relaxed">
            {note.content || <span className="text-[#6a6a6a] italic">No content</span>}
          </div>
        </div>

        <div className="px-4 py-2 border-t border-[#3e3e42] bg-[#2d2d30]">
          <p className="text-[10px] text-[#6a6a6a]">
            Created: {new Date(note.created_at).toLocaleString()} • Updated: {new Date(note.updated_at).toLocaleString()}
          </p>
        </div>
      </div>
    </div>
  );
};

export default ViewNoteModal;

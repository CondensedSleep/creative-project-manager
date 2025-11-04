export interface Project {
  id: number;
  name: string;
  description: string;
  created_at: string;
  updated_at: string;
}

export interface Milestone {
  id: number;
  project_id: number;
  title: string;
  description?: string;
  date: string;
  due_date?: string;
  order_index: number;
  created_at: string;
}

export interface Tag {
  id: number;
  name: string;
  color: string;
}

export interface Task {
  id: number;
  project_id: number;
  title: string;
  description: string;
  completed: boolean;
  milestone_id: number | null;
  created_at: string;
  tags: Tag[];
}

export interface Note {
  id: number;
  project_id: number;
  title: string;
  content: string;
  folder_id: number | null;
  milestone_id: number | null;
  task_id: number | null;
  created_at: string;
  updated_at: string;
  tags: Tag[];
}

export interface Folder {
  id: number;
  project_id: number;
  name: string;
  parent_id: number | null;
  created_at: string;
}

declare global {
  interface Window {
    electronAPI: {
      // Projects
      getProjects: () => Promise<Project[]>;
      createProject: (name: string, description: string) => Promise<number>;
      updateProject: (id: number, name: string, description: string) => Promise<void>;
      deleteProject: (id: number) => Promise<void>;

      // Milestones
      getMilestones: (projectId: number) => Promise<Milestone[]>;
      createMilestone: (projectId: number, title: string, date: string, order: number) => Promise<number>;
      updateMilestone: (id: number, title: string, description: string, dueDate: string) => Promise<void>;
      deleteMilestone: (id: number) => Promise<void>;

      // Tasks
      getTasks: (projectId: number) => Promise<Task[]>;
      createTask: (projectId: number, title: string, description: string) => Promise<number>;
      updateTask: (id: number, title: string, description: string, completed: boolean) => Promise<void>;
      deleteTask: (id: number) => Promise<void>;

      // Notes
      getNotes: (projectId: number) => Promise<Note[]>;
      createNote: (projectId: number, title: string, content: string, folderId?: number) => Promise<number>;
      updateNote: (id: number, title: string, content: string, folderId?: number) => Promise<void>;
      deleteNote: (id: number) => Promise<void>;

      // Folders
      getFolders: (projectId: number) => Promise<Folder[]>;
      createFolder: (projectId: number, name: string, parentId?: number) => Promise<number>;
      updateFolder: (id: number, name: string) => Promise<void>;
      deleteFolder: (id: number) => Promise<void>;

      // Tags
      getTags: (projectId: number) => Promise<Tag[]>;
      createTag: (projectId: number, name: string, color: string) => Promise<number>;
      updateTag: (id: number, name: string, color: string) => Promise<void>;
      deleteTag: (id: number) => Promise<void>;

      // Links
      linkTaskToMilestone: (taskId: number, milestoneId: number) => Promise<void>;
      unlinkTaskFromMilestone: (taskId: number) => Promise<void>;
      linkNoteToMilestone: (noteId: number, milestoneId: number) => Promise<void>;
      unlinkNoteFromMilestone: (noteId: number) => Promise<void>;
      linkNoteToTask: (noteId: number, taskId: number) => Promise<void>;
      unlinkNoteFromTask: (noteId: number) => Promise<void>;

      // Tags
      addTagToTask: (taskId: number, tagId: number) => Promise<void>;
      removeTagFromTask: (taskId: number, tagId: number) => Promise<void>;
      syncTaskTags: (taskId: number, tagIds: number[]) => Promise<void>;
      addTagToNote: (noteId: number, tagId: number) => Promise<void>;
      removeTagFromNote: (noteId: number, tagId: number) => Promise<void>;
      syncNoteTags: (noteId: number, tagIds: number[]) => Promise<void>;
    };
  }
}

export {};

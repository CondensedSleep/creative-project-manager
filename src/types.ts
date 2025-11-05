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
  start_date?: string | null;
  end_date?: string | null;
  order_index: number;
  created_at: string;
}

export interface Tag {
  id: number;
  name: string;
  color: string;
}

export interface Subtask {
  id: number;
  task_id: number;
  parent_subtask_id: number | null;
  title: string;
  completed: boolean;
  order_index: number;
  subtasks: Subtask[];
}

export interface Task {
  id: number;
  project_id: number;
  title: string;
  description: string;
  completed: boolean;
  milestone_id: number | null;
  order_index: number;
  created_at: string;
  tags: Tag[];
  subtasks: Subtask[];
}

export interface Note {
  id: number;
  project_id: number;
  title: string;
  content: string;
  folder_id: number | null;
  milestone_id: number | null;
  task_id: number | null;
  order_index: number;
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
      createMilestone: (projectId: number, title: string, startDate: string | null, endDate: string | null, order: number) => Promise<number>;
      updateMilestone: (id: number, title: string, description: string, startDate: string | null, endDate: string | null) => Promise<void>;
      deleteMilestone: (id: number) => Promise<void>;

      // Tasks
      getTasks: (projectId: number) => Promise<Task[]>;
      createTask: (projectId: number, title: string, description: string) => Promise<number>;
      updateTask: (id: number, title: string, description: string, completed: boolean) => Promise<void>;
      updateTaskMilestone: (taskId: number, milestoneId: number | null, orderIndex: number) => Promise<void>;
      batchUpdateTaskOrders: (updates: Array<{ id: number, milestoneId: number, orderIndex: number }>) => Promise<void>;
      batchUpdateSidebarTaskOrders: (updates: Array<{ id: number, orderIndex: number }>) => Promise<void>;
      deleteTask: (id: number) => Promise<void>;

      // Subtasks
      createSubtask: (taskId: number, title: string, orderIndex: number, parentSubtaskId?: number) => Promise<number>;
      updateSubtask: (id: number, title: string, completed: boolean) => Promise<void>;
      deleteSubtask: (id: number) => Promise<void>;
      deleteAllSubtasksForTask: (taskId: number) => Promise<void>;

      // Notes
      getNotes: (projectId: number) => Promise<Note[]>;
      createNote: (projectId: number, title: string, content: string, folderId?: number) => Promise<number>;
      updateNote: (id: number, title: string, content: string, folderId?: number) => Promise<void>;
      updateNoteMilestone: (noteId: number, milestoneId: number | null, orderIndex: number) => Promise<void>;
      batchUpdateNoteOrders: (updates: Array<{ id: number, milestoneId: number, orderIndex: number }>) => Promise<void>;
      batchUpdateSidebarNoteOrders: (updates: Array<{ id: number, orderIndex: number }>) => Promise<void>;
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

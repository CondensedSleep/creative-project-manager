import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  // Projects
  getProjects: () => ipcRenderer.invoke('get-projects'),
  createProject: (name: string, description: string) =>
    ipcRenderer.invoke('create-project', name, description),
  updateProject: (id: number, name: string, description: string) =>
    ipcRenderer.invoke('update-project', id, name, description),
  deleteProject: (id: number) => ipcRenderer.invoke('delete-project', id),

  // Milestones
  getMilestones: (projectId: number) => ipcRenderer.invoke('get-milestones', projectId),
  createMilestone: (projectId: number, title: string, date: string, order: number) =>
    ipcRenderer.invoke('create-milestone', projectId, title, date, order),
  updateMilestone: (id: number, title: string, description: string, dueDate: string) =>
    ipcRenderer.invoke('update-milestone', id, title, description, dueDate),
  deleteMilestone: (id: number) => ipcRenderer.invoke('delete-milestone', id),

  // Tasks
  getTasks: (projectId: number) => ipcRenderer.invoke('get-tasks', projectId),
  createTask: (projectId: number, title: string, description: string) =>
    ipcRenderer.invoke('create-task', projectId, title, description),
  updateTask: (id: number, title: string, description: string, completed: boolean) =>
    ipcRenderer.invoke('update-task', id, title, description, completed),
  deleteTask: (id: number) => ipcRenderer.invoke('delete-task', id),

  // Notes
  getNotes: (projectId: number) => ipcRenderer.invoke('get-notes', projectId),
  createNote: (projectId: number, title: string, content: string, folderId?: number) =>
    ipcRenderer.invoke('create-note', projectId, title, content, folderId),
  updateNote: (id: number, title: string, content: string, folderId?: number) =>
    ipcRenderer.invoke('update-note', id, title, content, folderId),
  deleteNote: (id: number) => ipcRenderer.invoke('delete-note', id),

  // Folders
  getFolders: (projectId: number) => ipcRenderer.invoke('get-folders', projectId),
  createFolder: (projectId: number, name: string, parentId?: number) =>
    ipcRenderer.invoke('create-folder', projectId, name, parentId),
  updateFolder: (id: number, name: string) => ipcRenderer.invoke('update-folder', id, name),
  deleteFolder: (id: number) => ipcRenderer.invoke('delete-folder', id),

  // Tags
  getTags: (projectId: number) => ipcRenderer.invoke('get-tags', projectId),
  createTag: (projectId: number, name: string, color: string) =>
    ipcRenderer.invoke('create-tag', projectId, name, color),
  updateTag: (id: number, name: string, color: string) =>
    ipcRenderer.invoke('update-tag', id, name, color),
  deleteTag: (id: number) => ipcRenderer.invoke('delete-tag', id),

  // Links
  linkTaskToMilestone: (taskId: number, milestoneId: number) =>
    ipcRenderer.invoke('link-task-to-milestone', taskId, milestoneId),
  unlinkTaskFromMilestone: (taskId: number) =>
    ipcRenderer.invoke('unlink-task-from-milestone', taskId),
  linkNoteToMilestone: (noteId: number, milestoneId: number) =>
    ipcRenderer.invoke('link-note-to-milestone', noteId, milestoneId),
  unlinkNoteFromMilestone: (noteId: number) =>
    ipcRenderer.invoke('unlink-note-from-milestone', noteId),
  linkNoteToTask: (noteId: number, taskId: number) =>
    ipcRenderer.invoke('link-note-to-task', noteId, taskId),
  unlinkNoteFromTask: (noteId: number) =>
    ipcRenderer.invoke('unlink-note-from-task', noteId),

  // Tags
  addTagToTask: (taskId: number, tagId: number) =>
    ipcRenderer.invoke('add-tag-to-task', taskId, tagId),
  removeTagFromTask: (taskId: number, tagId: number) =>
    ipcRenderer.invoke('remove-tag-from-task', taskId, tagId),
  syncTaskTags: (taskId: number, tagIds: number[]) =>
    ipcRenderer.invoke('sync-task-tags', taskId, tagIds),
  addTagToNote: (noteId: number, tagId: number) =>
    ipcRenderer.invoke('add-tag-to-note', noteId, tagId),
  removeTagFromNote: (noteId: number, tagId: number) =>
    ipcRenderer.invoke('remove-tag-from-note', noteId, tagId),
  syncNoteTags: (noteId: number, tagIds: number[]) =>
    ipcRenderer.invoke('sync-note-tags', noteId, tagIds),
});

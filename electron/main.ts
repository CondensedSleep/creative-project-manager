import { app, BrowserWindow, ipcMain } from 'electron';
import * as path from 'path';
import { Database } from './database';

let mainWindow: BrowserWindow | null = null;
let db: Database;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  // In development, load from Vite dev server
  const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;
  
  if (isDev) {
    mainWindow.loadURL('http://localhost:5174');
    mainWindow.webContents.openDevTools();
  } else {
    // In production, load from built files
    mainWindow.loadFile(path.join(__dirname, '../dist-react/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  // Initialize database
  const userDataPath = app.getPath('userData');
  const dbPath = path.join(userDataPath, 'projects.db');
  db = new Database(dbPath);

  // Set up IPC handlers
  setupIpcHandlers();

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

function setupIpcHandlers() {
  // Projects
  ipcMain.handle('get-projects', () => db.getProjects());
  ipcMain.handle('create-project', (_, name: string, description: string) =>
    db.createProject(name, description)
  );
  ipcMain.handle('update-project', (_, id: number, name: string, description: string) =>
    db.updateProject(id, name, description)
  );
  ipcMain.handle('delete-project', (_, id: number) => db.deleteProject(id));

  // Milestones
  ipcMain.handle('get-milestones', (_, projectId: number) => db.getMilestones(projectId));
  ipcMain.handle('create-milestone', (_, projectId: number, title: string, startDate: string | null, endDate: string | null, order: number) =>
    db.createMilestone(projectId, title, startDate, endDate, order)
  );
  ipcMain.handle('update-milestone', (_, id: number, title: string, description: string, startDate: string | null, endDate: string | null) =>
    db.updateMilestone(id, title, description, startDate, endDate)
  );
  ipcMain.handle('delete-milestone', (_, id: number) => db.deleteMilestone(id));

  // Tasks
  ipcMain.handle('get-tasks', (_, projectId: number) => db.getTasks(projectId));
  ipcMain.handle('create-task', (_, projectId: number, title: string, description: string) =>
    db.createTask(projectId, title, description)
  );
  ipcMain.handle('update-task', (_, id: number, title: string, description: string, completed: boolean) =>
    db.updateTask(id, title, description, completed)
  );
  ipcMain.handle('update-task-milestone', (_, taskId: number, milestoneId: number | null, orderIndex: number) =>
    db.updateTaskMilestone(taskId, milestoneId, orderIndex)
  );
  ipcMain.handle('batch-update-task-orders', (_, updates: Array<{ id: number, milestoneId: number, orderIndex: number }>) =>
    db.batchUpdateTaskOrders(updates)
  );
  ipcMain.handle('batch-update-sidebar-task-orders', (_, updates: Array<{ id: number, orderIndex: number }>) =>
    db.batchUpdateSidebarTaskOrders(updates)
  );
  ipcMain.handle('delete-task', (_, id: number) => db.deleteTask(id));

  // Subtasks
  ipcMain.handle('create-subtask', (_, taskId: number, title: string, orderIndex: number, parentSubtaskId?: number) =>
    db.createSubtask(taskId, title, orderIndex, parentSubtaskId)
  );
  ipcMain.handle('update-subtask', (_, id: number, title: string, completed: boolean) =>
    db.updateSubtask(id, title, completed)
  );
  ipcMain.handle('delete-subtask', (_, id: number) => db.deleteSubtask(id));
  ipcMain.handle('delete-all-subtasks-for-task', (_, taskId: number) => db.deleteAllSubtasksForTask(taskId));

  // Notes
  ipcMain.handle('get-notes', (_, projectId: number) => db.getNotes(projectId));
  ipcMain.handle('create-note', (_, projectId: number, title: string, content: string, folderId?: number) =>
    db.createNote(projectId, title, content, folderId)
  );
  ipcMain.handle('update-note', (_, id: number, title: string, content: string, folderId?: number) =>
    db.updateNote(id, title, content, folderId)
  );
  ipcMain.handle('update-note-milestone', (_, noteId: number, milestoneId: number | null, orderIndex: number) =>
    db.updateNoteMilestone(noteId, milestoneId, orderIndex)
  );
  ipcMain.handle('batch-update-note-orders', (_, updates: Array<{ id: number, milestoneId: number, orderIndex: number }>) =>
    db.batchUpdateNoteOrders(updates)
  );
  ipcMain.handle('batch-update-sidebar-note-orders', (_, updates: Array<{ id: number, orderIndex: number }>) =>
    db.batchUpdateSidebarNoteOrders(updates)
  );
  ipcMain.handle('delete-note', (_, id: number) => db.deleteNote(id));

  // Folders
  ipcMain.handle('get-folders', (_, projectId: number) => db.getFolders(projectId));
  ipcMain.handle('create-folder', (_, projectId: number, name: string, parentId?: number) =>
    db.createFolder(projectId, name, parentId)
  );
  ipcMain.handle('update-folder', (_, id: number, name: string) => db.updateFolder(id, name));
  ipcMain.handle('delete-folder', (_, id: number) => db.deleteFolder(id));

  // Tags
  ipcMain.handle('get-tags', (_, projectId: number) => db.getTags(projectId));
  ipcMain.handle('create-tag', (_, projectId: number, name: string, color: string) =>
    db.createTag(projectId, name, color)
  );
  ipcMain.handle('update-tag', (_, id: number, name: string, color: string) =>
    db.updateTag(id, name, color)
  );
  ipcMain.handle('delete-tag', (_, id: number) => db.deleteTag(id));

  // Task-Milestone Links
  ipcMain.handle('link-task-to-milestone', (_, taskId: number, milestoneId: number) =>
    db.linkTaskToMilestone(taskId, milestoneId)
  );
  ipcMain.handle('unlink-task-from-milestone', (_, taskId: number) =>
    db.unlinkTaskFromMilestone(taskId)
  );

  // Note-Milestone Links
  ipcMain.handle('link-note-to-milestone', (_, noteId: number, milestoneId: number) =>
    db.linkNoteToMilestone(noteId, milestoneId)
  );
  ipcMain.handle('unlink-note-from-milestone', (_, noteId: number) =>
    db.unlinkNoteFromMilestone(noteId)
  );

  // Note-Task Links
  ipcMain.handle('link-note-to-task', (_, noteId: number, taskId: number) =>
    db.linkNoteToTask(noteId, taskId)
  );
  ipcMain.handle('unlink-note-from-task', (_, noteId: number) =>
    db.unlinkNoteFromTask(noteId)
  );

  // Task Tags
  ipcMain.handle('add-tag-to-task', (_, taskId: number, tagId: number) =>
    db.addTagToTask(taskId, tagId)
  );
  ipcMain.handle('remove-tag-from-task', (_, taskId: number, tagId: number) =>
    db.removeTagFromTask(taskId, tagId)
  );
  ipcMain.handle('sync-task-tags', (_, taskId: number, tagIds: number[]) =>
    db.syncTaskTags(taskId, tagIds)
  );

  // Note Tags
  ipcMain.handle('add-tag-to-note', (_, noteId: number, tagId: number) =>
    db.addTagToNote(noteId, tagId)
  );
  ipcMain.handle('remove-tag-from-note', (_, noteId: number, tagId: number) =>
    db.removeTagFromNote(noteId, tagId)
  );
  ipcMain.handle('sync-note-tags', (_, noteId: number, tagIds: number[]) =>
    db.syncNoteTags(noteId, tagIds)
  );
}

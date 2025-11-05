import BetterSqlite3 from 'better-sqlite3';

export class Database {
  private db: BetterSqlite3.Database;

  constructor(dbPath: string) {
    this.db = new BetterSqlite3(dbPath);
    this.initialize();
  }

  private initialize() {
    // Create tables
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS projects (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        description TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS milestones (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        project_id INTEGER NOT NULL,
        title TEXT NOT NULL,
        description TEXT,
        start_date TEXT,
        end_date TEXT,
        order_index INTEGER NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS tasks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        project_id INTEGER NOT NULL,
        title TEXT NOT NULL,
        description TEXT,
        completed BOOLEAN DEFAULT 0,
        milestone_id INTEGER,
        order_index INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
        FOREIGN KEY (milestone_id) REFERENCES milestones(id) ON DELETE SET NULL
      );

      CREATE TABLE IF NOT EXISTS subtasks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        task_id INTEGER NOT NULL,
        parent_subtask_id INTEGER,
        title TEXT NOT NULL,
        completed BOOLEAN DEFAULT 0,
        order_index INTEGER NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE,
        FOREIGN KEY (parent_subtask_id) REFERENCES subtasks(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS folders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        project_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        parent_id INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
        FOREIGN KEY (parent_id) REFERENCES folders(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS notes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        project_id INTEGER NOT NULL,
        title TEXT NOT NULL,
        content TEXT,
        folder_id INTEGER,
        milestone_id INTEGER,
        task_id INTEGER,
        order_index INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
        FOREIGN KEY (folder_id) REFERENCES folders(id) ON DELETE SET NULL,
        FOREIGN KEY (milestone_id) REFERENCES milestones(id) ON DELETE SET NULL,
        FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE SET NULL
      );

      CREATE TABLE IF NOT EXISTS tags (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        project_id INTEGER NOT NULL,
        name TEXT NOT NULL,
        color TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS task_tags (
        task_id INTEGER NOT NULL,
        tag_id INTEGER NOT NULL,
        PRIMARY KEY (task_id, tag_id),
        FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE,
        FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE
      );

      CREATE TABLE IF NOT EXISTS note_tags (
        note_id INTEGER NOT NULL,
        tag_id INTEGER NOT NULL,
        PRIMARY KEY (note_id, tag_id),
        FOREIGN KEY (note_id) REFERENCES notes(id) ON DELETE CASCADE,
        FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE
      );

      -- Create indices for better query performance
      CREATE INDEX IF NOT EXISTS idx_tasks_project_milestone ON tasks(project_id, milestone_id);
      CREATE INDEX IF NOT EXISTS idx_tasks_order ON tasks(milestone_id, order_index);
      CREATE INDEX IF NOT EXISTS idx_notes_project_milestone ON notes(project_id, milestone_id);
      CREATE INDEX IF NOT EXISTS idx_notes_order ON notes(milestone_id, order_index);
      CREATE INDEX IF NOT EXISTS idx_subtasks_task ON subtasks(task_id, parent_subtask_id);
      CREATE INDEX IF NOT EXISTS idx_milestones_project ON milestones(project_id, order_index);
      
      -- Add sidebar_order_index columns if they don't exist
      -- This allows independent ordering in sidebar vs milestones
    `);
    
    // Add sidebar_order_index columns if they don't exist
    try {
      this.db.prepare('ALTER TABLE tasks ADD COLUMN sidebar_order_index INTEGER DEFAULT 0').run();
    } catch (e) {
      // Column might already exist, ignore error
    }
    
    try {
      this.db.prepare('ALTER TABLE notes ADD COLUMN sidebar_order_index INTEGER DEFAULT 0').run();
    } catch (e) {
      // Column might already exist, ignore error
    }
    
    // Create indices for sidebar ordering
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_tasks_sidebar_order ON tasks(project_id, sidebar_order_index);
      CREATE INDEX IF NOT EXISTS idx_notes_sidebar_order ON notes(project_id, sidebar_order_index);
    `);
  }

  // Projects
  getProjects() {
    return this.db.prepare('SELECT * FROM projects ORDER BY updated_at DESC').all();
  }

  createProject(name: string, description: string) {
    const result = this.db.prepare('INSERT INTO projects (name, description) VALUES (?, ?)').run(name, description);
    return result.lastInsertRowid;
  }

  updateProject(id: number, name: string, description: string) {
    return this.db.prepare('UPDATE projects SET name = ?, description = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(name, description, id);
  }

  deleteProject(id: number) {
    return this.db.prepare('DELETE FROM projects WHERE id = ?').run(id);
  }

  // Milestones
  getMilestones(projectId: number) {
    return this.db.prepare('SELECT * FROM milestones WHERE project_id = ? ORDER BY order_index').all(projectId);
  }

  createMilestone(projectId: number, title: string, startDate: string | null, endDate: string | null, order: number) {
    const result = this.db.prepare('INSERT INTO milestones (project_id, title, start_date, end_date, order_index) VALUES (?, ?, ?, ?, ?)').run(projectId, title, startDate, endDate, order);
    return result.lastInsertRowid;
  }

  updateMilestone(id: number, title: string, description: string, startDate: string | null, endDate: string | null) {
    return this.db.prepare('UPDATE milestones SET title = ?, description = ?, start_date = ?, end_date = ? WHERE id = ?').run(title, description, startDate, endDate, id);
  }

  deleteMilestone(id: number) {
    return this.db.prepare('DELETE FROM milestones WHERE id = ?').run(id);
  }

  // Tasks
  getTasks(projectId: number) {
    const tasks = this.db.prepare(`
      SELECT t.*, GROUP_CONCAT(tag.id) as tag_ids, GROUP_CONCAT(tag.name) as tag_names, GROUP_CONCAT(tag.color) as tag_colors
      FROM tasks t
      LEFT JOIN task_tags tt ON t.id = tt.task_id
      LEFT JOIN tags tag ON tt.tag_id = tag.id
      WHERE t.project_id = ?
      GROUP BY t.id
      ORDER BY t.sidebar_order_index ASC, t.created_at DESC
    `).all(projectId) as any[];

    return tasks.map(task => ({
      ...task,
      tags: task.tag_ids ? task.tag_ids.split(',').map((id: string, idx: number) => ({
        id: parseInt(id),
        name: task.tag_names.split(',')[idx],
        color: task.tag_colors.split(',')[idx],
      })) : [],
      subtasks: this.getSubtasks(task.id),
    }));
  }

  getSubtasks(taskId: number, parentSubtaskId: number | null = null): any[] {
    const subtasks = this.db.prepare(`
      SELECT * FROM subtasks 
      WHERE task_id = ? AND ${parentSubtaskId ? 'parent_subtask_id = ?' : 'parent_subtask_id IS NULL'}
      ORDER BY order_index
    `).all(parentSubtaskId ? [taskId, parentSubtaskId] : [taskId]) as any[];

    return subtasks.map(subtask => ({
      ...subtask,
      subtasks: this.getSubtasks(taskId, subtask.id),
    }));
  }

  createTask(projectId: number, title: string, description: string) {
    const result = this.db.prepare('INSERT INTO tasks (project_id, title, description) VALUES (?, ?, ?)').run(projectId, title, description);
    return result.lastInsertRowid;
  }

  createSubtask(taskId: number, title: string, orderIndex: number, parentSubtaskId: number | null = null) {
    const result = this.db.prepare('INSERT INTO subtasks (task_id, title, order_index, parent_subtask_id) VALUES (?, ?, ?, ?)').run(taskId, title, orderIndex, parentSubtaskId);
    return result.lastInsertRowid;
  }

  updateSubtask(id: number, title: string, completed: boolean) {
    return this.db.prepare('UPDATE subtasks SET title = ?, completed = ? WHERE id = ?').run(title, completed ? 1 : 0, id);
  }

  deleteSubtask(id: number) {
    return this.db.prepare('DELETE FROM subtasks WHERE id = ?').run(id);
  }

  deleteAllSubtasksForTask(taskId: number) {
    return this.db.prepare('DELETE FROM subtasks WHERE task_id = ?').run(taskId);
  }

  updateTask(id: number, title: string, description: string, completed: boolean) {
    return this.db.prepare('UPDATE tasks SET title = ?, description = ?, completed = ? WHERE id = ?').run(title, description, completed ? 1 : 0, id);
  }

  updateTaskMilestone(taskId: number, milestoneId: number | null, orderIndex: number) {
    return this.db.prepare('UPDATE tasks SET milestone_id = ?, order_index = ? WHERE id = ?').run(milestoneId, orderIndex, taskId);
  }

  batchUpdateTaskOrders(updates: Array<{ id: number, milestoneId: number, orderIndex: number }>) {
    const stmt = this.db.prepare('UPDATE tasks SET milestone_id = ?, order_index = ? WHERE id = ?');
    const transaction = this.db.transaction((items: typeof updates) => {
      for (const item of items) {
        stmt.run(item.milestoneId, item.orderIndex, item.id);
      }
    });
    transaction(updates);
  }

  batchUpdateSidebarTaskOrders(updates: Array<{ id: number, orderIndex: number }>) {
    const stmt = this.db.prepare('UPDATE tasks SET sidebar_order_index = ? WHERE id = ?');
    const transaction = this.db.transaction((items: typeof updates) => {
      for (const item of items) {
        stmt.run(item.orderIndex, item.id);
      }
    });
    transaction(updates);
  }

  deleteTask(id: number) {
    return this.db.prepare('DELETE FROM tasks WHERE id = ?').run(id);
  }

  // Notes
  getNotes(projectId: number) {
    const notes = this.db.prepare(`
      SELECT n.*, GROUP_CONCAT(tag.id) as tag_ids, GROUP_CONCAT(tag.name) as tag_names, GROUP_CONCAT(tag.color) as tag_colors
      FROM notes n
      LEFT JOIN note_tags nt ON n.id = nt.note_id
      LEFT JOIN tags tag ON nt.tag_id = tag.id
      WHERE n.project_id = ?
      GROUP BY n.id
      ORDER BY n.sidebar_order_index ASC, n.updated_at DESC
    `).all(projectId) as any[];

    return notes.map(note => ({
      ...note,
      tags: note.tag_ids ? note.tag_ids.split(',').map((id: string, idx: number) => ({
        id: parseInt(id),
        name: note.tag_names.split(',')[idx],
        color: note.tag_colors.split(',')[idx],
      })) : [],
    }));
  }

  createNote(projectId: number, title: string, content: string, folderId?: number) {
    const result = this.db.prepare('INSERT INTO notes (project_id, title, content, folder_id) VALUES (?, ?, ?, ?)').run(projectId, title, content, folderId || null);
    return result.lastInsertRowid;
  }

  updateNote(id: number, title: string, content: string, folderId?: number) {
    return this.db.prepare('UPDATE notes SET title = ?, content = ?, folder_id = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(title, content, folderId || null, id);
  }

  updateNoteMilestone(noteId: number, milestoneId: number | null, orderIndex: number) {
    return this.db.prepare('UPDATE notes SET milestone_id = ?, order_index = ? WHERE id = ?').run(milestoneId, orderIndex, noteId);
  }

  batchUpdateNoteOrders(updates: Array<{ id: number, milestoneId: number, orderIndex: number }>) {
    const stmt = this.db.prepare('UPDATE notes SET milestone_id = ?, order_index = ? WHERE id = ?');
    const transaction = this.db.transaction((items: typeof updates) => {
      for (const item of items) {
        stmt.run(item.milestoneId, item.orderIndex, item.id);
      }
    });
    transaction(updates);
  }

  batchUpdateSidebarNoteOrders(updates: Array<{ id: number, orderIndex: number }>) {
    const stmt = this.db.prepare('UPDATE notes SET sidebar_order_index = ? WHERE id = ?');
    const transaction = this.db.transaction((items: typeof updates) => {
      for (const item of items) {
        stmt.run(item.orderIndex, item.id);
      }
    });
    transaction(updates);
  }

  deleteNote(id: number) {
    return this.db.prepare('DELETE FROM notes WHERE id = ?').run(id);
  }

  // Folders
  getFolders(projectId: number) {
    return this.db.prepare('SELECT * FROM folders WHERE project_id = ? ORDER BY name').all(projectId);
  }

  createFolder(projectId: number, name: string, parentId?: number) {
    const result = this.db.prepare('INSERT INTO folders (project_id, name, parent_id) VALUES (?, ?, ?)').run(projectId, name, parentId || null);
    return result.lastInsertRowid;
  }

  updateFolder(id: number, name: string) {
    return this.db.prepare('UPDATE folders SET name = ? WHERE id = ?').run(name, id);
  }

  deleteFolder(id: number) {
    return this.db.prepare('DELETE FROM folders WHERE id = ?').run(id);
  }

  // Tags
  getTags(projectId: number) {
    return this.db.prepare('SELECT * FROM tags WHERE project_id = ? ORDER BY name').all(projectId);
  }

  createTag(projectId: number, name: string, color: string) {
    const result = this.db.prepare('INSERT INTO tags (project_id, name, color) VALUES (?, ?, ?)').run(projectId, name, color);
    return result.lastInsertRowid;
  }

  updateTag(id: number, name: string, color: string) {
    return this.db.prepare('UPDATE tags SET name = ?, color = ? WHERE id = ?').run(name, color, id);
  }

  deleteTag(id: number) {
    return this.db.prepare('DELETE FROM tags WHERE id = ?').run(id);
  }

  // Task-Milestone Links
  linkTaskToMilestone(taskId: number, milestoneId: number) {
    return this.db.prepare('UPDATE tasks SET milestone_id = ? WHERE id = ?').run(milestoneId, taskId);
  }

  unlinkTaskFromMilestone(taskId: number) {
    return this.db.prepare('UPDATE tasks SET milestone_id = NULL WHERE id = ?').run(taskId);
  }

  // Note-Milestone Links
  linkNoteToMilestone(noteId: number, milestoneId: number) {
    return this.db.prepare('UPDATE notes SET milestone_id = ? WHERE id = ?').run(milestoneId, noteId);
  }

  unlinkNoteFromMilestone(noteId: number) {
    return this.db.prepare('UPDATE notes SET milestone_id = NULL WHERE id = ?').run(noteId);
  }

  // Note-Task Links
  linkNoteToTask(noteId: number, taskId: number) {
    return this.db.prepare('UPDATE notes SET task_id = ? WHERE id = ?').run(taskId, noteId);
  }

  unlinkNoteFromTask(noteId: number) {
    return this.db.prepare('UPDATE notes SET task_id = NULL WHERE id = ?').run(noteId);
  }

  // Task Tags
  addTagToTask(taskId: number, tagId: number) {
    return this.db.prepare('INSERT OR IGNORE INTO task_tags (task_id, tag_id) VALUES (?, ?)').run(taskId, tagId);
  }

  removeTagFromTask(taskId: number, tagId: number) {
    return this.db.prepare('DELETE FROM task_tags WHERE task_id = ? AND tag_id = ?').run(taskId, tagId);
  }

  syncTaskTags(taskId: number, tagIds: number[]) {
    // Remove all existing tags
    this.db.prepare('DELETE FROM task_tags WHERE task_id = ?').run(taskId);
    // Add new tags
    const stmt = this.db.prepare('INSERT INTO task_tags (task_id, tag_id) VALUES (?, ?)');
    for (const tagId of tagIds) {
      stmt.run(taskId, tagId);
    }
  }

  // Note Tags
  addTagToNote(noteId: number, tagId: number) {
    return this.db.prepare('INSERT OR IGNORE INTO note_tags (note_id, tag_id) VALUES (?, ?)').run(noteId, tagId);
  }

  removeTagFromNote(noteId: number, tagId: number) {
    return this.db.prepare('DELETE FROM note_tags WHERE note_id = ? AND tag_id = ?').run(noteId, tagId);
  }

  syncNoteTags(noteId: number, tagIds: number[]) {
    // Remove all existing tags
    this.db.prepare('DELETE FROM note_tags WHERE note_id = ?').run(noteId);
    // Add new tags
    const stmt = this.db.prepare('INSERT INTO note_tags (note_id, tag_id) VALUES (?, ?)');
    for (const tagId of tagIds) {
      stmt.run(noteId, tagId);
    }
  }
}

# Creative Project Manager

A desktop application for managing creative projects with an intuitive timeline, drag-and-drop functionality, and local data storage.

## Features

- **Timeline View**: Visual representation of project milestones with linked tasks and notes
- **Task Management**: Create, organize, and track tasks with tags and completion status
- **Notes Organization**: Keep notes organized with folders and link them to milestones or tasks
- **Drag & Drop**: Easily link tasks and notes to milestones by dragging them from the sidebar
- **Tag System**: Organize and categorize tasks and notes with customizable colored tags
- **Local Storage**: All data stored locally in SQLite database for privacy and offline access
- **Project Switching**: Manage multiple projects and switch between them seamlessly
- **Search**: Quickly find tasks and notes across your project

## Getting Started

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn

### Installation

1. Clone or download this repository
2. Navigate to the project directory
3. Install dependencies:

```bash
npm install
```

### Development

To run the app in development mode:

```bash
npm run dev
```

This will start both the Vite dev server and Electron in development mode.

### Building

To build the application for production:

```bash
npm run build
```

To package the application:

```bash
npm run package
```

## Usage

1. **Create a Project**: Click "+ New Project" in the header to create your first project
2. **Add Milestones**: Click "+ Add Milestone" in the timeline to create project milestones
3. **Create Tasks & Notes**: Use the "+ Add" buttons in the sidebar to create tasks and notes
4. **Link Items**: Drag tasks or notes from the sidebar and drop them into milestone cards to link them
5. **Search**: Use the search bar to filter tasks and notes
6. **Manage Tags**: Click "Manage Tags" to create and organize tags for better categorization

## Technology Stack

- **Electron**: Desktop application framework
- **React**: UI framework
- **TypeScript**: Type-safe development
- **Tailwind CSS**: Utility-first styling
- **React Beautiful DnD**: Drag and drop functionality
- **SQLite (better-sqlite3)**: Local database storage
- **Vite**: Fast build tool and dev server

## Project Structure

```
├── electron/           # Electron main process code
│   ├── main.ts        # Main process entry point
│   ├── preload.ts     # Preload script for IPC
│   └── database.ts    # Database layer
├── src/               # React application code
│   ├── components/    # React components
│   ├── types.ts       # TypeScript type definitions
│   ├── App.tsx        # Main App component
│   └── main.tsx       # React entry point
└── package.json       # Project dependencies and scripts
```

## Data Storage

All project data is stored locally in an SQLite database located in your user data directory:

- macOS: `~/Library/Application Support/creative-project-manager/projects.db`
- Windows: `%APPDATA%/creative-project-manager/projects.db`
- Linux: `~/.config/creative-project-manager/projects.db`

## License

MIT

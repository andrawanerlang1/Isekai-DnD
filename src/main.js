'use strict';
const { app, BrowserWindow, Menu, session } = require('electron');
const path = require('path');

// Only one copy of the game may run. A second copy can't get the lock on the
// save storage, so anything it saved (autosave, soul memory, codex) would be lost.
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  // Saves live in localStorage, which Chromium writes to disk in batches.
  // Flush it whenever the game could be closing, and regularly in between.
  const flushSaves = () => {
    try { session.defaultSession.flushStorageData(); } catch (e) { /* app is shutting down */ }
  };

  const createWindow = () => {
    const win = new BrowserWindow({
      width: 1200,
      height: 820,
      minWidth: 960,
      minHeight: 680,
      backgroundColor: '#14101f',
      title: 'Isekai DnD',
      webPreferences: {
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
      },
    });
    Menu.setApplicationMenu(null);
    win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
    win.on('close', flushSaves);
  };

  app.on('second-instance', () => {
    const win = BrowserWindow.getAllWindows()[0];
    if (!win) { createWindow(); return; }
    if (win.isMinimized()) win.restore();
    win.focus();
  });

  app.whenReady().then(() => {
    createWindow();
    setInterval(flushSaves, 15000);
    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });

  app.on('before-quit', flushSaves);
  for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, () => { flushSaves(); app.quit(); });

  // It's a game: closing the window quits it on every platform (also on macOS),
  // so no hidden copy keeps running and blocking the next launch.
  app.on('window-all-closed', () => {
    flushSaves();
    app.quit();
  });
}

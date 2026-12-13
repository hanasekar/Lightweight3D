const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');

function createWindow() {
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 900,
    minHeight: 600,
    backgroundColor: '#202226',
    title: 'Lightweight3D',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });
  win.loadFile('index.html');
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

ipcMain.handle('project:save', async (_event, data) => {
  const result = await dialog.showSaveDialog({
    title: 'Save Lightweight3D Project',
    defaultPath: 'untitled.l3d',
    filters: [{ name: 'Lightweight3D Project', extensions: ['l3d', 'json'] }]
  });
  if (result.canceled || !result.filePath) return { canceled: true };
  fs.writeFileSync(result.filePath, JSON.stringify(data, null, 2), 'utf8');
  return { canceled: false, filePath: result.filePath };
});

ipcMain.handle('project:open', async () => {
  const result = await dialog.showOpenDialog({
    title: 'Open Lightweight3D Project',
    properties: ['openFile'],
    filters: [{ name: 'Lightweight3D Project', extensions: ['l3d', 'json'] }]
  });
  if (result.canceled || !result.filePaths[0]) return { canceled: true };
  const data = JSON.parse(fs.readFileSync(result.filePaths[0], 'utf8'));
  return { canceled: false, data, filePath: result.filePaths[0] };
});

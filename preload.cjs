const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('projectAPI', {
  save: (data) => ipcRenderer.invoke('project:save', data),
  open: () => ipcRenderer.invoke('project:open')
});

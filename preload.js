const { contextBridge, ipcRenderer, webUtils } = require('electron');

contextBridge.exposeInMainWorld('bugApi', {
  getConfig: () => ipcRenderer.invoke('config:get'),
  setConfig: (partial) => ipcRenderer.invoke('config:set', partial),
  getState: () => ipcRenderer.invoke('state:get'),
  hotkeyStatus: () => ipcRenderer.invoke('hotkeys:status'),
  setIgnore: (ignore) => ipcRenderer.send('overlay:ignore', ignore),
  cmd: (c) => ipcRenderer.send('cmd', c),
  openFile: (filters) => ipcRenderer.invoke('dialog:open', filters),
  openPath: (p) => ipcRenderer.invoke('shell:open', p),
  importCreature: (o) => ipcRenderer.invoke('creature:import', o),
  ai3d: (o) => ipcRenderer.invoke('creature:ai3d', o),
  ai3dInfo: () => ipcRenderer.invoke('ai3d:info'),
  deleteCreatureFile: (rel) => ipcRenderer.invoke('creature:delete-file', rel),
  pathForFile: (file) => webUtils.getPathForFile(file),
  barSpawnMenu: () => ipcRenderer.send('bar:spawn-menu'),
  barSettings: (tab) => ipcRenderer.send('bar:settings', tab),
  barEffectMenu: () => ipcRenderer.send('bar:effect-menu'),
  barCollapse: (v) => ipcRenderer.send('bar:collapse', v),
  barFit: (w) => ipcRenderer.send('bar:fit', w),
  creatureList: () => ipcRenderer.invoke('creatures:list'),
  creatureOp: (op) => ipcRenderer.send('creatures:op', op),
  on: (channel, fn) => {
    if (!['cmd', 'config', 'cursor', 'hotkey-status', 'nav'].includes(channel)) return;
    ipcRenderer.on(channel, (_e, data) => fn(data));
  },
});

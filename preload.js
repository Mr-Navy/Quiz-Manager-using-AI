const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('api', {
    questions: {
        getAll: () => ipcRenderer.invoke('questions:getAll'),
        add: (q) => ipcRenderer.invoke('questions:add', q),
        update: (q) => ipcRenderer.invoke('questions:update', q),
        delete: (id) => ipcRenderer.invoke('questions:delete', id),
        resetUsed: () => ipcRenderer.invoke('questions:resetUsed'),
    },
    teams: {
        getAll: () => ipcRenderer.invoke('teams:getAll'),
        add: (data) => ipcRenderer.invoke('teams:add', data),
        delete: (id) => ipcRenderer.invoke('teams:delete', id),
    },
    matches: {
        getAll: () => ipcRenderer.invoke('matches:getAll'),
        generate: (qpt) => ipcRenderer.invoke('matches:generate', qpt),
        start: (matchId) => ipcRenderer.invoke('matches:start', matchId),
        getState: (matchId) => ipcRenderer.invoke('matches:getState', matchId),
        getQuestion: (matchId, teamId) => ipcRenderer.invoke('matches:getQuestion', { matchId, teamId }),
        submitAnswer: (data) => ipcRenderer.invoke('matches:submitAnswer', data),
    },
    stats: {
        get: () => ipcRenderer.invoke('stats:get'),
    }
})

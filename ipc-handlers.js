const { ipcMain } = require('electron')
const db = require('./database')

function registerIpcHandlers() {
    ipcMain.handle('questions:getAll', () => db.getAllQuestions())
    ipcMain.handle('questions:add', (_, q) => db.addQuestion(q))
    ipcMain.handle('questions:update', (_, q) => { const { id, ...rest } = q; return db.updateQuestion(id, rest) })
    ipcMain.handle('questions:delete', (_, id) => db.deleteQuestion(id))
    ipcMain.handle('questions:resetUsed', () => db.resetAllUsedFlags())

    ipcMain.handle('teams:getAll', () => db.getAllTeams())
    ipcMain.handle('teams:add', (_, d) => {
        try {
            return { success: true, ...db.addTeam(d.school_name, d.team_name, d.members) }
        } catch (e) {
            return { success: false, error: e.message }
        }
    })
    ipcMain.handle('teams:delete', (_, id) => db.deleteTeam(id))


    ipcMain.handle('matches:getAll', () => db.getAllMatches())
    ipcMain.handle('matches:generate', (_, qpt) => {
        try { return { success: true, ...db.generateMatches(qpt) } }
        catch (e) { return { success: false, error: e.message } }
    })
    ipcMain.handle('matches:start', (_, matchId) => {
        try { return db.startMatch(matchId) }
        catch (e) { return null }
    })
    ipcMain.handle('matches:getState', (_, matchId) => db.getMatchState(matchId))
    ipcMain.handle('matches:getQuestion', (_, { matchId, teamId }) => {
        try { return { success: true, question: db.getNextQuestion(matchId, teamId) } }
        catch (e) { return { success: false, error: e.message } }
    })
    ipcMain.handle('matches:submitAnswer', (_, d) =>
        db.submitAnswer(d.matchId, d.teamId, d.questionId, d.selectedAnswer)
    )
    ipcMain.handle('stats:get', () => db.getStats())
}

module.exports = { registerIpcHandlers }

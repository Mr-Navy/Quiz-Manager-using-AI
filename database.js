const path = require('path')
const fs = require('fs')
const { app } = require('electron')

let db
let SQL
let dbFilePath

// ── Helpers ──────────────────────────────────────────────────

function saveDb() {
    const data = db.export()
    fs.writeFileSync(dbFilePath, Buffer.from(data))
}

function queryAll(sql, params = []) {
    const stmt = db.prepare(sql)
    stmt.bind(params)
    const rows = []
    while (stmt.step()) rows.push(stmt.getAsObject())
    stmt.free()
    return rows
}

function queryOne(sql, params = []) {
    const rows = queryAll(sql, params)
    return rows.length > 0 ? rows[0] : null
}

// Internal exec — runs SQL without saving to disk (use inside transactions)
function _exec(sql, params = []) {
    db.run(sql, params.length ? params : undefined)
}

// Public run — executes SQL and persists to disk (use for standalone statements)
function run(sql, params = []) {
    db.run(sql, params.length ? params : undefined)
    saveDb()
}

// Transaction wrapper — uses _exec internally, saves only after COMMIT
function runMany(fn) {
    _exec('BEGIN')
    try {
        const result = fn()
        _exec('COMMIT')
        saveDb()
        return result
    } catch (e) {
        try { _exec('ROLLBACK') } catch (_) {}
        throw e
    }
}

// ── Init ─────────────────────────────────────────────────────

async function initDatabase() {
    SQL = await require('sql.js')({
        locateFile: file => path.join(__dirname, 'node_modules/sql.js/dist', file)
    })

    dbFilePath = path.join(app.getPath('userData'), 'quiz.db')

    if (fs.existsSync(dbFilePath)) {
        const buf = fs.readFileSync(dbFilePath)
        db = new SQL.Database(buf)
    } else {
        db = new SQL.Database()
    }

    db.run(`PRAGMA foreign_keys = ON`)
    db.run(`
        CREATE TABLE IF NOT EXISTS questions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            question TEXT NOT NULL,
            option_a TEXT NOT NULL,
            option_b TEXT NOT NULL,
            option_c TEXT NOT NULL,
            option_d TEXT NOT NULL,
            correct_answer TEXT NOT NULL,
            is_used INTEGER DEFAULT 0
        );
        CREATE TABLE IF NOT EXISTS teams (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            school_name TEXT NOT NULL,
            team_name TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS team_members (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            team_id INTEGER NOT NULL,
            member_name TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS matches (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            team1_id INTEGER NOT NULL,
            team2_id INTEGER NOT NULL,
            status TEXT DEFAULT 'pending',
            team1_score INTEGER DEFAULT 0,
            team2_score INTEGER DEFAULT 0,
            current_turn_team_id INTEGER,
            questions_per_team INTEGER DEFAULT 3,
            team1_questions_asked INTEGER DEFAULT 0,
            team2_questions_asked INTEGER DEFAULT 0
        );
        CREATE TABLE IF NOT EXISTS match_questions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            match_id INTEGER NOT NULL,
            question_id INTEGER NOT NULL,
            team_id INTEGER NOT NULL,
            answered_correctly INTEGER
        );
    `)
    saveDb()
}

// ── Questions ────────────────────────────────────────────────

function getAllQuestions() {
    return queryAll('SELECT * FROM questions ORDER BY id DESC')
}

function addQuestion(q) {
    run('INSERT INTO questions (question,option_a,option_b,option_c,option_d,correct_answer) VALUES (?,?,?,?,?,?)',
        [q.question, q.option_a, q.option_b, q.option_c, q.option_d, q.correct_answer])
    const row = queryOne('SELECT last_insert_rowid() as id')
    return { id: row.id }
}

function updateQuestion(id, q) {
    run('UPDATE questions SET question=?,option_a=?,option_b=?,option_c=?,option_d=?,correct_answer=? WHERE id=?',
        [q.question, q.option_a, q.option_b, q.option_c, q.option_d, q.correct_answer, id])
    return { success: true }
}

function deleteQuestion(id) {
    run('DELETE FROM questions WHERE id=?', [id])
    return { success: true }
}

function resetAllUsedFlags() {
    run('UPDATE questions SET is_used=0')
    return { success: true }
}

// ── Teams ─────────────────────────────────────────────────────

function getAllTeams() {
    const teams = queryAll('SELECT * FROM teams ORDER BY id')
    return teams.map(t => {
        const members = queryAll('SELECT member_name FROM team_members WHERE team_id=?', [t.id])
            .map(m => m.member_name)
        return { ...t, members }
    })
}

function addTeam(school_name, team_name, members) {
    return runMany(() => {
        _exec('INSERT INTO teams (school_name,team_name) VALUES (?,?)', [school_name, team_name])
        const row = queryOne('SELECT last_insert_rowid() as id')
        const teamId = row ? Number(row['id'] ?? row['last_insert_rowid()']) : null
        if (!teamId) throw new Error('Failed to retrieve team ID after insert.')
        for (const m of members) {
            _exec('INSERT INTO team_members (team_id,member_name) VALUES (?,?)', [teamId, m])
        }
        return { id: teamId }
    })
}

function deleteTeam(id) {
    runMany(() => {
        _exec('DELETE FROM team_members WHERE team_id=?', [id])
        _exec('DELETE FROM teams WHERE id=?', [id])
    })
    return { success: true }
}

// ── Matches ────────────────────────────────────────────────────

function getAllMatches() {
    return queryAll(`
        SELECT m.*, t1.team_name as team1_name, t1.school_name as team1_school,
               t2.team_name as team2_name, t2.school_name as team2_school
        FROM matches m
        JOIN teams t1 ON t1.id = m.team1_id
        JOIN teams t2 ON t2.id = m.team2_id
        ORDER BY m.id
    `)
}

function generateMatches(questionsPerTeam) {
    return runMany(() => {
        _exec("DELETE FROM matches WHERE status='pending'")
        const teams = queryAll('SELECT id FROM teams ORDER BY RANDOM()')
        if (teams.length < 2) throw new Error('Need at least 2 teams registered.')
        const matchCount = Math.floor(teams.length / 2)
        const needed = matchCount * 2 * questionsPerTeam
        const row = queryOne("SELECT COUNT(*) as c FROM questions WHERE is_used=0")
        const available = row ? (row.c || 0) : 0
        if (available < needed) {
            throw new Error(`Need ${needed} questions for ${matchCount} matches (${questionsPerTeam} per team), but only ${available} are available.`)
        }
        for (let i = 0; i + 1 < teams.length; i += 2) {
            _exec('INSERT INTO matches (team1_id,team2_id,questions_per_team) VALUES (?,?,?)',
                [teams[i].id, teams[i + 1].id, questionsPerTeam])
        }
        return { matchCount }
    })
}

function startMatch(matchId) {
    const m = queryOne('SELECT team1_id FROM matches WHERE id=?', [matchId])
    run("UPDATE matches SET status='active', current_turn_team_id=? WHERE id=?", [m.team1_id, matchId])
    return getMatchState(matchId)
}

function getMatchState(matchId) {
    return queryOne(`
        SELECT m.*, t1.team_name as team1_name, t1.school_name as team1_school,
               t2.team_name as team2_name, t2.school_name as team2_school
        FROM matches m
        JOIN teams t1 ON t1.id = m.team1_id
        JOIN teams t2 ON t2.id = m.team2_id
        WHERE m.id=?
    `, [matchId])
}

function getNextQuestion(matchId, teamId) {
    const q = queryOne("SELECT * FROM questions WHERE is_used=0 ORDER BY RANDOM() LIMIT 1")
    if (!q) throw new Error('No unused questions available in the bank!')
    run('UPDATE questions SET is_used=1 WHERE id=?', [q.id])
    run('INSERT INTO match_questions (match_id,question_id,team_id) VALUES (?,?,?)', [matchId, q.id, teamId])
    return q
}

function submitAnswer(matchId, teamId, questionId, selectedAnswer) {
    return runMany(() => {
        const q = queryOne('SELECT correct_answer FROM questions WHERE id=?', [questionId])
        const isCorrect = q.correct_answer === selectedAnswer ? 1 : 0
        _exec('UPDATE match_questions SET answered_correctly=? WHERE match_id=? AND question_id=?',
            [isCorrect, matchId, questionId])

        const m = queryOne('SELECT * FROM matches WHERE id=?', [matchId])
        if (teamId == m.team1_id) {
            _exec('UPDATE matches SET team1_score=team1_score+?, team1_questions_asked=team1_questions_asked+1, current_turn_team_id=? WHERE id=?',
                [isCorrect, m.team2_id, matchId])
        } else {
            _exec('UPDATE matches SET team2_score=team2_score+?, team2_questions_asked=team2_questions_asked+1, current_turn_team_id=? WHERE id=?',
                [isCorrect, m.team1_id, matchId])
        }

        const updated = queryOne('SELECT * FROM matches WHERE id=?', [matchId])
        const isComplete = updated.team1_questions_asked >= updated.questions_per_team &&
            updated.team2_questions_asked >= updated.questions_per_team
        if (isComplete) _exec("UPDATE matches SET status='completed' WHERE id=?", [matchId])

        return { isCorrect: !!isCorrect, correctAnswer: q.correct_answer, isComplete }
    })
}

function getStats() {
    const total = queryOne('SELECT COUNT(*) as c FROM questions')?.c || 0
    const avail = queryOne("SELECT COUNT(*) as c FROM questions WHERE is_used=0")?.c || 0
    const teams = queryOne('SELECT COUNT(*) as c FROM teams')?.c || 0
    const matches = queryOne('SELECT COUNT(*) as c FROM matches')?.c || 0
    const completed = queryOne("SELECT COUNT(*) as c FROM matches WHERE status='completed'")?.c || 0
    return {
        totalQuestions: total, availableQuestions: avail, usedQuestions: total - avail,
        totalTeams: teams, totalMatches: matches, completedMatches: completed
    }
}

module.exports = {
    initDatabase, getAllQuestions, addQuestion, updateQuestion, deleteQuestion, resetAllUsedFlags,
    getAllTeams, addTeam, deleteTeam,
    getAllMatches, generateMatches, startMatch, getMatchState, getNextQuestion, submitAnswer, getStats
}

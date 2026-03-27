// ============================================================
// views/arena.js — Quiz Arena (Game Show Competition UI)
// ============================================================

let arenaState = {
    matchId: null, match: null, currentQuestion: null,
    phase: 'idle', // idle | question-active | answered | complete
    timerInterval: null, timeLeft: 30
}

async function renderArenaView() {
    const app = document.getElementById('app')

    if (!window._activeMatchId) {
        app.innerHTML = `
        <div class="animate-[fadeIn_0.3s_ease-out] text-center py-24">
            <div class="text-6xl mb-5">⚔️</div>
            <h2 class="text-2xl font-bold text-white mb-3">No Active Match</h2>
            <p class="mb-5" style="color:#6b7280;">Go to Matches and click "Start Match" to begin a competition.</p>
            <button onclick="navigate('matches')" class="btn-primary">Go to Matches →</button>
        </div>`
        return
    }

    arenaState.matchId = window._activeMatchId
    arenaState.match = await window.api.matches.getState(arenaState.matchId)
    arenaState.phase = arenaState.match.status === 'completed' ? 'complete' : 'idle'
    renderArenaUI()
}

function renderArenaUI() {
    const app = document.getElementById('app')
    const m = arenaState.match
    if (!m) return

    const isTeam1Turn = m.current_turn_team_id === m.team1_id
    const currentTeamName = isTeam1Turn ? m.team1_name : m.team2_name

    if (arenaState.phase === 'complete') {
        renderCompletionScreen(app, m); return
    }

    app.innerHTML = `
    <div class="animate-[fadeIn_0.3s_ease-out]" style="min-height:calc(100vh - 48px);">

      <!-- Top bar -->
      <div class="flex items-center justify-between mb-5 px-1">
        <div class="flex items-center gap-3">
          <button onclick="navigate('matches')" class="btn-ghost text-xs py-1 px-3">← Matches</button>
          <span class="text-sm font-semibold" style="color:#4b5563;">LIVE MATCH</span>
        </div>
        <div class="flex items-center gap-2">
          <span class="text-xs" style="color:#4b5563;">Team 1: ${m.team1_questions_asked}/${m.questions_per_team} · Team 2: ${m.team2_questions_asked}/${m.questions_per_team}</span>
          <div style="width:8px;height:8px;border-radius:50%;background:#ef4444;" class="animate-pulse"></div>
          <span class="text-xs font-semibold" style="color:#ef4444;">LIVE</span>
        </div>
      </div>

      <!-- Main Arena Layout -->
      <div class="grid gap-5" style="grid-template-columns:260px 1fr 260px;">

        <!-- Team 1 Panel -->
        <div class="card p-5 flex flex-col items-center text-center transition-all duration-500 ${isTeam1Turn && arenaState.phase !== 'answered' ? 'team-glow-left' : ''}" id="team1-panel">
          ${isTeam1Turn && arenaState.phase === 'idle' ? `<div class="turn-badge text-xs font-bold px-3 py-1 rounded-full mb-3" style="background:rgba(99,102,241,0.2);color:#818cf8;">YOUR TURN ▲</div>` : '<div class="h-6 mb-3"></div>'}
          <div style="width:56px;height:56px;background:linear-gradient(135deg,#6366f1,#4f46e5);border-radius:14px;" class="flex items-center justify-center text-white font-black text-2xl mb-3">
            ${escHtml(m.team1_name.charAt(0))}
          </div>
          <div class="font-bold text-white text-base mb-0.5">${escHtml(m.team1_name)}</div>
          <div class="text-xs mb-4" style="color:#6366f1;">${escHtml(m.team1_school)}</div>
          <div class="score-display font-black mb-1" id="score1" style="font-size:5rem;line-height:1;color:${isTeam1Turn ? '#ffffff' : '#374151'};">${m.team1_score}</div>
          <div class="text-xs" style="color:#4b5563;">SCORE</div>
          <div class="mt-4 w-full">
            <div class="text-xs mb-1" style="color:#4b5563;">Questions: ${m.team1_questions_asked}/${m.questions_per_team}</div>
            <div class="timer-bar">
              <div style="width:${m.questions_per_team ? (m.team1_questions_asked/m.questions_per_team*100) : 0}%;background:#6366f1;" class="timer-fill"></div>
            </div>
          </div>
        </div>

        <!-- Center Question Area -->
        <div class="flex flex-col gap-4" id="center-area">
          ${arenaState.phase === 'idle' ? renderIdleCenter(currentTeamName, isTeam1Turn, m) : ''}
          ${arenaState.phase === 'question-active' ? renderQuestionCenter(isTeam1Turn, m) : ''}
          ${arenaState.phase === 'answered' ? renderAnsweredCenter(isTeam1Turn, m) : ''}
        </div>

        <!-- Team 2 Panel -->
        <div class="card p-5 flex flex-col items-center text-center transition-all duration-500 ${!isTeam1Turn && arenaState.phase !== 'answered' ? 'team-glow-right' : ''}" id="team2-panel">
          ${!isTeam1Turn && arenaState.phase === 'idle' ? `<div class="turn-badge text-xs font-bold px-3 py-1 rounded-full mb-3" style="background:rgba(236,72,153,0.2);color:#f472b6;">YOUR TURN ▲</div>` : '<div class="h-6 mb-3"></div>'}
          <div style="width:56px;height:56px;background:linear-gradient(135deg,#ec4899,#be185d);border-radius:14px;" class="flex items-center justify-center text-white font-black text-2xl mb-3">
            ${escHtml(m.team2_name.charAt(0))}
          </div>
          <div class="font-bold text-white text-base mb-0.5">${escHtml(m.team2_name)}</div>
          <div class="text-xs mb-4" style="color:#ec4899;">${escHtml(m.team2_school)}</div>
          <div class="score-display font-black mb-1" id="score2" style="font-size:5rem;line-height:1;color:${!isTeam1Turn ? '#ffffff' : '#374151'};">${m.team2_score}</div>
          <div class="text-xs" style="color:#4b5563;">SCORE</div>
          <div class="mt-4 w-full">
            <div class="text-xs mb-1" style="color:#4b5563;">Questions: ${m.team2_questions_asked}/${m.questions_per_team}</div>
            <div class="timer-bar">
              <div style="width:${m.questions_per_team ? (m.team2_questions_asked/m.questions_per_team*100) : 0}%;background:#ec4899;" class="timer-fill"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
    `
}

function renderIdleCenter(currentTeamName, isTeam1Turn, m) {
    const color = isTeam1Turn ? '#6366f1' : '#ec4899'
    return `
    <div class="card p-8 flex flex-col items-center justify-center text-center flex-1" style="min-height:400px;">
      <div class="text-6xl mb-5">🎯</div>
      <div class="text-sm font-bold mb-2" style="color:#4b5563;letter-spacing:0.1em;">CURRENT TURN</div>
      <h2 class="text-3xl font-black mb-1" style="color:${color};">${escHtml(currentTeamName)}</h2>
      <p class="text-sm mb-8" style="color:#6b7280;">Team is ready. Press the button to reveal the question.</p>
      <button onclick="fetchNextQuestion()" class="btn-primary text-lg px-8 py-3" style="background:linear-gradient(135deg,${color},${isTeam1Turn ? '#4f46e5' : '#be185d'});">
        🎲 Reveal Question
      </button>
    </div>
    `
}

function renderQuestionCenter(isTeam1Turn, m) {
    const q = arenaState.currentQuestion
    if (!q) return ''
    const color = isTeam1Turn ? '#6366f1' : '#ec4899'
    const activeName = isTeam1Turn ? m.team1_name : m.team2_name
    const opts = [
        { label: 'A', text: q.option_a },
        { label: 'B', text: q.option_b },
        { label: 'C', text: q.option_c },
        { label: 'D', text: q.option_d },
    ]
    return `
    <div class="animate-[fadeIn_0.3s_ease-out]">
      <!-- Timer -->
      <div class="card p-3 mb-4">
        <div class="flex items-center justify-between mb-2 text-xs" style="color:#6b7280;">
          <span>⏱ Time Remaining</span><span id="timer-text" class="font-bold" style="color:#e2e8f0;">30s</span>
        </div>
        <div class="timer-bar">
          <div id="timer-fill" class="timer-fill" style="width:100%;background:#6366f1;"></div>
        </div>
      </div>
      <!-- Question Card -->
      <div class="card p-6 mb-4" id="question-card">
        <div class="text-xs font-bold mb-4" style="color:${color};letter-spacing:0.08em;">${escHtml(activeName)}'S QUESTION</div>
        <p class="text-xl font-semibold text-white leading-relaxed mb-6">${escHtml(q.question)}</p>
        <div class="grid grid-cols-2 gap-3">
          ${opts.map(o => `
          <button class="option-btn" id="opt-${o.label}" onclick="selectAnswer('${o.label}')">
            <span class="option-label">${o.label}</span>
            <span>${escHtml(o.text)}</span>
          </button>`).join('')}
        </div>
      </div>
    </div>
    `
}

function renderAnsweredCenter(isTeam1Turn, m) {
    const res = arenaState.lastResult
    const nextName = isTeam1Turn ? m.team2_name : m.team1_name
    return `
    <div class="card p-8 flex flex-col items-center justify-center text-center flex-1 animate-[fadeIn_0.3s_ease-out]" style="min-height:400px;">
      <div class="text-7xl mb-4">${res.isCorrect ? '✅' : '❌'}</div>
      <h2 class="text-3xl font-black mb-2" style="color:${res.isCorrect ? '#4ade80' : '#f87171'};">
        ${res.isCorrect ? 'CORRECT! +1' : 'INCORRECT'}
      </h2>
      ${!res.isCorrect ? `<p class="text-sm mb-1" style="color:#6b7280;">Correct answer was: <span class="font-bold" style="color:#4ade80;">${res.correctAnswer}</span></p>` : ''}
      <p class="text-sm mt-6 mb-8" style="color:#6b7280;">
        ${res.isComplete ? 'All questions answered! Click below to see results.' : `Next up: <span class="font-bold" style="color:#e2e8f0;">${escHtml(nextName)}</span>`}
      </p>
      <button onclick="${res.isComplete ? 'showResults()' : 'nextTurn()'}" class="btn-primary text-base px-8 py-3">
        ${res.isComplete ? '🏆 See Results' : '→ Next Turn'}
      </button>
    </div>
    `
}

function renderCompletionScreen(app, m) {
    const tie = m.team1_score === m.team2_score
    const winner = tie ? null : (m.team1_score > m.team2_score ? { name: m.team1_name, school: m.team1_school, score: m.team1_score } : { name: m.team2_name, school: m.team2_school, score: m.team2_score })
    const loser = tie ? null : (m.team1_score > m.team2_score ? { name: m.team2_name, score: m.team2_score } : { name: m.team1_name, score: m.team1_score })

    app.innerHTML = `
    <div class="flex flex-col items-center justify-center text-center animate-[fadeIn_0.5s_ease-out]" style="min-height:calc(100vh - 80px);">
      <div class="text-8xl mb-6">${tie ? '🤝' : '🏆'}</div>
      <div class="text-sm font-bold mb-3" style="color:#4b5563;letter-spacing:0.12em;">MATCH COMPLETE</div>
      ${tie ? `
        <h1 class="font-black text-white mb-3" style="font-size:3rem;">It's a Draw!</h1>
        <p style="color:#6b7280;">${escHtml(m.team1_name)} ${m.team1_score} — ${m.team2_score} ${escHtml(m.team2_name)}</p>`
      : `
        <h1 class="font-black mb-1" style="font-size:3rem;color:#facc15;">${escHtml(winner.name)}</h1>
        <div class="text-lg mb-2" style="color:#6366f1;">${escHtml(winner.school)}</div>
        <div class="text-6xl font-black score-display mb-2" style="color:white;">${winner.score}</div>
        <div class="text-sm" style="color:#4b5563;">vs ${escHtml(loser.name)}: ${loser.score}</div>
      `}
      <div class="flex gap-4 mt-10">
        <button onclick="navigate('matches')" class="btn-ghost">← Back to Matches</button>
        <button onclick="window._activeMatchId=null;navigate('matches')" class="btn-primary">Done</button>
      </div>
    </div>
    `
}

async function fetchNextQuestion() {
    const m = arenaState.match
    const teamId = m.current_turn_team_id
    const result = await window.api.matches.getQuestion(arenaState.matchId, teamId)
    if (!result.success) {
        showModal('No Questions Available', result.error, 'error'); return
    }
    arenaState.currentQuestion = result.question
    arenaState.phase = 'question-active'
    renderArenaUI()
    startTimer()
}

function startTimer() {
    arenaState.timeLeft = 30
    clearInterval(arenaState.timerInterval)
    arenaState.timerInterval = setInterval(() => {
        arenaState.timeLeft--
        const fill = document.getElementById('timer-fill')
        const text = document.getElementById('timer-text')
        if (fill) {
            const pct = (arenaState.timeLeft / 30) * 100
            fill.style.width = pct + '%'
            fill.style.backgroundColor = arenaState.timeLeft > 15 ? '#6366f1' : arenaState.timeLeft > 8 ? '#eab308' : '#ef4444'
        }
        if (text) text.textContent = arenaState.timeLeft + 's'
        if (arenaState.timeLeft <= 0) {
            clearInterval(arenaState.timerInterval)
        }
    }, 1000)
}

async function selectAnswer(answer) {
    clearInterval(arenaState.timerInterval)
    const m = arenaState.match
    const q = arenaState.currentQuestion

    // Disable all buttons
    document.querySelectorAll('.option-btn').forEach(b => b.onclick = null)

    const result = await window.api.matches.submitAnswer({
        matchId: arenaState.matchId,
        teamId: m.current_turn_team_id,
        questionId: q.id,
        selectedAnswer: answer
    })

    // Show visual feedback on buttons
    const correctBtn = document.getElementById(`opt-${result.correctAnswer}`)
    const selectedBtn = document.getElementById(`opt-${answer}`)
    if (correctBtn) correctBtn.classList.add('correct')
    if (answer !== result.correctAnswer && selectedBtn) selectedBtn.classList.add('selected-wrong')
    // Dim all wrong options
    document.querySelectorAll('.option-btn').forEach(b => {
        const lbl = b.querySelector('.option-label')?.textContent
        if (lbl !== result.correctAnswer && lbl !== answer) b.classList.add('wrong')
    })

    arenaState.lastResult = result
    // Refresh match state from DB
    arenaState.match = await window.api.matches.getState(arenaState.matchId)

    await new Promise(r => setTimeout(r, 1800))
    arenaState.phase = result.isComplete ? 'complete' : 'answered'
    renderArenaUI()
}

async function nextTurn() {
    arenaState.currentQuestion = null
    arenaState.phase = 'idle'
    arenaState.match = await window.api.matches.getState(arenaState.matchId)
    renderArenaUI()
}

async function showResults() {
    arenaState.phase = 'complete'
    arenaState.match = await window.api.matches.getState(arenaState.matchId)
    renderArenaUI()
}

// ============================================================
// views/matches.js — Matchmaking Dashboard View
// ============================================================

async function renderMatchesView() {
    const app = document.getElementById('app')
    const matches = await window.api.matches.getAll()
    const teams = await window.api.teams.getAll()
    const stats = await window.api.stats.get()

    const pendingCount = matches.filter(m => m.status === 'pending').length
    const activeCount = matches.filter(m => m.status === 'active').length
    const completedCount = matches.filter(m => m.status === 'completed').length

    app.innerHTML = `
    <div class="animate-[fadeIn_0.3s_ease-out]">
      <div class="flex items-center justify-between mb-6">
        <div>
          <h1 class="text-2xl font-bold text-white">Matchmaking</h1>
          <p class="text-sm mt-0.5" style="color:#6b7280;">Generate and manage 1v1 competition brackets</p>
        </div>
      </div>

      <!-- Generate Panel -->
      <div class="card p-5 mb-6">
        <div class="flex items-center justify-between">
          <div>
            <h3 class="font-bold text-white mb-1">Generate Match Bracket</h3>
            <div class="text-sm" style="color:#6b7280;">
              ${stats.totalTeams} teams registered · ${stats.availableQuestions} questions available
            </div>
          </div>
          <div class="flex items-center gap-4">
            <div class="flex items-center gap-2">
              <label class="text-sm font-medium" style="color:#9ca3af;">Questions per team:</label>
              <input id="qpt-input" type="number" min="1" max="20" value="3" class="input-field text-center" style="width:70px;">
            </div>
            <button onclick="generateMatches()" class="btn-primary">⚡ Generate Matches</button>
          </div>
        </div>
        ${stats.totalTeams < 2 ? `
        <div class="mt-3 p-3 rounded-lg text-sm" style="background:rgba(234,179,8,0.1);color:#facc15;border:1px solid rgba(234,179,8,0.2);">
          ⚠ Register at least 2 teams before generating matches.
        </div>` : ''}
      </div>

      ${matches.length === 0 ? `
      <div class="card py-16 text-center">
        <div class="text-5xl mb-4">🤝</div>
        <div class="text-lg font-semibold text-white mb-2">No matches yet</div>
        <p class="text-sm" style="color:#6b7280;">Click "Generate Matches" to create the bracket</p>
      </div>` : `
      <!-- Match stats -->
      <div class="grid grid-cols-3 gap-4 mb-5">
        <div class="stat-card text-center">
          <div class="text-xl font-bold" style="color:#facc15;">${pendingCount}</div>
          <div class="text-xs mt-1" style="color:#6b7280;">Pending</div>
        </div>
        <div class="stat-card text-center">
          <div class="text-xl font-bold" style="color:#4ade80;">${activeCount}</div>
          <div class="text-xs mt-1" style="color:#6b7280;">In Progress</div>
        </div>
        <div class="stat-card text-center">
          <div class="text-xl font-bold" style="color:#6b7280;">${completedCount}</div>
          <div class="text-xs mt-1" style="color:#6b7280;">Completed</div>
        </div>
      </div>

      <!-- Match cards -->
      <div class="grid grid-cols-2 gap-4">
        ${matches.map((m, i) => `
        <div class="card p-5 hover:border-indigo-500/30 transition-colors" style="border-color:rgba(255,255,255,0.06);">
          <div class="flex items-center justify-between mb-4">
            <div class="text-xs font-semibold" style="color:#4b5563;">MATCH ${i + 1}</div>
            <span class="badge-${m.status}">${m.status.toUpperCase()}</span>
          </div>
          <div class="flex items-center gap-3 mb-4">
            <!-- Team 1 -->
            <div class="flex-1 text-center">
              <div style="width:44px;height:44px;background:linear-gradient(135deg,#6366f1,#4f46e5);border-radius:12px;" class="flex items-center justify-center text-white font-black text-xl mx-auto mb-2">
                ${escHtml(m.team1_name.charAt(0))}
              </div>
              <div class="font-bold text-white text-sm">${escHtml(m.team1_name)}</div>
              <div class="text-xs mt-0.5" style="color:#6b7280;">${escHtml(m.team1_school)}</div>
              ${m.status !== 'pending' ? `<div class="text-2xl font-black score-display mt-2" style="color:#6366f1;">${m.team1_score}</div>` : ''}
            </div>
            <!-- VS -->
            <div class="text-center px-2">
              <div class="font-black text-lg" style="color:#4b5563;">VS</div>
            </div>
            <!-- Team 2 -->
            <div class="flex-1 text-center">
              <div style="width:44px;height:44px;background:linear-gradient(135deg,#ec4899,#be185d);border-radius:12px;" class="flex items-center justify-center text-white font-black text-xl mx-auto mb-2">
                ${escHtml(m.team2_name.charAt(0))}
              </div>
              <div class="font-bold text-white text-sm">${escHtml(m.team2_name)}</div>
              <div class="text-xs mt-0.5" style="color:#6b7280;">${escHtml(m.team2_school)}</div>
              ${m.status !== 'pending' ? `<div class="text-2xl font-black score-display mt-2" style="color:#ec4899;">${m.team2_score}</div>` : ''}
            </div>
          </div>
          <div class="text-xs mb-3 text-center" style="color:#4b5563;">${m.questions_per_team} questions per team</div>
          ${m.status === 'completed' ? `
          <div class="text-center py-2 rounded-lg text-sm font-bold" style="background:rgba(107,114,128,0.1);color:#9ca3af;">
            🏁 Match Complete — ${m.team1_score > m.team2_score ? escHtml(m.team1_name) : m.team2_score > m.team1_score ? escHtml(m.team2_name) : 'Draw'} wins
          </div>` : m.status === 'active' ? `
          <button onclick="goToArena(${m.id})" class="btn-primary w-full text-sm">▶ Resume in Arena</button>` : `
          <button onclick="startMatch(${m.id})" class="btn-primary w-full text-sm">🚀 Start Match</button>`}
        </div>`).join('')}
      </div>`}
    </div>
    `
}

async function generateMatches() {
    const qpt = parseInt(document.getElementById('qpt-input').value) || 3
    if (qpt < 1) { showModal('Invalid Input', 'Questions per team must be at least 1.', 'warning'); return }
    const result = await window.api.matches.generate(qpt)
    if (!result.success) {
        showModal('Cannot Generate Matches', result.error, 'error')
    } else {
        renderMatchesView()
    }
}

async function startMatch(matchId) {
    await window.api.matches.start(matchId)
    goToArena(matchId)
}

function goToArena(matchId) {
    window._activeMatchId = matchId
    navigate('arena')
}

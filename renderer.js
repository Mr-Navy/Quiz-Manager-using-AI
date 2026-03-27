// ============================================================
// renderer.js — SPA Router & Global Utilities
// ============================================================

// Current active view
let currentView = 'questions'

// Navigate between views
function navigate(view) {
    currentView = view
    // Update nav active state
    document.querySelectorAll('.nav-item').forEach(el => {
        el.classList.toggle('active', el.dataset.view === view)
    })
    renderView(view)
}

async function renderView(view) {
    const app = document.getElementById('app')
    app.style.opacity = '0'
    app.style.transform = 'translateY(8px)'
    await new Promise(r => setTimeout(r, 50))
    app.style.transition = 'opacity 0.25s ease, transform 0.25s ease'
    app.style.opacity = '1'
    app.style.transform = 'translateY(0)'

    switch (view) {
        case 'questions': await renderQuestionsView(); break
        case 'teams':     await renderTeamsView();     break
        case 'matches':   await renderMatchesView();   break
        case 'arena':     await renderArenaView();     break
    }
}

// ── Global Modal Utilities ──────────────────────────────────

function showModal(title, message, type = 'info') {
    const icons = { info: 'ℹ️', warning: '⚠️', error: '🚫', success: '✅' }
    const colors = { info: '#6366f1', warning: '#eab308', error: '#ef4444', success: '#22c55e' }
    document.getElementById('modal-root').innerHTML = `
    <div class="modal-overlay" onclick="closeModalRoot()">
      <div class="modal-box" onclick="event.stopPropagation()">
        <div class="flex items-start gap-4 mb-5">
          <span class="text-3xl">${icons[type]}</span>
          <div>
            <h3 class="font-bold text-white text-lg">${escHtml(title)}</h3>
            <p class="text-sm mt-1" style="color:#9ca3af;">${escHtml(message)}</p>
          </div>
        </div>
        <button onclick="closeModalRoot()" class="btn-primary w-full">OK</button>
      </div>
    </div>`
}

function showConfirm(title, message, onConfirm) {
    document.getElementById('modal-root').innerHTML = `
    <div class="modal-overlay">
      <div class="modal-box">
        <div class="flex items-start gap-4 mb-5">
          <span class="text-3xl">⚠️</span>
          <div>
            <h3 class="font-bold text-white text-lg">${escHtml(title)}</h3>
            <p class="text-sm mt-1" style="color:#9ca3af;">${escHtml(message)}</p>
          </div>
        </div>
        <div class="flex gap-3">
          <button onclick="closeModalRoot()" class="btn-ghost flex-1">Cancel</button>
          <button id="confirm-btn" class="btn-danger flex-1">Confirm</button>
        </div>
      </div>
    </div>`
    document.getElementById('confirm-btn').onclick = async () => {
        closeModalRoot()
        await onConfirm()
    }
}

function closeModalRoot() {
    document.getElementById('modal-root').innerHTML = ''
}

// ── HTML Escape ─────────────────────────────────────────────
function escHtml(str) {
    if (!str) return ''
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;')
}

// ── Sidebar Stats ────────────────────────────────────────────
async function updateSidebarStats() {
    try {
        const s = await window.api.stats.get()
        document.getElementById('sidebar-stats').innerHTML = `
            <div>📚 ${s.availableQuestions} / ${s.totalQuestions} questions</div>
            <div>👥 ${s.totalTeams} teams registered</div>
            <div>🏆 ${s.completedMatches} / ${s.totalMatches} matches done</div>
        `
    } catch (e) { /* ignore */ }
}

// ── Init ─────────────────────────────────────────────────────
window._activeMatchId = null

document.addEventListener('DOMContentLoaded', () => {
    navigate('questions')
    updateSidebarStats()
    // Refresh sidebar stats every 30s
    setInterval(updateSidebarStats, 30000)
})

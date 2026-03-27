// ============================================================
// views/teams.js — Team Registration View
// ============================================================

async function renderTeamsView() {
    const app = document.getElementById('app')
    const teams = await window.api.teams.getAll()

    app.innerHTML = `
    <div class="animate-[fadeIn_0.3s_ease-out]">
      <div class="flex items-center justify-between mb-6">
        <div>
          <h1 class="text-2xl font-bold text-white">Teams</h1>
          <p class="text-sm mt-0.5" style="color:#6b7280;">Register participating school teams</p>
        </div>
        <div class="flex items-center gap-3">
          <span class="text-sm font-semibold" style="color:${teams.length >= 10 ? '#4ade80' : '#6b7280'};">
            ${teams.length} / 10 registered
          </span>
          <button onclick="openTeamForm()" class="btn-primary text-sm" ${teams.length >= 10 ? 'disabled style="opacity:0.5;cursor:not-allowed;"' : ''}>+ Register Team</button>
        </div>
      </div>

      ${teams.length === 0 ? `
      <div class="card py-16 text-center">
        <div class="text-5xl mb-4">🏫</div>
        <div class="text-lg font-semibold text-white mb-2">No teams registered</div>
        <p class="text-sm mb-4" style="color:#6b7280;">Register at least 2 teams to generate matches</p>
        <button onclick="openTeamForm()" class="btn-primary text-sm">+ Register First Team</button>
      </div>` : `
      <div class="grid grid-cols-3 gap-4 mb-6">
        ${teams.map(t => `
        <div class="card p-4 hover:border-indigo-500/30 transition-colors relative group" style="border-color:rgba(255,255,255,0.06);">
          <button onclick="deleteTeam(${t.id})" class="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity btn-danger text-xs py-1 px-2">✕</button>
          <div class="flex items-start gap-3 mb-3">
            <div style="width:40px;height:40px;background:linear-gradient(135deg,#6366f1,#4f46e5);border-radius:10px;" class="flex items-center justify-center text-white font-black text-lg flex-shrink-0">
              ${escHtml(t.team_name.charAt(0).toUpperCase())}
            </div>
            <div>
              <div class="font-bold text-white text-sm leading-tight">${escHtml(t.team_name)}</div>
              <div class="text-xs mt-0.5" style="color:#6366f1;">${escHtml(t.school_name)}</div>
            </div>
          </div>
          <div class="flex flex-wrap gap-1.5">
            ${t.members.map(m => `<span class="text-xs px-2 py-0.5 rounded-full" style="background:rgba(255,255,255,0.06);color:#94a3b8;">${escHtml(m)}</span>`).join('')}
          </div>
        </div>`).join('')}
      </div>`}

      <!-- Register Team Form -->
      <div id="team-form-section" style="display:none;" class="card p-6 animate-[slideIn_0.3s_ease-out]">
        <h2 class="text-lg font-bold text-white mb-5">Register New Team</h2>
        <div class="grid grid-cols-2 gap-4 mb-4">
          <div>
            <label class="block text-xs font-semibold mb-1.5" style="color:#9ca3af;">SCHOOL NAME</label>
            <input id="t-school" class="input-field" placeholder="e.g. Royal College">
          </div>
          <div>
            <label class="block text-xs font-semibold mb-1.5" style="color:#9ca3af;">TEAM NAME</label>
            <input id="t-team" class="input-field" placeholder="e.g. Team Alpha">
          </div>
        </div>
        <div class="mb-4">
          <div class="flex items-center justify-between mb-2">
            <label class="text-xs font-semibold" style="color:#9ca3af;">TEAM MEMBERS (min. 2)</label>
            <button onclick="addMemberField()" class="text-xs" style="color:#6366f1;" type="button">+ Add Member</button>
          </div>
          <div id="members-container" class="space-y-2">
            <input class="input-field member-input" placeholder="Member 1 name">
            <input class="input-field member-input" placeholder="Member 2 name">
          </div>
        </div>
        <div class="flex gap-3">
          <button onclick="closeTeamForm()" class="btn-ghost">Cancel</button>
          <button onclick="saveTeam()" class="btn-primary">Register Team</button>
        </div>
      </div>
    </div>
    `
}

function openTeamForm() {
    document.getElementById('team-form-section').style.display = 'block'
    document.getElementById('t-school').value = ''
    document.getElementById('t-team').value = ''
    const container = document.getElementById('members-container')
    container.innerHTML = `
        <input class="input-field member-input" placeholder="Member 1 name">
        <input class="input-field member-input" placeholder="Member 2 name">
    `
    document.getElementById('t-school').focus()
}

function closeTeamForm() {
    document.getElementById('team-form-section').style.display = 'none'
}

function addMemberField() {
    const container = document.getElementById('members-container')
    const count = container.querySelectorAll('.member-input').length + 1
    const inp = document.createElement('input')
    inp.className = 'input-field member-input'
    inp.placeholder = `Member ${count} name`
    container.appendChild(inp)
    inp.focus()
}

async function saveTeam() {
    const school = document.getElementById('t-school').value.trim()
    const team = document.getElementById('t-team').value.trim()
    const members = Array.from(document.querySelectorAll('.member-input'))
        .map(i => i.value.trim()).filter(Boolean)

    if (!school || !team) { showModal('Missing Info', 'Please enter the school name and team name.', 'warning'); return }
    if (members.length < 2) { showModal('Not Enough Members', 'Each team must have at least 2 members.', 'warning'); return }

    try {
        const result = await window.api.teams.add({ school_name: school, team_name: team, members })
        if (result && result.success === false) {
            showModal('Registration Failed', result.error || 'Unknown error occurred.', 'error')
            return
        }
        await renderTeamsView()
        updateSidebarStats()
    } catch (e) {
        showModal('Registration Failed', e.message || 'An unexpected error occurred.', 'error')
    }
}


async function deleteTeam(id) {
    showConfirm('Remove Team', 'Remove this team? Any generated matches involving them will be cleared.', async () => {
        await window.api.teams.delete(id)
        renderTeamsView()
        updateSidebarStats()
    })
}

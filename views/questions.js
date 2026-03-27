// ============================================================
// views/questions.js — Question Bank Admin View
// ============================================================

async function renderQuestionsView() {
    const app = document.getElementById('app')
    const questions = await window.api.questions.getAll()
    const stats = await window.api.stats.get()

    const total = stats.totalQuestions
    const available = stats.availableQuestions
    const used = stats.usedQuestions
    const pct = total ? Math.round((available / total) * 100) : 0

    app.innerHTML = `
    <div class="animate-[fadeIn_0.3s_ease-out]">
      <!-- Header -->
      <div class="flex items-center justify-between mb-6">
        <div>
          <h1 class="text-2xl font-bold text-white">Question Bank</h1>
          <p class="text-sm mt-0.5" style="color:#6b7280;">Manage your MCQ question pool for the competition</p>
        </div>
        <div class="flex gap-2">
          <button onclick="resetUsedQuestions()" class="btn-ghost text-sm">↺ Reset Used Flags</button>
          <button onclick="openQuestionForm()" class="btn-primary text-sm">+ Add Question</button>
        </div>
      </div>

      <!-- Stats Row -->
      <div class="grid grid-cols-3 gap-4 mb-6">
        <div class="stat-card">
          <div class="text-2xl font-bold text-white">${total}</div>
          <div class="text-xs mt-1" style="color:#6b7280;">Total Questions</div>
        </div>
        <div class="stat-card">
          <div class="text-2xl font-bold" style="color:#4ade80;">${available}</div>
          <div class="text-xs mt-1" style="color:#6b7280;">Available</div>
        </div>
        <div class="stat-card">
          <div class="text-2xl font-bold" style="color:#f87171;">${used}</div>
          <div class="text-xs mt-1" style="color:#6b7280;">Used</div>
        </div>
      </div>

      ${total > 0 ? `
      <div class="mb-6">
        <div class="flex justify-between text-xs mb-1.5" style="color:#6b7280;">
          <span>Bank capacity</span><span>${pct}% available</span>
        </div>
        <div class="timer-bar">
          <div class="timer-fill" style="width:${pct}%;background:${pct > 50 ? '#22c55e' : pct > 20 ? '#eab308' : '#ef4444'};"></div>
        </div>
      </div>` : ''}

      <!-- Table -->
      <div class="card overflow-hidden">
        ${questions.length === 0 ? `
        <div class="py-16 text-center">
          <div class="text-5xl mb-4">📝</div>
          <div class="text-lg font-semibold text-white mb-2">No questions yet</div>
          <p class="text-sm mb-4" style="color:#6b7280;">Add your first MCQ to get started</p>
          <button onclick="openQuestionForm()" class="btn-primary text-sm">+ Add Question</button>
        </div>` : `
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Question</th>
              <th>Options</th>
              <th>Answer</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${questions.map((q, i) => `
            <tr>
              <td class="text-xs" style="color:#4b5563;">${q.id}</td>
              <td class="max-w-xs">
                <div class="font-medium text-sm leading-snug line-clamp-2">${escHtml(q.question)}</div>
              </td>
              <td>
                <div class="text-xs space-y-0.5" style="color:#6b7280;">
                  <div><span class="text-indigo-400 font-semibold">A.</span> ${escHtml(q.option_a)}</div>
                  <div><span class="text-indigo-400 font-semibold">B.</span> ${escHtml(q.option_b)}</div>
                  <div><span class="text-indigo-400 font-semibold">C.</span> ${escHtml(q.option_c)}</div>
                  <div><span class="text-indigo-400 font-semibold">D.</span> ${escHtml(q.option_d)}</div>
                </div>
              </td>
              <td><span class="font-bold text-indigo-400 text-sm">${q.correct_answer}</span></td>
              <td><span class="${q.is_used ? 'badge-used' : 'badge-available'}">${q.is_used ? 'Used' : 'Available'}</span></td>
              <td>
                <div class="flex gap-2">
                  <button onclick="openQuestionForm(${q.id})" class="btn-ghost text-xs py-1 px-3">Edit</button>
                  <button onclick="deleteQuestion(${q.id})" class="btn-danger text-xs py-1 px-3">Del</button>
                </div>
              </td>
            </tr>`).join('')}
          </tbody>
        </table>`}
      </div>
    </div>

    <!-- Question Form Modal -->
    <div id="question-form-modal" style="display:none;" class="modal-overlay" onclick="if(event.target===this)closeQuestionForm()">
      <div class="modal-box w-full" style="max-width:560px;">
        <h2 id="form-title" class="text-xl font-bold text-white mb-5"></h2>
        <input type="hidden" id="q-id">
        <div class="space-y-3">
          <div>
            <label class="block text-xs font-semibold mb-1.5" style="color:#9ca3af;">QUESTION TEXT</label>
            <textarea id="q-question" class="input-field" rows="3" placeholder="Enter your question here..."></textarea>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-semibold mb-1.5" style="color:#9ca3af;">OPTION A</label>
              <input id="q-a" class="input-field" placeholder="Option A">
            </div>
            <div>
              <label class="block text-xs font-semibold mb-1.5" style="color:#9ca3af;">OPTION B</label>
              <input id="q-b" class="input-field" placeholder="Option B">
            </div>
            <div>
              <label class="block text-xs font-semibold mb-1.5" style="color:#9ca3af;">OPTION C</label>
              <input id="q-c" class="input-field" placeholder="Option C">
            </div>
            <div>
              <label class="block text-xs font-semibold mb-1.5" style="color:#9ca3af;">OPTION D</label>
              <input id="q-d" class="input-field" placeholder="Option D">
            </div>
          </div>
          <div>
            <label class="block text-xs font-semibold mb-1.5" style="color:#9ca3af;">CORRECT ANSWER</label>
            <select id="q-correct" class="input-field">
              <option value="">Select correct answer...</option>
              <option value="A">A</option>
              <option value="B">B</option>
              <option value="C">C</option>
              <option value="D">D</option>
            </select>
          </div>
        </div>
        <div class="flex gap-3 mt-6">
          <button onclick="closeQuestionForm()" class="btn-ghost flex-1">Cancel</button>
          <button onclick="saveQuestion()" class="btn-primary flex-1">Save Question</button>
        </div>
      </div>
    </div>
    `
}

function openQuestionForm(id = null) {
    const modal = document.getElementById('question-form-modal')
    const title = document.getElementById('form-title')
    if (id) {
        title.textContent = 'Edit Question'
        document.getElementById('q-id').value = id
        // Load question data from table rows (re-fetch from API for accuracy)
        window.api.questions.getAll().then(qs => {
            const q = qs.find(x => x.id === id)
            if (!q) return
            document.getElementById('q-question').value = q.question
            document.getElementById('q-a').value = q.option_a
            document.getElementById('q-b').value = q.option_b
            document.getElementById('q-c').value = q.option_c
            document.getElementById('q-d').value = q.option_d
            document.getElementById('q-correct').value = q.correct_answer
        })
    } else {
        title.textContent = 'Add New Question'
        document.getElementById('q-id').value = ''
        ;['q-question','q-a','q-b','q-c','q-d'].forEach(id => document.getElementById(id).value = '')
        document.getElementById('q-correct').value = ''
    }
    modal.style.display = 'flex'
}

function closeQuestionForm() {
    document.getElementById('question-form-modal').style.display = 'none'
}

async function saveQuestion() {
    const id = document.getElementById('q-id').value
    const q = {
        question: document.getElementById('q-question').value.trim(),
        option_a: document.getElementById('q-a').value.trim(),
        option_b: document.getElementById('q-b').value.trim(),
        option_c: document.getElementById('q-c').value.trim(),
        option_d: document.getElementById('q-d').value.trim(),
        correct_answer: document.getElementById('q-correct').value,
    }
    if (!q.question || !q.option_a || !q.option_b || !q.option_c || !q.option_d || !q.correct_answer) {
        showModal('Incomplete Form', 'Please fill in all fields before saving.', 'warning'); return
    }
    if (id) {
        await window.api.questions.update({ id: parseInt(id), ...q })
    } else {
        await window.api.questions.add(q)
    }
    closeQuestionForm()
    renderQuestionsView()
    updateSidebarStats()
}

async function deleteQuestion(id) {
    showConfirm('Delete Question', 'Are you sure you want to delete this question? This cannot be undone.', async () => {
        await window.api.questions.delete(id)
        renderQuestionsView()
        updateSidebarStats()
    })
}

async function resetUsedQuestions() {
    showConfirm('Reset All Used Flags', 'This will mark all questions as Available again. Do this after a full event reset.', async () => {
        await window.api.questions.resetUsed()
        renderQuestionsView()
        updateSidebarStats()
    })
}

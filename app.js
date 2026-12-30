(() => {
  'use strict';
  const B = window.BriefReady, $ = id => document.getElementById(id), KEY = 'briefready-v1';
  const SAMPLES = {
    sample1: 'Build a modern website quickly',
    sample2: `Hi! We run a small bakery and need a 5-page website for local customers. Pages: Home, About, Menu, Gallery and Contact.\n\nWe need a contact form and online cake booking. Maybe a blog later. No login or payments.\n\nWe will provide the text and photos. The budget is around ₹40,000. It must be live by 15 March 2027, and it should be mobile-friendly with a clean look.`
  };
  let state = { text: '', answers: {}, edits: {} }, result = null, timer;

  // All user text goes through textContent or value, never HTML.
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode: work without saving */ } };
  const say = msg => { $('status').textContent = msg; clearTimeout(timer); timer = setTimeout(() => { $('status').textContent = ''; }, 3000); };
  const fit = t => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 4 + 'px'; };

  function showOriginal() {
    const box = $('original'); box.replaceChildren();
    const marks = result.items.filter(x => x.start >= 0), cuts = [...new Set([0, state.text.length, ...marks.flatMap(x => [x.start, x.end])])].sort((a, b) => a - b);
    for (let i = 0; i < cuts.length - 1; i++) {
      const part = state.text.slice(cuts[i], cuts[i + 1]), hit = marks.filter(x => x.start <= cuts[i] && x.end >= cuts[i + 1]);
      if (!hit.length) { box.append(part); continue; }
      const m = el('mark', hit.some(x => x.status === 'unclear') ? 'unclear' : 'confirmed', part);
      m.dataset.ids = JSON.stringify(hit.map(x => x.id)); box.append(m);
    }
  }
  function jump(id) {
    const all = [...$('original').querySelectorAll('mark')]; let first;
    all.forEach(m => { const on = JSON.parse(m.dataset.ids).includes(id); m.classList.toggle('on', on); if (on && !first) first = m; });
    if (first) { first.scrollIntoView({ block: 'center' }); $('original').focus({ preventScroll: true }); }
  }
  function showPoints() {
    const box = $('points'); box.replaceChildren();
    const status = x => state.answers[x.id] ? 'confirmed' : x.status, n = s => result.items.filter(x => status(x) === s).length;
    $('summary').textContent = `${n('confirmed')} confirmed, ${n('unclear')} unclear, ${n('missing')} missing`;
    const title = x => x.field === 'wording' ? 'Vague wording' : B.FIELDS.find(f => f.id === x.field).title;
    for (const s of ['confirmed', 'unclear', 'missing']) {
      const list = result.items.filter(x => status(x) === s); if (!list.length) continue;
      box.append(el('h3', '', s[0].toUpperCase() + s.slice(1)));
      const ul = el('ul');
      for (const x of list) {
        const li = el('li'), top = el('div', 'top');
        top.append(el('strong', '', x.status === 'missing' ? x.label : `${title(x)}: ${x.label}${x.excluded ? ' (not included)' : ''}`), el('span', 'tag ' + s, s[0].toUpperCase() + s.slice(1)));
        li.append(top);
        if (x.quote) { const q = el('button', 'quote', `“${x.quote}”`); q.type = 'button'; q.title = 'Show in the original request'; q.onclick = () => jump(x.id); li.append(q); }
        if (state.answers[x.id]) {
          li.append(el('p', '', `Client answer: ${state.answers[x.id]}`));
          const undo = el('button', 'link', 'Remove answer'); undo.type = 'button'; undo.onclick = () => { delete state.answers[x.id]; render(); }; li.append(undo);
        } else {
          if (x.note) li.append(el('p', '', x.note));
          if (x.status !== 'confirmed') {
            const f = el('form', 'answer'), i = el('input'), b = el('button', '', 'Confirm'), err = el('p', 'err');
            i.placeholder = 'Client’s answer'; i.setAttribute('aria-label', `Client’s answer for ${x.label}`); err.setAttribute('role', 'alert');
            f.append(i, b); f.onsubmit = e => { e.preventDefault(); const p = B.answerProblem(i.value, x.field); if (p) { err.textContent = p; return; } state.answers[x.id] = i.value.trim(); render(); say('Answer added to the brief'); $('review').focus({ preventScroll: true }); };
            li.append(f, err);
          }
        }
        ul.append(li);
      }
      box.append(ul);
    }
  }
  function editable(t, key, value) {
    t.value = state.edits[key] ?? value; t.oninput = () => { state.edits[key] = t.value; fit(t); save(); }; fit(t);
  }
  function render() {
    const on = !!state.text.trim();
    $('results').hidden = $('originalWrap').hidden = !on; $('empty').hidden = on;
    save(); if (!on) return;
    result = B.analyze(state.text); showOriginal(); showPoints();
    const q = B.buildQuestions(result, state.answers);
    editable($('questions'), 'questions', q.list.map((x, i) => `${i + 1}. ${x}`).join('\n') || 'No open questions.');
    $('more').textContent = q.more ? `Most important first. ${q.more} lower-priority ${q.more === 1 ? 'question is' : 'questions are'} held back to keep this short.` : 'Most important first.';
    $('brief').replaceChildren();
    for (const s of B.buildBrief(result, state.answers)) {
      const l = el('label', '', s.title), t = el('textarea'); l.htmlFor = t.id = 'b-' + s.id; t.dataset.title = s.title; t.rows = 1;
      $('brief').append(l, t); editable(t, 'b-' + s.id, s.text);
    }
    editable($('checklist'), 'checklist', B.buildChecklist(result, state.answers));
  }
  const briefText = () => '# Draft project brief\n\n' + [...$('brief').querySelectorAll('textarea')].map(t => `## ${t.dataset.title}\n${t.value}`).join('\n\n') + `\n\n## Original request\n${state.text.split('\n').map(l => '> ' + l).join('\n')}\n`;
  async function copy(kind) {
    const text = kind === 'brief' ? briefText() : $(kind).value;
    try { await navigator.clipboard.writeText(text); }
    catch {
      const t = el('textarea'); t.value = text; document.body.append(t); t.select(); const ok = document.execCommand('copy'); t.remove();
      if (!ok) return say('Copying was blocked. Select the text and copy it.');
    }
    say('Copied');
  }
  function review(text) {
    if (!text.trim()) { say('Paste a project request first'); $('request').focus(); return; }
    if (text !== state.text) {
      if (Object.keys(state.edits).length + Object.keys(state.answers).length && !confirm('Review the new text? Your edits and client answers will be replaced.')) return;
      state = { text, answers: {}, edits: {} };
    }
    render(); if (matchMedia('(max-width:820px)').matches) $('review').scrollIntoView(); $('review').focus({ preventScroll: true });
  }
  $('form').onsubmit = e => { e.preventDefault(); review($('request').value); };
  for (const id in SAMPLES) $(id).onclick = () => { $('request').value = SAMPLES[id]; review(SAMPLES[id]); };
  $('clear').onclick = () => { if (state.text && !confirm('Clear the request, edits and answers from this browser?')) return; state = { text: '', answers: {}, edits: {} }; $('request').value = ''; render(); try { localStorage.removeItem(KEY); } catch {} };
  document.querySelectorAll('[data-copy]').forEach(b => { b.onclick = () => copy(b.dataset.copy); });
  $('download').onclick = () => { const a = el('a'); a.href = URL.createObjectURL(new Blob([briefText()], { type: 'text/markdown' })); a.download = 'project-brief.md'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && typeof s.text === 'string') state = { text: s.text, answers: s.answers || {}, edits: s.edits || {} }; } catch {}
  $('request').value = state.text; render();
})();

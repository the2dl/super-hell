// A tag is claimed only when its first score is accepted. The private code stays
// in this browser and is sent only in the body of a same-origin submission.
const Scores = (() => {
  const $ = id => document.getElementById(id);
  const api = '/api/scores', storage = 'superhell.players';
  // Reuse a claim code if a connection drops after D1 committed the first post.
  const pending = new Map();
  let players = { codes: {}, last: '' }, run, generation = 0;
  try {
    const saved = JSON.parse(localStorage.getItem(storage));
    if (saved?.codes && saved.last) players = saved;
  } catch {}
  function save() {
    try { localStorage.setItem(storage, JSON.stringify(players)); }
    catch { $('scoreStatus').textContent += ' Storage unavailable. Save your code now.'; }
  }
  function identity(tag) {
    $('identity').hidden = !players.codes[tag];
    $('identity').open = false;
    $('identityLabel').textContent = tag + ' · Show recovery code';
    $('backupCode').value = '';
    $('copyCode').textContent = 'Copy code';
  }
  function updateTag() {
    const field = $('tag');
    field.value = field.value.replace(/[^a-z]/gi, '').toUpperCase();
    $('scoreStatus').textContent = $('secret').value = '';
    $('recover').hidden = true;
    identity(field.value);
  }
  $('tag').oninput = updateTag;
  $('identity').ontoggle = () => {
    $('backupCode').value = $('identity').open ? players.codes[$('tag').value] : '';
  };
  $('copyCode').onclick = async () => {
    try {
      await navigator.clipboard.writeText($('backupCode').value);
      $('copyCode').textContent = 'Copied';
    } catch { $('backupCode').select(); }
  };
  $('forget').onclick = () => {
    if (!confirm('Saved your recovery code? Without it you cannot use this ID again.')) return;
    delete players.codes[$('tag').value];
    players.last = Object.keys(players.codes).at(-1) || '';
    save();
    $('tag').value = players.last;
    updateTag();
  };
  $('scores').addEventListener('close', () => {
    $('identity').open = false;
    $('secret').value = $('backupCode').value = '';
  });

  async function refresh() {
    const current = ++generation;
    $('ranks').hidden = true;
    $('boardStatus').textContent = 'Loading scores…';
    try {
      const res = await fetch(api, { cache: 'no-store' });
      if (!res.ok) throw Error();
      const list = await res.json();
      if (current !== generation) return;
      $('rows').replaceChildren();
      list.forEach(({ tag, score, hero, level }, rank) => {
        const row = $('rows').insertRow();
        if (players.codes[tag]) row.className = 'mine';
        for (const cell of [rank + 1, tag, hero === 'neo' ? 'Neo' : 'Trinity', level, score.toLocaleString('en')]) {
          row.insertCell().textContent = cell;
        }
      });
      $('ranks').hidden = !list.length;
      $('boardStatus').textContent = list.length ? '' : 'No scores yet. Claim the first spot!';
    } catch {
      if (current === generation) $('boardStatus').textContent = 'Scores unavailable. You can still play.';
    }
  }
  $('postScore').onsubmit = async e => {
    e.preventDefault();
    if (!run?.score || $('postBtn').disabled) return;
    const tag = $('tag').value;
    const recovering = !$('recover').hidden;
    const code = recovering ? $('secret').value.trim().toLowerCase() :
      players.codes[tag] || pending.get(tag) || crypto.randomUUID().replaceAll('-', '');
    if (!/^[a-f0-9]{32}$/.test(code)) {
      $('scoreStatus').textContent = 'Enter the 32-character code or choose a different ID.';
      return;
    }
    pending.set(tag, code);
    $('postBtn').disabled = $('tag').disabled = true;
    $('scoreStatus').textContent = 'Posting…';
    try {
      const res = await fetch(api, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...run, tag, code }), redirect: 'error'
      });
      if (res.status === 409) {
        pending.delete(tag);
        $('recover').hidden = false;
        $('scoreStatus').textContent = recovering ? 'Incorrect code. Try again or change ID.' :
          'ID taken. Choose another or enter your private code.';
        return;
      }
      if (!res.ok) throw Error();
      const best = await res.json();
      pending.delete(tag);
      players.codes[tag] = code;
      players.last = tag;
      $('tag').value = tag;
      updateTag();
      $('postScore').hidden = true;
      $('scoreStatus').textContent = tag + ' · Best ' + best.score.toLocaleString('en') + '. Save your private code below.';
      save();
      refresh();
    } catch { $('scoreStatus').textContent = 'Could not post. Try again.'; }
    finally { $('postBtn').disabled = $('tag').disabled = false; }
  };
  return {
    open(result) {
      run = result;
      const online = isSecureContext && location.protocol !== 'file:';
      $('postScore').hidden = !online || !run?.score;
      $('tag').value = players.last;
      updateTag();
      if (run) $('offer').textContent = 'Post ' + run.score.toLocaleString('en') + ' points as';
      if (!online) $('boardStatus').textContent = 'Visit fyi.sh to play for global scores.';
      else refresh();
    }
  };
})();

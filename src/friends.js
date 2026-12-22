import { Peer } from 'peerjs';
import { assemble } from './bundle.js';
import { isCode, normalize, validProfile, lines, skins, goals } from './duel.js';
import { MOVES, TARGET } from './match.js';
import { Room, resumeRoom } from './room.js';
import { makeInviteURL } from './invite.js';

const byId = (id) => document.getElementById(id);
const names = [
  'Oak',
  'Pebble',
  'Willow',
  'Maple',
  'Sky',
  'Fern',
  'Moss',
  'Pixel',
  'Cedar',
  'River',
  'Birch',
  'Poppy',
  'Sprout',
  'Ember',
  'Sage',
  'Acorn',
];
const profileKey = 'showdown.profile';
const inviteCode = () =>
  normalize(
    location.hash.match(/^#team=([a-z0-9-]+)$/i)?.[1] ||
      document.querySelector('meta[name=team-code]')?.content ||
      '',
  );

export function friendsUI({ imgs, itemSource, sound, toast, talk, onChange }) {
  const dialog = byId('lobby'),
    nickname = byId('nickname'),
    team = byId('team'),
    launcher = byId('friends'),
    quick = byId('quick'),
    chat = byId('chat'),
    feedback = byId('feedback'),
    ready = byId('ready');
  const hatButtons = [],
    goalsButtons = Array.from(byId('targets').children);
  let room = null,
    skin = Math.floor(Math.random() * skins.length),
    goal = TARGET,
    active = false;
  let prevLink = '',
    prevGame = 0,
    feedbackTimer,
    confirming = false,
    previousLock = false;
  function newName() {
    const next = names.filter((n) => n !== nickname.value);
    nickname.value = next[Math.floor(Math.random() * next.length)];
  }
  function savedProfile() {
    try {
      const p = JSON.parse(localStorage.getItem(profileKey));
      if (validProfile(p)) {
        nickname.value = p.name;
        skin = p.skin;
        return;
      }
    } catch {}
    newName();
  }
  function prefs() {
    hatButtons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === skin)));
    goalsButtons.forEach((b, i) => b.setAttribute('aria-pressed', String(goals[i] === goal)));
    byId('crest').src = imgs.outfits[skin];
  }
  function chirp() {
    sound.start();
    sound.note(495, 0, 0.083, 'triangle', 0.37, 780);
  }
  function message(text = '', ok = false) {
    clearTimeout(feedbackTimer);
    feedback.hidden = !text;
    feedback.textContent = text;
    feedback.classList.toggle('ok', ok);
    if (ok && text) feedbackTimer = setTimeout(() => message(), 3300);
    if (text && dialog.open) feedback.scrollIntoView({ block: 'nearest' });
  }
  function show(id, title) {
    for (const page of ['setup', 'connecting', 'table']) byId(page).hidden = page !== id;
    byId('lobbyTitle').textContent = title;
    if (!dialog.open) {
      dialog.showModal();
      dialog.scrollTop = 0;
    }
  }
  function closeQuick(focus = false) {
    quick.hidden = true;
    chat.setAttribute('aria-expanded', 'false');
    if (focus && !chat.hidden) chat.focus({ preventScroll: true });
  }
  function toggleQuick() {
    if (!active || dialog.open || !room?.paired) return;
    if (!quick.hidden) return closeQuick(true);
    quick.hidden = false;
    chat.setAttribute('aria-expanded', 'true');
    quick.firstElementChild.focus({ preventScroll: true });
  }
  function open(invited = false) {
    closeQuick();
    message();
    if (room) return showRoom();
    // A saved invitation starts at Join. Closing or failing to join restores
    // the regular lobby, including the option to host a different room.
    const direct = invited === true && isCode(team.value);
    byId('setup').querySelector('.rules').hidden = direct;
    byId('host').hidden = direct;
    byId('joinLabel').textContent = direct ? 'Your team code' : 'Or join with a team code';
    byId('join').classList.toggle('green', direct);
    show('setup', direct ? 'Join room' : 'Play a friend');
    byId(direct ? 'join' : 'host').focus({ preventScroll: true });
  }
  function exit() {
    room?.stop(false, true);
    room = null;
    prevLink = '';
    prevGame = 0;
    previousLock = false;
    confirming = false;
    closeQuick();
    message();
    if (active) {
      active = false;
      updateLaunch();
      onChange(null);
    }
    dialog.close();
    launcher.focus({ preventScroll: true });
  }
  function cancel() {
    if (!room) {
      dialog.close();
      return;
    }
    if (confirming) {
      confirming = false;
      showRoom();
      return;
    }
    if (room.link === 'connecting' && !room.friend) {
      room.stop();
      room = null;
      prevLink = '';
      open();
      return;
    }
    if (active && room.paired) {
      dialog.close();
      return;
    }
    if (room.friend && !room.closed) {
      confirming = true;
      showRoom();
      byId('stay').focus();
      return;
    }
    exit();
  }
  function begin(code, save) {
    message();
    if (room && !room.closed) return;
    const me = save?.me || { name: nickname.value.trim(), skin };
    if (!validProfile(me)) {
      message('Use 1–8 letters, numbers, dashes or underscores.');
      nickname.focus();
      return;
    }
    if (code && !isCode(code)) {
      message('Enter all 6 characters. No I, O, 0 or 1.');
      team.focus();
      return;
    }
    if (!save) {
      try {
        localStorage.setItem(profileKey, JSON.stringify(me));
      } catch {}
      chirp();
    }
    prevLink = '';
    prevGame = 0;
    confirming = false;
    previousLock = false;
    room = new Room({ me, code, goal, save, Peer }, changed, (text) => {
      talk(text, 2450);
      sound.cue('hmm');
      byId('status').textContent = room.friend.name + ' says ' + text;
    });
    show('connecting', save ? 'Rejoining' : code ? 'Join room' : 'Create room');
    byId('connectingTitle').textContent = save
      ? 'Reconnecting…'
      : code
        ? 'Looking for room…'
        : 'Creating a team code…';
    byId('cancel').focus({ preventScroll: true });
    room.start();
  }
  function updateLaunch() {
    launcher.querySelector('span').textContent = active ? 'Room ' + room.code : 'Play a friend';
    launcher.classList.toggle('connected', active);
    byId('chat').hidden = !active;
    byId('restart').hidden = active;
  }
  function changed() {
    if (!room) return;
    const r = room,
      state = r.duel.state,
      other = 1 - r.seat;
    if (r.link === 'error') {
      room = null;
      prevLink = '';
      open();
      message(r.error);
      if (r.seat) team.focus({ preventScroll: true });
      return;
    }
    const connected = r.paired && prevLink !== 'paired';
    const lostPair = !r.paired && prevLink === 'paired';
    const starting = r.duel.started && r.paired && (!active || prevGame !== state.game);
    const wasRetry = prevLink === 'retry' || prevLink === 'paused' || r.restoring;
    prevLink = r.link;
    if (connected || lostPair || starting) {
      message();
      confirming = false;
    }
    if (starting) {
      prevGame = state.game;
      active = true;
      updateLaunch();
      dialog.close();
      closeQuick();
      onChange(r, true);
      sound.cue('reset');
      byId('moves').firstElementChild.focus({ preventScroll: true });
    } else if (active) {
      if (connected && wasRetry) {
        dialog.close();
        toast('Reconnected', 1600);
        sound.cue('unmute');
      }
      if (!r.paired) {
        closeQuick();
        showRoom();
      } else if (dialog.open) showRoom();
      onChange(r, false);
    } else {
      showRoom();
      if (connected) {
        sound.cue('unmute');
        ready.focus({ preventScroll: true });
      } else if (r.link === 'waiting') byId('copy').focus({ preventScroll: true });
    }
    if (active && r.paired && state.locks[other] && !state.locks[r.seat] && !previousLock)
      talk('Locked in!', 1650);
    previousLock = !!state.locks[other];
  }
  function seat(id, p, caption, checked) {
    const wrap = byId(id),
      img = wrap.querySelector('img');
    wrap.classList.toggle('checked', !!checked);
    img.hidden = !p;
    if (p) img.src = imgs.outfits[p.skin];
    const placeholder = wrap.querySelector('i');
    if (placeholder) placeholder.hidden = !!p;
    wrap.querySelector('b').textContent = p ? p.name : 'Friend';
    wrap.querySelector('span').textContent = caption;
  }
  function history() {
    const rounds = byId('rounds');
    const latest = room.duel.history(room.clock);
    byId('history').hidden = !active || !latest.length;
    if (!active || !latest.length) return;
    rounds.replaceChildren();
    const me = room.seat;
    for (const entry of latest) {
      const card = document.createElement('span');
      const result = me ? -entry.result : entry.result;
      card.dataset.result = result;
      const order = [entry.moves[me], entry.moves[1 - me]];
      for (const index of order) {
        const img = new Image();
        img.src = itemSource[index];
        img.alt = '';
        card.appendChild(img);
      }
      const label = document.createElement('b');
      label.textContent = result === 0 ? 'Draw' : result === 1 ? 'Win' : 'Loss';
      card.appendChild(label);
      const title =
        'Round ' +
        entry.turn +
        '. You chose ' +
        MOVES[order[0]] +
        '. ' +
        room.friend.name +
        ' chose ' +
        MOVES[order[1]] +
        '. ' +
        label.textContent;
      card.title = title;
      card.setAttribute('aria-label', title);
      rounds.appendChild(card);
    }
  }
  function showRoom() {
    const r = room,
      s = r.duel.state,
      me = r.seat,
      other = 1 - me;
    const waiting = r.link === 'waiting',
      retrying = r.link === 'retry' || r.link === 'paused';
    const started = r.duel.started,
      end = r.link === 'ended';
    const titles = { retry: 'Reconnecting', paused: 'Disconnected', ended: 'Room closed' };
    show('table', titles[r.link] || (started ? 'Match room' : 'Friend lobby'));
    const link = makeInviteURL(location.href, r.code);
    byId('inviteLink').value = link || '';
    byId('copyLink').disabled = !link;
    byId('copyLink').title = link
      ? 'Copy a link that opens the join screen'
      : 'Invite links need the game hosted on HTTPS';
    byId('inviteHelp').textContent = link
      ? 'Your friend can tap the link to open the game with this room ready to join.'
      : 'Publish the game on an HTTPS website to make a link. You can still share the code below.';
    byId('inviteHelp').classList.toggle('unavailable', !link);
    byId('codeText').textContent = r.code;
    byId('invite').hidden = started || end || retrying;
    byId('sendFile').hidden = !waiting;
    byId('matchRules').textContent =
      (started ? 'Match ' + s.game + ' · ' : '') + 'First to ' + r.duel.goal;
    // The most recent round is private until the reveal animation reaches the result.
    const hideWin = s.done && !r.duel.history(r.clock).includes(s.history[0]);
    const caption = (i) => {
      if (!started)
        return s.ready[i] ? (i === me ? 'You · Ready' : 'Ready') : i === me ? 'You' : 'Joined';
      const wins = s.wins[i] - Number(hideWin && s.score[i] === r.duel.goal);
      return (i === me ? 'You · ' : '') + wins + (wins === 1 ? ' win' : ' wins');
    };
    seat('youSeat', r.me, caption(me), s.ready[me]);
    seat('friendSeat', r.friend, r.friend ? caption(other) : 'Waiting…', s.ready[other]);
    let info = '';
    if (r.error) info = r.error;
    else if (retrying) info = 'Connection lost. Keeping your seats and score…';
    else if (waiting) info = 'Share the team code and keep this tab open.';
    else if (!started)
      info = s.ready[me]
        ? 'Waiting for ' + r.friend.name + ' to ready up…'
        : s.ready[other]
          ? r.friend.name + ' is ready!'
          : 'Both players need to ready up.';
    else
      info = s.votes[me]
        ? 'Waiting for a rematch…'
        : s.votes[other]
          ? r.friend.name + ' wants a rematch!'
          : 'Connected' + (r.ping == null ? '' : ' · ' + Math.round(r.ping) + ' ms');
    byId('roomInfo').textContent = info;
    ready.hidden = started || !r.paired || confirming;
    ready.disabled = s.ready[me];
    ready.textContent = s.ready[me] ? 'Ready!' : 'Ready up';
    byId('back').hidden = !started || !r.paired || confirming;
    byId('retry').hidden = r.link !== 'paused' || confirming;
    byId('leaveOptions').hidden = confirming;
    byId('leave').textContent = end ? 'Back to solo' : me ? 'Leave room' : 'Close room';
    byId('confirmExit').hidden = !confirming;
    history();
  }
  async function copyValue(value, input, success, fallback) {
    if (!value || !input) return;
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      input.focus();
      input.select();
      input.setSelectionRange(0, value.length);
      let copied = false;
      try {
        copied = document.execCommand('copy');
      } catch {}
      if (!copied) {
        message(fallback);
        return;
      }
    }
    message(success, true);
  }
  async function copyCode() {
    const code = room?.code;
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      message('Team code copied!', true);
      return;
    } catch {}
    const codeText = byId('codeText');
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(codeText);
    selection.removeAllRanges();
    selection.addRange(range);
    let copied = false;
    try {
      copied = document.execCommand('copy');
    } catch {}
    if (copied) selection.removeAllRanges();
    message(copied ? 'Team code copied!' : 'Select the displayed code and copy it.', copied);
  }
  function copyLink() {
    copyValue(
      byId('inviteLink').value,
      byId('inviteLink'),
      'Invite link copied! Send it to your friend.',
      'Select the invite link and copy it.',
    );
  }
  function download() {
    if (!isCode(room?.code)) return;
    const html = assemble(
      __SHELL__,
      byId('game-style').textContent,
      byId('game-script').textContent,
      room.code,
    );
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'Village-Showdown-' + room.code + '.html';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    message('Send the file to your friend. They can open it in a browser and tap Join.', true);
  }
  function handleKey(event) {
    if (dialog.open) return true;
    const key = event.key.toLowerCase();
    if (!quick.hidden && key === 'escape') {
      closeQuick(true);
      return true;
    }
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey || event.repeat) return false;
    if (key === 'p') {
      event.preventDefault();
      open();
      return true;
    }
    if (key === 'c' && active) {
      event.preventDefault();
      toggleQuick();
      return true;
    }
    if (!quick.hidden && ['1', '2', '3'].includes(key)) closeQuick();
    return false;
  }
  for (const [i, name] of skins.entries()) {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-label', name + ' hat');
    button.title = name;
    const img = new Image(36, 36);
    img.src = imgs.outfits[i];
    img.alt = '';
    button.appendChild(img);
    hatButtons.push(button);
    byId('hats').appendChild(button);
    button.addEventListener('click', () => {
      skin = i;
      prefs();
      chirp();
    });
  }
  goalsButtons.forEach((button, index) =>
    button.addEventListener('click', () => {
      goal = goals[index];
      prefs();
      chirp();
    }),
  );
  for (const [id, line] of lines.entries()) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'slab';
    b.textContent = line;
    quick.appendChild(b);
    b.addEventListener('click', () => {
      closeQuick(true);
      if (room?.say(id)) {
        chirp();
        toast('You · ' + line, 1550);
      } else toast('Give it a moment', 1200);
    });
  }
  chat.addEventListener('click', toggleQuick);
  document.addEventListener('click', (event) => {
    if (!quick.hidden && !event.target.closest('#quick,#chat')) closeQuick();
  });
  document.addEventListener('focusin', (event) => {
    if (!quick.hidden && !event.target.closest('#quick,#chat')) closeQuick();
  });
  byId('shuffle').addEventListener('click', () => {
    newName();
    message();
    chirp();
  });
  launcher.addEventListener('click', () => open());
  byId('closeLobby').addEventListener('click', cancel);
  byId('cancel').addEventListener('click', cancel);
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    cancel();
  });
  byId('host').addEventListener('click', () => begin(''));
  byId('joinForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const code = normalize(team.value);
    if (!code) {
      message('Enter your friend’s 6-character team code.');
      team.focus();
      return;
    }
    begin(code);
  });
  for (const input of [nickname, team]) input.addEventListener('input', () => message());
  byId('copy').addEventListener('click', copyCode);
  byId('copyLink').addEventListener('click', copyLink);
  byId('inviteLink').addEventListener('click', (e) => e.currentTarget.select());
  byId('download').addEventListener('click', download);
  ready.addEventListener('click', () => {
    chirp();
    room.ready();
  });
  byId('retry').addEventListener('click', () => room.retry());
  byId('back').addEventListener('click', () => dialog.close());
  byId('leave').addEventListener('click', () => {
    if (!room.friend || room.closed) return exit();
    confirming = true;
    showRoom();
    byId('stay').focus();
  });
  byId('stay').addEventListener('click', () => {
    confirming = false;
    showRoom();
    byId('leave').focus();
  });
  byId('exit').addEventListener('click', exit);
  window.addEventListener('pagehide', () => room?.stop(true));
  window.addEventListener('pageshow', (event) => {
    if (!event.persisted || !room?.closed || room.link === 'ended') return;
    const save = resumeRoom(true);
    if (save) begin(null, save);
    else exit();
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && room?.paired && !room.closed) room.pulse();
    if (document.hidden) room?.persist();
  });
  function init() {
    savedProfile();
    prefs();
    const save = resumeRoom();
    if (save) {
      begin(null, save);
      return;
    }
    const code = inviteCode();
    if (isCode(code)) {
      team.value = code;
      open(true);
    }
  }
  return {
    init,
    handleKey,
    toggleQuick,
    open,
    get room() {
      return active ? room : null;
    },
    get modal() {
      return dialog.open;
    },
    refresh() {
      if (room && dialog.open && !byId('table').hidden) showRoom();
    },
  };
}

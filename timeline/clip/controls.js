const paths = {
  play: 'M6 4.9Q6 2.6 8 3.8L20 10.9Q22 12 20 13.1L8 20.2Q6 21.4 6 19.1Z',
  pause: 'M6 4h3v16H6zM15 4h3v16h-3z',
  replay: 'M3 11a9 9 0 1 1 2 7M3 5v6h6',
  sound: 'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q7 7 0 14',
  silent: 'M3 9h4l5-5v16l-5-5H3zM16 10l5 5m0-5-5 5',
  pip: 'M21 10V4H3v15h6m3-7h9v7h-9z',
  expand: 'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
  shrink: 'M4 9h5V4m6 0v5h5m0 6h-5v5m-6 0v-5H4',
  download: 'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  external: 'M9 5H4v15h15v-5M13 4h7v7m0-7L10 14',
  link: 'M10 13a5 5 0 0 0 7 0l3-3a5 5 0 1 0-7-7l-2 2m3 6a5 5 0 0 0-7 0l-3 3a5 5 0 1 0 7 7l2-2',
  menu: 'M3 6h18M3 12h18M3 18h18',
  close: 'M5 5l14 14M19 5 5 19',
  film: 'M3 4h18v16H3zM7 4v16M17 4v16M3 9h4m10 0h4M3 15h4m10 0h4',
  share: 'M12 15V3M7 8l5-5 5 5M5 12H3v9h18v-9h-2'
};

const $ = selector => document.querySelector(selector);
function icon(name) {
  const fill = ['play', 'pause'].includes(name) ? 'currentColor' : 'none';
  return '<svg viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" fill="' + fill + '"><path d="' + paths[name] + '"/></svg>';
}
function button(element, name, label) {
  element.innerHTML = icon(name);
  element.title = label;
  element.setAttribute('aria-label', label);
}
document.querySelectorAll('[data-icon]').forEach(i => i.outerHTML = icon(i.dataset.icon));

const menu = $('#menu');
function navigation(open) {
  $('header').classList.toggle('open', open);
  menu.setAttribute('aria-expanded', open);
  button(menu, open ? 'close' : 'menu', open ? 'Close navigation' : 'Open navigation');
}
menu.onclick = () => navigation(menu.getAttribute('aria-expanded') !== 'true');
document.addEventListener('click', e => {
  if (!e.composedPath().includes($('header')) && $('header').classList.contains('open')) navigation(false);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && $('header').classList.contains('open')) {
    navigation(false);
    menu.focus();
  }
});

function time(seconds) {
  return Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
}

export function controls(video, notice) {
  const player = $('#player'), center = $('#center'), deck = $('#deck');
  const seek = $('#seek'), scrub = $('#scrub'), stamp = $('#stamp');
  const volume = $('#volume'), speed = $('#speed'), rates = $('#rates');
  const pip = $('#pip'), expand = $('#expand');
  $('#playback').hidden = false;

  let timeout;
  function wake() {
    player.classList.remove('idle');
    clearTimeout(timeout);
    if (!video.paused) timeout = setTimeout(() => {
      if (rates.hidden && !deck.querySelector(':focus-visible') && !deck.matches(':hover'))
        player.classList.add('idle');
    }, 2300);
  }
  player.onpointermove = player.onfocusin = player.onpointerleave = wake;
  player.onfocusout = wake;
  function toggle() {
    if (!video.paused) video.pause();
    else video.play().catch(e => {
      if (e.name !== 'AbortError') notice('Playback failed. Try opening the original.');
    });
  }
  function state() {
    const ready = video.readyState >= 2 || (video.paused && video.readyState >= 1);
    $('#spinner').hidden = ready;
    center.hidden = !ready || !video.paused;
    const action = video.ended ? 'replay' : video.paused ? 'play' : 'pause';
    const label = video.ended ? 'Replay' : video.paused ? 'Play' : 'Pause';
    button($('#play'), action, label);
    button(center, action, label + ' clip');
    wake();
  }
  video.addEventListener('loadedmetadata', state);
  video.onloadeddata = video.onplaying = video.oncanplay = video.onpause = video.onended = state;
  video.onwaiting = () => { if (!video.paused) $('#spinner').hidden = false; };
  video.onclick = () => { if (player.classList.contains('idle')) wake(); else toggle(); };
  center.onclick = $('#play').onclick = toggle;
  function updateTime() {
    if (!Number.isFinite(video.duration) || !video.duration) return;
    seek.value = video.currentTime;
    $('#elapsed').textContent = time(video.currentTime);
    seek.setAttribute('aria-valuetext', time(video.currentTime) + ' of ' + time(video.duration));
    scrub.style.setProperty('--played', 100 * video.currentTime / video.duration + '%');
  }
  video.ondurationchange = () => {
    if (!Number.isFinite(video.duration)) return;
    seek.max = video.duration;
    $('#duration').textContent = time(video.duration);
    updateTime();
  };
  video.ontimeupdate = updateTime;
  seek.oninput = () => { video.currentTime = seek.valueAsNumber; updateTime(); };
  seek.onpointermove = e => {
    if (!Number.isFinite(video.duration)) return;
    const {left, width} = seek.getBoundingClientRect();
    const offset = Math.max(0, Math.min(width, e.clientX - left));
    stamp.textContent = time(offset / width * video.duration);
    stamp.style.left = Math.max(24, Math.min(width - 24, offset)) + 'px';
    stamp.hidden = false;
  };
  seek.onpointerleave = () => stamp.hidden = true;
  function mute() {
    if (!video.volume) { video.volume = 1; video.muted = false; }
    else video.muted = !video.muted;
  }
  $('#mute').onclick = mute;
  volume.oninput = () => { video.volume = volume.valueAsNumber; video.muted = false; };
  video.onvolumechange = () => {
    const silent = video.muted || !video.volume;
    volume.value = silent ? 0 : video.volume;
    button($('#mute'), silent ? 'silent' : 'sound', silent ? 'Unmute' : 'Mute');
  };

  function showRates(show) {
    rates.hidden = !show;
    speed.setAttribute('aria-expanded', show);
    if (show) rates.querySelector('[aria-pressed=true]')?.focus();
    wake();
  }
  speed.onclick = () => showRates(rates.hidden);
  for (const rate of [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2]) {
    const item = document.createElement('button');
    item.textContent = rate + '×';
    item.setAttribute('aria-pressed', rate === 1);
    item.onclick = () => {
      video.playbackRate = rate;
      speed.textContent = item.textContent;
      for (const child of rates.children) child.setAttribute('aria-pressed', child === item);
      showRates(false);
      speed.focus();
    };
    rates.append(item);
  }
  document.addEventListener('click', e => {
    if (!rates.hidden && !speed.parentNode.contains(e.target)) showRates(false);
  });

  if (document.pictureInPictureEnabled && video.requestPictureInPicture) {
    pip.hidden = false;
    pip.onclick = async () => {
      try {
        if (document.pictureInPictureElement) await document.exitPictureInPicture();
        else await video.requestPictureInPicture();
      } catch { notice('Picture in picture is unavailable.'); }
    };
    video.onenterpictureinpicture = () => button(pip, 'pip', 'Exit picture in picture');
    video.onleavepictureinpicture = () => button(pip, 'pip', 'Picture in picture');
  }
  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (document.fullscreenEnabled) await player.requestFullscreen();
      else video.webkitEnterFullscreen?.();
    } catch { notice('Fullscreen is unavailable.'); }
  }
  expand.hidden = !document.fullscreenEnabled && !video.webkitEnterFullscreen;
  expand.onclick = fullscreen;
  video.ondblclick = fullscreen;
  document.onfullscreenchange = () => {
    const full = !!document.fullscreenElement;
    button(expand, full ? 'shrink' : 'expand', full ? 'Exit fullscreen' : 'Fullscreen');
    wake();
  };
  for (const b of deck.querySelectorAll('button[aria-label]')) b.title = b.getAttribute('aria-label');

  document.addEventListener('keydown', e => {
    if (video.hidden || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape' && !rates.hidden) { showRates(false); speed.focus(); return; }
    if (!rates.hidden || $('header').contains(e.target)) return;
    switch (e.key.toLowerCase()) {
      case ' ':
        if (e.target.closest('button,a')) return;
        toggle(); break;
      case 'k': toggle(); break;
      case 'm': mute(); break;
      case 'f': fullscreen(); break;
      case 'arrowleft':
      case 'arrowright':
        if (e.target === volume || !Number.isFinite(video.duration)) return;
        video.currentTime = Math.min(video.duration, Math.max(0, video.currentTime + (e.key === 'ArrowLeft' ? -5 : 5)));
        break;
      default: return;
    }
    e.preventDefault();
    wake();
  });
}

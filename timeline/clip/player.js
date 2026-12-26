import { parseClip } from './links.js';

import { controls } from './controls.js?v=2';

const $ = selector => document.querySelector(selector);
const video = $('video');
// Keep the host token separate from optional, unverified player attribution.
const [token, attribution] = location.hash.slice(1).split('?', 2);
const clip = parseClip(token);
window.addEventListener('hashchange', () => location.reload());

// Keep rich previews when someone copies a link again from the player.
// Only the site owner can set the Worker origin. Never trust a host in a shared URL.
const fields = new URLSearchParams(attribution);
const startLink = $('#start-link');
const start = Number(fields.get('t'));
const staticPlayer = location.href.split('#')[0] + '#' + token;
let base = staticPlayer;
function shareUrl() {
  const params = new URLSearchParams(fields);
  params.delete('t');
  if (startLink.checked && video.currentTime > 0 && !video.ended)
    params.set('t', video.currentTime.toFixed(3));
  const target = params.has('t') || params.has('title') ? staticPlayer : base;
  return target + (params.size ? '?' + params : '');
}
if (clip && attribution && new URLSearchParams(attribution).has('s')) {
  fetch('./worker.txt', {credentials: 'omit', redirect: 'error'})
    .then(response => response.ok ? response.text() : '')
    .then(value => {
      const origin = value.trim().replace(/\/$/, '');
      if (/^https:\/\/[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev$/.test(origin))
        base = origin + '/' + token;
    }).catch(() => {});
}

function message(title, body) {
  video.hidden = true;
  $('#playback').hidden = true;
  $('#message').hidden = false;
  $('h1').textContent = title;
  $('p').textContent = body;
}

function expiry() {
  if (!clip.expires) {
    $('#expiry').textContent = 'Catbox · Removed after two years of inactivity';
    return;
  }
  const minutes = Math.ceil((clip.expires - Date.now()) / 60000);
  const time = minutes > 60 ? Math.floor(minutes / 60) + 'h ' + minutes % 60 + 'm' : minutes + 'm';
  const label = clip.provider === 'r2' ? 'Timeline' : 'Litterbox';
  $('#expiry').textContent = minutes > 0 ? label + ' · Expires in ' + time : label + ' · May have expired';
}

function showUploader() {
  const params = new URLSearchParams(attribution);
  const name = params.get('by');
  const uuid = params.get('uuid');
  if (!name || !/^[A-Za-z0-9_]{1,16}$/.test(name) ||
      !uuid || !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(uuid)) return;

  $('#generic-title').hidden = true;
  $('#uploader h2').textContent = name;
  $('#uploader').hidden = false;
  const avatar = $('#uploader img');
  avatar.onerror = () => {
    avatar.onerror = null;
    avatar.src = '../assets/icon-4Y_C9dch.png';
  };
  avatar.src = 'https://crafatar.com/avatars/' + uuid + '?size=84&overlay';
  document.title = name + '’s Minecraft clip · Timeline';
  for (const key of ['[property="og:title"]', '[name="twitter:title"]'])
    $(key).content = document.title;
}

if (clip?.expires && clip.expires <= Date.now()) {
  message('This clip has expired', 'Ask the sender to upload the clip again and share a new link.');
} else if (clip) {
  showUploader();
  const title = fields.get('title')?.trim();
  if (title && [...title].length <= 64) {
    $('#generic-title').hidden = true;
    $('#clip-title').textContent = title;
    $('#clip-title').hidden = false;
    document.title = title + ' · Timeline';
    for (const key of ['[property="og:title"]', '[name="twitter:title"]'])
      $(key).content = document.title;
  }
  video.addEventListener('timeupdate', () => {
    const seconds = Math.floor(video.currentTime);
    $('#link-time').textContent = Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
  });
  $('#message').hidden = true;
  $('#details').hidden = false;
  $('#original').href = clip.url;
  video.hidden = false;
  video.onloadedmetadata = () => {
    if (start > 0 && start < video.duration) {
      video.currentTime = start;
      startLink.checked = true;
    }
    $('#format').textContent = video.videoWidth + ' × ' + video.videoHeight + ' · ';
  };
  video.onerror = () => {
    if (clip.expires && Date.now() >= clip.expires)
      message('This clip has expired', 'Ask the sender for a new link.');
    else message('Clip unavailable', 'The file may have been removed, or the host may be blocked on your network. Try opening the original.');
  };
  const notice = text => { $('#notice').textContent = text; };
  controls(video, notice);
  video.src = clip.url;
  expiry();
  if (clip.expires) setInterval(expiry, 30000);
  $('#copy').onclick = async () => {
    try { await navigator.clipboard.writeText(shareUrl()); notice('Link copied'); }
    catch { notice('Copy the address from your browser.'); }
  };
  if (navigator.share) {
    $('#share').hidden = false;
    $('#share').onclick = () => navigator.share({title: document.title, url: shareUrl()})
      .catch(e => { if (e.name !== 'AbortError') notice('Use Copy link instead.'); });
  }

  // The worker streams the cross-origin response as an attachment without buffering a gigabyte in JS.
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./download.js', {type: 'module'}).catch(() => {});
    navigator.serviceWorker.addEventListener('message', () => notice('Use Open original and save the video from your browser.'));
  }
  $('#clip-download').onclick = async () => {
    try {
      if (navigator.serviceWorker?.controller) {
        const a = document.createElement('a');
        a.href = './save?clip=' + encodeURIComponent(token);
        a.click();
      } else if (window.showSaveFilePicker) {
        const handle = await showSaveFilePicker({suggestedName:'Timeline.mp4'});
        const response = await fetch(clip.url, {credentials:'omit', redirect:'error'});
        if (!response.ok) throw Error();
        await response.body.pipeTo(await handle.createWritable());
        notice('Download complete');
      } else {
        $('#original').click();
        notice('Choose Save Video in your browser.');
      }
    } catch (e) {
      if (e.name !== 'AbortError') notice('Use Open original and save the video from your browser.');
    }
  };
} else if (token) {
  message('Invalid clip link', 'Ask the sender to copy the link again from Timeline.');
}

import('../assets/landscape.js?v=8').then(({createLandscape}) => createLandscape($('.sky')));

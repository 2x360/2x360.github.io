import { parseClip } from './links.js';

import { controls } from './controls.js?v=2';

const $ = selector => document.querySelector(selector);
const video = $('video');
const token = location.hash.slice(1);
const clip = parseClip(token);
window.addEventListener('hashchange', () => location.reload());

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
  $('#expiry').textContent = minutes > 0 ? 'Litterbox · Expires in ' + time : 'Litterbox · May have expired';
}

if (clip) {
  $('#message').hidden = true;
  $('#details').hidden = false;
  $('#original').href = clip.url;
  video.hidden = false;
  video.onloadedmetadata = () => {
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
    try { await navigator.clipboard.writeText(location.href); notice('Link copied'); }
    catch { notice('Copy the address from your browser.'); }
  };
  if (navigator.share) {
    $('#share').hidden = false;
    $('#share').onclick = () => navigator.share({title: document.title, url: location.href})
      .catch(e => { if (e.name !== 'AbortError') notice('Use Copy link instead.'); });
  }

  // The worker streams the cross-origin response as an attachment without buffering a gigabyte in JS.
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./download.js', {type: 'module'}).catch(() => {});
    navigator.serviceWorker.addEventListener('message', () => notice('Use Open original and save the video from your browser.'));
  }
  $('#download').onclick = async () => {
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

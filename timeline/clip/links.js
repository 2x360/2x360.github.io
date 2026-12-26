const R2_ORIGIN = 'https://timeline-clips.2x360.workers.dev';

export function parseClip(fragment) {
  const r2 = /^r\/([a-zA-Z0-9_-]{12,64})\/(\d{10})$/.exec(fragment);
  if (r2) {
    const [, id, expiry] = r2;
    return { url: R2_ORIGIN + '/media/' + id + '.mp4', expires: Number(expiry) * 1000, provider: 'r2' };
  }
  const match = /^(?:c\/([a-zA-Z0-9_-]{1,64})|l\/([a-zA-Z0-9_-]{1,64})\/(\d{10}))$/.exec(fragment);
  if (!match) return null;
  const [, catbox, litter, expiry] = match;
  const host = litter ? 'litter.catbox.moe' : 'files.catbox.moe';
  return {
    url: 'https://' + host + '/' + (catbox || litter) + '.mp4',
    expires: Number(expiry || 0) * 1000,
    provider: litter ? 'litterbox' : 'catbox',
  };
}

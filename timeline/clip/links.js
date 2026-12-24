export function parseClip(fragment) {
  const match = /^(?:c\/([a-zA-Z0-9_-]{1,64})|l\/([a-zA-Z0-9_-]{1,64})\/(\d{10}))$/.exec(fragment);
  if (!match) return null;
  const [, catbox, litter, expiry] = match;
  const host = litter ? 'litter.catbox.moe' : 'files.catbox.moe';
  return { url: 'https://' + host + '/' + (catbox || litter) + '.mp4', expires: Number(expiry || 0) * 1000 };
}

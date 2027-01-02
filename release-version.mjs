// Shared version labels. Only Home needs its own manifest request;
// Downloads reuses the manifest already read by the ROM patcher.
export function releaseLabel(release) {
  const version = release?.version;
  const channel = release?.channel;
  if (typeof version !== 'string' || !/^\d+(?:\.\d+)+(?:[-+][A-Za-z0-9.-]+)?$/.test(version)
      || typeof channel !== 'string' || !/^[A-Za-z][A-Za-z0-9 -]{0,23}$/.test(channel)) {
    return 'VERSION UNAVAILABLE';
  }
  return channel.toUpperCase() + ' // ' + version;
}
export function showReleaseVersion(release, doc = document) {
  const label = releaseLabel(release);
  for (const node of doc.querySelectorAll('[data-release-label]')) node.textContent = label;
  return label;
}
if (typeof document !== 'undefined' && document.querySelector('[data-release-home]')) {
  try {
    const response = await fetch('./release.json', {cache: 'no-cache'});
    if (!response.ok) throw Error('Release information unavailable');
    showReleaseVersion(await response.json());
  } catch (_) {
    showReleaseVersion(null);
  }
}

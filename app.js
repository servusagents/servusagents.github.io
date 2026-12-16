/* Download links for servusagents.com. No dependencies, no tracking: one request to the GitHub API for the latest release. */
(function () {
  'use strict';

  // ---- the constants to change at launch ----
  var REPO = 'servusagents/servusagents.github.io';   // public repo whose GitHub Releases hold the binaries
  var MAC_READY = false;                              // false: macOS is shown as "coming soon" (the build is not signed/notarized yet)
  // --------------------------------------------

  var RELEASES = 'https://github.com/' + REPO + '/releases';
  var LATEST = RELEASES + '/latest';
  var API = 'https://api.github.com/repos/' + REPO + '/releases/latest';

  // Assets are named Servus-Agents-<version>-<os>-<arch>.<ext>; electron-builder may write x64 as x86_64 for AppImage.
  var PLATFORMS = [
    { id: 'mac', name: 'macOS', detail: 'Apple silicon, .dmg', match: /-mac-arm64\.dmg$/i, ready: MAC_READY },
    { id: 'win', name: 'Windows', detail: 'x64, installer (.exe)', match: /-win-x64\.exe$/i, ready: true },
    { id: 'linux-x64', name: 'Linux', detail: 'x64, .AppImage', match: /-linux-(x64|x86_64|amd64)\.AppImage$/i, ready: true },
    { id: 'linux-arm64', name: 'Linux', detail: 'arm64, .AppImage', match: /-linux-(arm64|aarch64)\.AppImage$/i, ready: true }
  ];

  function detect() {
    var nav = window.navigator || {};
    var ua = String(nav.userAgent || '');
    var plat = String((nav.userAgentData && nav.userAgentData.platform) || nav.platform || '');
    if (/android|iphone|ipad|ipod/i.test(ua) || (/mac/i.test(plat) && nav.maxTouchPoints > 1)) return null;   // phones and tablets: no build
    if (/mac/i.test(plat) || /mac os x/i.test(ua)) return 'mac';
    if (/win/i.test(plat) || /windows/i.test(ua)) return 'win';
    if (/linux|x11|cros/i.test(plat + ' ' + ua)) return /aarch64|arm64|armv8/i.test(plat + ' ' + ua) ? 'linux-arm64' : 'linux-x64';
    return null;
  }

  function el(tag, attrs, text) {
    var n = document.createElement(tag);
    for (var k in attrs || {}) if (attrs[k] != null) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    return n;
  }
  function size(bytes) { return bytes > 0 ? Math.round(bytes / 1048576) + ' MB' : ''; }
  // Only ever link to a release asset of our own repo on github.com.
  function safeUrl(u) { return typeof u === 'string' && u.indexOf('https://github.com/' + REPO + '/releases/download/') === 0 ? u : null; }

  var mine = detect();
  var list = document.getElementById('downloads');
  var hero = document.getElementById('heroDownload');
  var heroAll = document.getElementById('heroAll');
  var heroNote = document.getElementById('heroNote');
  var line = document.getElementById('releaseLine');
  var all = document.getElementById('allReleases');
  if (all) all.href = RELEASES;

  /** assets: { <platform id>: { url, size } } for what the latest release has; null when it is not known. */
  function render(assets, version) {
    if (!list) return;
    list.textContent = '';
    PLATFORMS.forEach(function (p) {
      var a = assets && assets[p.id];
      var li = el('li', { class: 'dl' + (p.id === mine ? ' mine' : '') });
      var label = el('div', { class: 'dl-label' });
      label.appendChild(el('strong', null, p.name));
      label.appendChild(el('span', null, p.detail + (a && a.size ? ', ' + size(a.size) : '')));
      li.appendChild(label);
      if (!p.ready) {
        li.appendChild(el('span', { class: 'btn soon' }, p.name + ' — coming soon'));
      } else if (a) {
        li.appendChild(el('a', { class: 'btn' + (p.id === mine ? ' primary' : ''), href: a.url, 'aria-label': 'Download for ' + p.name + ', ' + p.detail }, 'Download'));
      } else if (assets) {
        li.appendChild(el('span', { class: 'btn soon' }, 'Not in this release'));
      } else {
        li.appendChild(el('a', { class: 'btn' + (p.id === mine ? ' primary' : ''), href: LATEST, 'aria-label': p.name + ', ' + p.detail + ': open the latest release on GitHub' }, 'Get it on GitHub'));
      }
      if (p.id === mine) li.appendChild(el('span', { class: 'dl-you' }, 'Your system'));
      list.appendChild(li);
    });
    renderHero(assets, version);
  }

  function renderHero(assets, version) {
    if (!hero) return;
    var p = null;
    for (var i = 0; i < PLATFORMS.length; i++) if (PLATFORMS[i].id === mine) p = PLATFORMS[i];
    var v = version ? ' ' + version : '';
    if (!p) {                                   // unknown system, phone or tablet
      hero.textContent = 'See downloads'; hero.href = '#download';
      if (heroAll) heroAll.hidden = true;
      return;
    }
    if (heroAll) heroAll.hidden = false;
    var long = p.name + (p.id === 'linux-arm64' ? ' (arm64)' : '');
    if (!p.ready) {
      var s = el('span', { class: 'btn soon', id: 'heroDownload' }, p.name + ' — coming soon');
      hero.parentNode.replaceChild(s, hero); hero = s;
      if (heroAll) { heroAll.textContent = 'Windows and Linux downloads'; heroAll.className = 'btn primary'; }
      return;
    }
    var a = assets && assets[p.id];
    hero.textContent = 'Download for ' + long;
    hero.href = a ? a.url : assets ? '#download' : LATEST;
    if (heroNote && version) heroNote.textContent = 'Version' + v + '. Needs Claude Code.';
  }

  // A screenshot link opens the image of the scheme that is shown.
  if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    Array.prototype.forEach.call(document.querySelectorAll('a[data-dark]'), function (a) { a.href = a.getAttribute('data-dark'); });
  }

  render(null, null);                           // right away: every link goes to the latest release on GitHub

  if (!window.fetch) return;
  fetch(API, { headers: { Accept: 'application/vnd.github+json' } })
    .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })   // 404: no release yet
    .then(function (rel) {
      var found = {}, n = 0;
      (rel && Array.isArray(rel.assets) ? rel.assets : []).forEach(function (asset) {
        var url = safeUrl(asset && asset.browser_download_url);
        if (!url) return;
        PLATFORMS.forEach(function (p) {
          if (!found[p.id] && p.match.test(String(asset.name || ''))) { found[p.id] = { url: url, size: Number(asset.size) || 0 }; n++; }
        });
      });
      if (!n) return;                           // a release without our files: keep the fallback links
      var version = /^v?\d+\.\d+\.\d+[\w.-]*$/.test(String(rel.tag_name || '')) ? String(rel.tag_name) : '';
      render(found, version);
      if (line) {
        var d = rel.published_at ? new Date(rel.published_at) : null;
        var when = d && !isNaN(d) ? ', released ' + d.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }) : '';
        line.textContent = (version ? 'Version ' + version + when + '. ' : '') + 'One file per platform.';
      }
    })
    .catch(function () { /* API down, rate-limited or no release yet: the fallback links stay */ });
})();

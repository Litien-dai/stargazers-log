(function () {
  'use strict';

  var USER = 'Litien-dai';
  var STATIC_URL = 'data/starred.json';
  var API_URL = 'https://api.github.com/users/' + USER + '/starred?per_page=100&sort=updated';

  var LANG_COLORS = {
    JavaScript: '#f1e05a', TypeScript: '#3178c6', Python: '#3572A5',
    HTML: '#e34c26', CSS: '#563d7c', Go: '#00ADD8', Rust: '#dea584',
    Java: '#b07219', 'C++': '#f34b7d', C: '#555555', Ruby: '#701516',
    PHP: '#4F5D95', Shell: '#89e051', Vue: '#41b883', Swift: '#F05138',
    Kotlin: '#A97BFF', Dart: '#00B4AB', Jupyter: '#DA5B0B'
  };
  var STAR_ICON = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 .25a.75.75 0 0 1 .673.418l1.882 3.815 4.21.612a.75.75 0 0 1 .416 1.279l-3.046 2.97.719 4.192a.75.75 0 0 1-1.088.791L8 12.347l-3.766 1.98a.75.75 0 0 1-1.088-.79l.72-4.194L.818 6.374a.75.75 0 0 1 .416-1.28l4.21-.611L7.327.668A.75.75 0 0 1 8 .25Z"/></svg>';
  var FORK_ICON = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 5.372v.878c0 .414.336.75.75.75h4.5a.75.75 0 0 0 .75-.75v-.878a2.25 2.25 0 1 1 1.5 0v.878a2.25 2.25 0 0 1-2.25 2.25h-1.5v2.128a2.251 2.251 0 1 1-1.5 0V8.5h-1.5A2.25 2.25 0 0 1 3.5 6.25v-.878a2.25 2.25 0 1 1 1.5 0ZM5 3.25a.75.75 0 1 0-1.5 0 .75.75 0 0 0 1.5 0Zm6.75.75a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5Zm-3 8.75a.75.75 0 1 0-1.5 0 .75.75 0 0 0 1.5 0Z"/></svg>';

  var state = { repos: [], query: '', lang: '__all__', sort: 'updated' };
  var el = {
    grid: document.getElementById('grid'),
    status: document.getElementById('status'),
    empty: document.getElementById('empty'),
    filters: document.getElementById('filters'),
    search: document.getElementById('search'),
    sort: document.getElementById('sort')
  };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fmtNum(n) {
    if (n >= 1000) return (n / 1000).toFixed(n >= 10000 ? 0 : 1) + 'k';
    return String(n);
  }
  function fmtDate(s) {
    if (!s) return '—';
    var d = new Date(s);
    if (isNaN(d.getTime())) return '—';
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function normalize(item) {
    return {
      name: item.name || '',
      full_name: item.full_name || '',
      html_url: item.html_url || '#',
      description: item.description || '',
      language: item.language || '未标注',
      stargazers_count: item.stargazers_count || 0,
      forks_count: item.forks_count || 0,
      topics: Array.isArray(item.topics) ? item.topics : [],
      updated_at: item.updated_at || ''
    };
  }
  function setStatus(msg, isError) {
    el.status.textContent = msg;
    el.status.classList.toggle('error', !!isError);
  }
  function showSkeletons() {
    el.grid.innerHTML = new Array(6).fill('<div class="skeleton"></div>').join('');
  }

  function fetchJson(url) {
    return fetch(url, { headers: { 'Accept': 'application/vnd.github+json' } }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
  }
  function loadData() {
    showSkeletons();
    return fetchJson(STATIC_URL)
      .then(function (data) {
        var list = Array.isArray(data) ? data : (data.repositories || []);
        if (!list.length) throw new Error('empty static data');
        return { repos: list.map(normalize), syncedAt: data.synced_at || null, source: 'static' };
      })
      .catch(function () {
        setStatus('静态数据不可用，正在从 GitHub API 实时获取…');
        return fetchJson(API_URL).then(function (list) {
          if (!Array.isArray(list)) throw new Error('bad api response');
          return { repos: list.map(normalize), syncedAt: new Date().toISOString(), source: 'api' };
        });
      });
  }

  function buildFilters() {
    var counts = {};
    state.repos.forEach(function (r) { counts[r.language] = (counts[r.language] || 0) + 1; });
    var langs = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a] || a.localeCompare(b); });
    var html = '<button class="filter-btn' + (state.lang === '__all__' ? ' active' : '') + '" data-lang="__all__">全部 ' + state.repos.length + '</button>';
    langs.forEach(function (lang) {
      var color = LANG_COLORS[lang] || '#8b949e';
      html += '<button class="filter-btn' + (state.lang === lang ? ' active' : '') + '" data-lang="' + esc(lang) + '">' +
        '<span class="dot" style="background:' + esc(color) + '"></span>' + esc(lang) + ' ' + counts[lang] + '</button>';
    });
    el.filters.innerHTML = html;
  }

  function computeStats() {
    var langs = {};
    var totalStars = 0;
    state.repos.forEach(function (r) { langs[r.language] = 1; totalStars += r.stargazers_count; });
    document.getElementById('stat-total').textContent = state.repos.length;
    document.getElementById('stat-lang').textContent = Object.keys(langs).length;
    document.getElementById('stat-stars').textContent = fmtNum(totalStars);
    document.getElementById('stat-sync').textContent = fmtDate(state.syncedAt);
  }

  function render() {
    var q = state.query.trim().toLowerCase();
    var list = state.repos.filter(function (r) {
      if (state.lang !== '__all__' && r.language !== state.lang) return false;
      if (!q) return true;
      var hay = (r.name + ' ' + r.full_name + ' ' + r.description + ' ' + r.topics.join(' ')).toLowerCase();
      return hay.indexOf(q) !== -1;
    });
    list.sort(function (a, b) {
      if (state.sort === 'stars') return b.stargazers_count - a.stargazers_count;
      if (state.sort === 'name') return a.name.localeCompare(b.name);
      return (b.updated_at || '').localeCompare(a.updated_at || '');
    });

    if (!list.length) {
      el.grid.innerHTML = '';
      el.empty.hidden = false;
    } else {
      el.empty.hidden = true;
      el.grid.innerHTML = list.map(function (r) {
        var color = LANG_COLORS[r.language] || '#8b949e';
        var topics = r.topics.slice(0, 4).map(function (t) { return '<span class="topic">' + esc(t) + '</span>'; }).join('');
        return '<article class="repo-card">' +
          '<div class="repo-top"><a class="repo-name" href="' + esc(r.html_url) + '" target="_blank" rel="noopener noreferrer">' +
            '<span class="owner">' + esc(r.full_name.split('/')[0]) + '/</span>' + esc(r.name) + '</a></div>' +
          '<p class="repo-desc">' + esc(r.description || '（暂无描述）') + '</p>' +
          (topics ? '<div class="topics">' + topics + '</div>' : '') +
          '<div class="repo-meta">' +
            '<span class="meta-item">' + STAR_ICON + fmtNum(r.stargazers_count) + '</span>' +
            '<span class="meta-item">' + FORK_ICON + fmtNum(r.forks_count) + '</span>' +
            '<span class="meta-item"><span class="lang-dot" style="background:' + esc(color) + '"></span>' + esc(r.language) + '</span>' +
          '</div>' +
          '<div class="updated">最近更新：' + fmtDate(r.updated_at) + '</div>' +
        '</article>';
      }).join('');
    }
    setStatus('共 ' + list.length + ' 个仓库' + (state.query || state.lang !== '__all__' ? '（已筛选）' : '') +
      (state.source === 'api' ? ' · 实时 API 数据' : ''));
  }

  el.search.addEventListener('input', function (e) { state.query = e.target.value; render(); });
  el.sort.addEventListener('change', function (e) { state.sort = e.target.value; render(); });
  el.filters.addEventListener('click', function (e) {
    var btn = e.target.closest('.filter-btn');
    if (!btn) return;
    state.lang = btn.getAttribute('data-lang');
    buildFilters();
    render();
  });

  loadData().then(function (res) {
    state.repos = res.repos;
    state.syncedAt = res.syncedAt;
    state.source = res.source;
    computeStats();
    buildFilters();
    render();
  }).catch(function (err) {
    el.grid.innerHTML = '';
    setStatus('数据加载失败：' + err.message + '。请检查网络或稍后重试。', true);
  });
})();

/* =========================================================
   sub2api (PatchTick) 文档脚本
   - 侧边栏折叠 / 滚动高亮
   - 全文搜索（基于段落抓取，无需依赖）
   - 代码块复制
   - 暗色主题切换
   - 移动端抽屉
   ========================================================= */
(function () {
  'use strict';

  /* ---------- 主题 ---------- */
  const themeBtn = document.getElementById('theme-toggle');
  const root = document.documentElement;
  const savedTheme = localStorage.getItem('s2a-theme');
  if (savedTheme) root.setAttribute('data-theme', savedTheme);
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const cur = root.getAttribute('data-theme') === 'dark' ? '' : 'dark';
      if (cur) root.setAttribute('data-theme', cur);
      else root.removeAttribute('data-theme');
      localStorage.setItem('s2a-theme', cur);
    });
  }

  /* ---------- 侧边栏抽屉（移动端） ---------- */
  const menuBtn = document.getElementById('menu-toggle');
  const sidebar = document.getElementById('sidebar');
  const backdrop = document.getElementById('backdrop');
  function closeDrawer() {
    sidebar.classList.remove('open');
    backdrop.classList.remove('open');
  }
  if (menuBtn) {
    menuBtn.addEventListener('click', () => {
      sidebar.classList.toggle('open');
      backdrop.classList.toggle('open');
    });
  }
  if (backdrop) backdrop.addEventListener('click', closeDrawer);

  /* ---------- 侧边栏分组折叠 ---------- */
  document.querySelectorAll('.sidebar .group > .toggle').forEach((btn) => {
    btn.addEventListener('click', () => {
      btn.parentElement.classList.toggle('collapsed');
    });
  });

  /* ---------- 锚点链接 ---------- */
  document.querySelectorAll('.content h2[id], .content h3[id], .content h4[id]').forEach((h) => {
    const a = document.createElement('a');
    a.className = 'anchor';
    a.href = '#' + h.id;
    a.textContent = '#';
    a.title = '链接到此处';
    h.appendChild(a);
  });

  /* ---------- 滚动高亮 ---------- */
  const navLinks = Array.from(document.querySelectorAll('.sidebar a.nav-link'));
  const linkMap = new Map();
  navLinks.forEach((a) => {
    const id = a.getAttribute('href').slice(1);
    if (id) linkMap.set(id, a);
  });
  const headings = Array.from(document.querySelectorAll('.content h2[id], .content h3[id]'));
  let activeId = null;
  function onScroll() {
    const top = window.scrollY + 100;
    let cur = headings[0] ? headings[0].id : null;
    for (const h of headings) {
      if (h.offsetTop <= top) cur = h.id;
      else break;
    }
    if (cur !== activeId) {
      if (activeId && linkMap.get(activeId)) linkMap.get(activeId).classList.remove('active');
      if (cur && linkMap.get(cur)) {
        linkMap.get(cur).classList.add('active');
        // 自动滚动侧边栏
        const el = linkMap.get(cur);
        const r = el.getBoundingClientRect();
        if (r.top < 80 || r.bottom > window.innerHeight - 40) {
          el.scrollIntoView({ block: 'center' });
        }
      }
      activeId = cur;
    }
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // 点击侧栏链接关闭抽屉
  navLinks.forEach((a) => a.addEventListener('click', closeDrawer));

  /* ---------- 代码块复制 ---------- */
  document.querySelectorAll('.code-block').forEach((block) => {
    const head = block.querySelector('.code-head');
    if (!head) return;
    const btn = head.querySelector('.copy-btn');
    if (!btn) return;
    btn.addEventListener('click', async () => {
      const code = block.querySelector('pre').innerText;
      try {
        await navigator.clipboard.writeText(code);
      } catch (e) {
        const ta = document.createElement('textarea');
        ta.value = code;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      btn.classList.add('copied');
      btn.textContent = '已复制';
      setTimeout(() => {
        btn.classList.remove('copied');
        btn.textContent = '复制';
      }, 1500);
    });
  });

  /* ---------- 极简语法高亮 ---------- */
  function highlight() {
    document.querySelectorAll('.code-block pre code').forEach((el) => {
      if (el.dataset.hl === '1') return;
      const lang = (el.dataset.lang || '').toLowerCase();
      let html = el.textContent;
      // HTML 转义
      html = html.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

      if (lang === 'bash' || lang === 'shell' || lang === 'sh') {
        html = html.replace(/(^|\n)(\s*#[^\n]*)/g, '$1<span class="tok-com">$2</span>');
        html = html.replace(/("([^"\\]|\\.)*"|'([^'\\]|\\.)*')/g, '<span class="tok-str">$1</span>');
        html = html.replace(/\b(sudo|curl|wget|docker|docker-compose|cd|mkdir|rm|chmod|chown|systemctl|nginx|apt|apt-get|yum|brew|git|bash|sh|export)\b/g,
          '<span class="tok-kw">$1</span>');
        html = html.replace(/(\s)(-{1,2}[a-zA-Z][\w-]*)/g, '$1<span class="tok-var">$2</span>');
      } else if (lang === 'yaml' || lang === 'yml') {
        html = html.replace(/(^|\n)(\s*#[^\n]*)/g, '$1<span class="tok-com">$2</span>');
        html = html.replace(/(^|\n)(\s*)([\w\-.]+)(\s*:)/g,
          '$1$2<span class="tok-fn">$3</span>$4');
        html = html.replace(/("([^"\\]|\\.)*"|'([^'\\]|\\.)*')/g, '<span class="tok-str">$1</span>');
        html = html.replace(/\b(true|false|null|~)\b/g, '<span class="tok-kw">$1</span>');
        html = html.replace(/\b(\d+(\.\d+)?)\b/g, '<span class="tok-num">$1</span>');
      } else if (lang === 'json') {
        html = html.replace(/("(?:[^"\\]|\\.)*")(\s*:)/g, '<span class="tok-fn">$1</span>$2');
        html = html.replace(/:\s*("(?:[^"\\]|\\.)*")/g, ': <span class="tok-str">$1</span>');
        html = html.replace(/\b(true|false|null)\b/g, '<span class="tok-kw">$1</span>');
        html = html.replace(/\b(-?\d+(\.\d+)?)\b/g, '<span class="tok-num">$1</span>');
      } else if (lang === 'js' || lang === 'javascript') {
        html = html.replace(/(\/\/[^\n]*)/g, '<span class="tok-com">$1</span>');
        html = html.replace(/("([^"\\]|\\.)*"|'([^'\\]|\\.)*'|`([^`\\]|\\.)*`)/g, '<span class="tok-str">$1</span>');
        html = html.replace(/\b(const|let|var|function|return|if|else|for|while|async|await|class|new|import|export|from|of|in)\b/g,
          '<span class="tok-kw">$1</span>');
        html = html.replace(/\b(\d+(\.\d+)?)\b/g, '<span class="tok-num">$1</span>');
      } else if (lang === 'python' || lang === 'py') {
        html = html.replace(/(#[^\n]*)/g, '<span class="tok-com">$1</span>');
        html = html.replace(/("([^"\\]|\\.)*"|'([^'\\]|\\.)*')/g, '<span class="tok-str">$1</span>');
        html = html.replace(/\b(def|class|import|from|return|if|elif|else|for|while|try|except|with|as|in|not|and|or|None|True|False|lambda|yield|pass|break|continue)\b/g,
          '<span class="tok-kw">$1</span>');
      } else if (lang === 'url') {
        html = html.replace(/(https?:\/\/)([^/\s?]+)([^\s?]*)(\?[^\s]*)?/g,
          '<span class="tok-kw">$1</span><span class="tok-fn">$2</span><span class="tok-str">$3</span><span class="tok-num">$4</span>');
      } else if (lang === 'ini' || lang === 'conf') {
        html = html.replace(/(^|\n)(\s*[#;][^\n]*)/g, '$1<span class="tok-com">$2</span>');
        html = html.replace(/(^|\n)(\s*\[[^\]\n]+\])/g, '$1<span class="tok-kw">$2</span>');
        html = html.replace(/(^|\n)(\s*)([\w\-.]+)(\s*=)/g,
          '$1$2<span class="tok-fn">$3</span>$4');
      }
      el.innerHTML = html;
      el.dataset.hl = '1';
    });
  }
  highlight();

  /* ---------- 全文搜索 ---------- */
  const searchInput = document.getElementById('search-input');
  const searchResults = document.getElementById('search-results');

  // 抓取所有可搜索条目
  const entries = [];
  document.querySelectorAll('.content h1, .content h2, .content h3, .content h4').forEach((h) => {
    const id = h.id || '';
    let crumb = '';
    if (h.tagName !== 'H1') {
      const top = h.closest('section');
      const sectionH2 = top ? top.querySelector('h2') : null;
      if (sectionH2 && sectionH2 !== h) crumb = sectionH2.textContent.replace('#', '').trim();
    }
    entries.push({
      id,
      title: h.textContent.replace('#', '').trim(),
      crumb,
      tag: h.tagName,
      text: h.textContent,
    });
  });
  // 段落级条目（用于全文匹配）
  document.querySelectorAll('.content p, .content li, .content td, details.faq summary').forEach((p) => {
    const txt = p.textContent.trim();
    if (txt.length < 6) return;
    // 找最近的 heading
    let h = p.previousElementSibling;
    let cur = p.parentElement;
    while (cur && cur !== document.body) {
      let sib = cur.previousElementSibling;
      while (sib) {
        if (/^H[1-4]$/.test(sib.tagName)) { h = sib; break; }
        sib = sib.previousElementSibling;
      }
      if (h && /^H[1-4]$/.test(h.tagName)) break;
      cur = cur.parentElement;
    }
    while (h && !/^H[1-4]$/.test(h.tagName)) h = h.previousElementSibling;
    if (!h) return;
    entries.push({
      id: h.id,
      title: h.textContent.replace('#', '').trim(),
      crumb: '',
      tag: 'P',
      text: txt,
    });
  });

  function escapeHtml(s) {
    return s.replace(/[&<>"']/g, (c) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[c]));
  }
  function highlightHit(text, q) {
    const i = text.toLowerCase().indexOf(q.toLowerCase());
    if (i < 0) return escapeHtml(text.slice(0, 120));
    const start = Math.max(0, i - 30);
    const end = Math.min(text.length, i + q.length + 80);
    const before = (start > 0 ? '…' : '') + escapeHtml(text.slice(start, i));
    const hit = '<mark>' + escapeHtml(text.slice(i, i + q.length)) + '</mark>';
    const after = escapeHtml(text.slice(i + q.length, end)) + (end < text.length ? '…' : '');
    return before + hit + after;
  }

  let activeIdx = -1;
  let lastResults = [];
  function runSearch(q) {
    q = q.trim();
    if (!q) {
      searchResults.classList.remove('open');
      searchResults.innerHTML = '';
      return;
    }
    const ql = q.toLowerCase();
    const seen = new Set();
    const list = [];
    for (const e of entries) {
      if (!e.text || !e.id) continue;
      const tl = e.text.toLowerCase();
      const ti = e.title.toLowerCase().indexOf(ql);
      const xi = tl.indexOf(ql);
      if (ti < 0 && xi < 0) continue;
      const key = e.id + '|' + (ti >= 0 ? 't' : 'x');
      if (seen.has(key) && e.tag === 'P') continue;
      seen.add(key);
      // 评分：标题命中 > 全文命中；标题层级越高越靠前
      const score = (ti >= 0 ? 100 : 0) + (e.tag === 'H1' ? 30 : e.tag === 'H2' ? 20 : e.tag === 'H3' ? 10 : 0) - xi * 0.01;
      list.push({ ...e, score });
    }
    list.sort((a, b) => b.score - a.score);
    const top = list.slice(0, 12);
    lastResults = top;
    activeIdx = top.length ? 0 : -1;
    if (!top.length) {
      searchResults.innerHTML = '<div class="search-empty">没有找到 "' + escapeHtml(q) + '" 的结果</div>';
    } else {
      searchResults.innerHTML = top.map((r, i) => `
        <a class="item${i === 0 ? ' active' : ''}" href="#${r.id}" data-idx="${i}">
          <div class="title">${highlightHit(r.title, q)}</div>
          ${r.crumb ? `<div class="crumb">${escapeHtml(r.crumb)}</div>` : ''}
          <div class="snippet">${highlightHit(r.text, q)}</div>
        </a>
      `).join('');
    }
    searchResults.classList.add('open');
  }
  if (searchInput) {
    let t = null;
    searchInput.addEventListener('input', () => {
      clearTimeout(t);
      t = setTimeout(() => runSearch(searchInput.value), 80);
    });
    searchInput.addEventListener('focus', () => {
      if (searchInput.value.trim()) runSearch(searchInput.value);
    });
    searchInput.addEventListener('keydown', (e) => {
      const items = searchResults.querySelectorAll('.item');
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (!items.length) return;
        activeIdx = (activeIdx + 1) % items.length;
        items.forEach((it, i) => it.classList.toggle('active', i === activeIdx));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (!items.length) return;
        activeIdx = (activeIdx - 1 + items.length) % items.length;
        items.forEach((it, i) => it.classList.toggle('active', i === activeIdx));
      } else if (e.key === 'Enter') {
        if (activeIdx >= 0 && items[activeIdx]) {
          e.preventDefault();
          items[activeIdx].click();
          searchResults.classList.remove('open');
          searchInput.blur();
        }
      } else if (e.key === 'Escape') {
        searchResults.classList.remove('open');
        searchInput.blur();
      }
    });
    document.addEventListener('click', (e) => {
      if (!searchResults.contains(e.target) && e.target !== searchInput) {
        searchResults.classList.remove('open');
      }
    });
    // / 或 Cmd/Ctrl+K 聚焦
    document.addEventListener('keydown', (e) => {
      if ((e.key === '/' && document.activeElement !== searchInput) ||
          ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) {
        e.preventDefault();
        searchInput.focus();
        searchInput.select();
      }
    });
  }
})();

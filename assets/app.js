// Ebook Cơ Học Lý Thuyết (Open Edition) — Pure Vanilla JS App
// 100% Offline (file://) & GitHub Pages Compatible — Zero Frameworks, Zero CDN
(function (global) {
  'use strict'

  const CATALOG = global.__EBOOK_CATALOG__ || { nav: [], sidebars: {}, pages: {} }
  const SEARCH_INDEX = global.__EBOOK_SEARCH_INDEX__ || []
  const REPO_URL = CATALOG.repoUrl || 'https://github.com/wwm100107-creator/ebook-co-ly-thuyet-open'

  const loadedScripts = new Set()
  let currentRoute = '/'
  let searchSelectedIdx = 0
  let currentSearchResults = []

  const ICONS = {
    book: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1-2.5-2.5Z"/><path d="M6 2v20"/></svg>',
    library: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m16 6 4 14"/><path d="M12 6v14"/><path d="M8 8v12"/><path d="M4 4v16"/></svg>',
    exercise: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15.5 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8.5L15.5 3Z"/><path d="M15 3v6h6"/><path d="m9 14 2 2 4-4"/></svg>',
    star: '<svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>',
    github: '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2z"/></svg>',
    sun: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>',
    moon: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>',
    chevron: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg>'
  }

  function escHtml(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
  }

  function foldVi(str) {
    return String(str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
  }

  // =========================================================
  // THEME (DARK / LIGHT)
  // =========================================================
  function applyTheme(theme) {
    const isDark = theme === 'dark'
    document.documentElement.classList.toggle('dark', isDark)
    try { localStorage.setItem('ebook_clt_open_theme', isDark ? 'dark' : 'light') } catch {}
    const btn = document.getElementById('theme-toggle-btn')
    if (btn) {
      btn.innerHTML = isDark ? ICONS.sun : ICONS.moon
      btn.title = isDark ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'
    }
  }

  function initTheme() {
    let saved = null
    try { saved = localStorage.getItem('ebook_clt_open_theme') } catch {}
    if (!saved) {
      saved = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
    }
    applyTheme(saved)
  }

  // =========================================================
  // ROUTING (HASH-BASED — 100% file:// & GitHub Pages READY)
  // =========================================================
  function parseHash() {
    let raw = window.location.hash || '#/'
    raw = raw.replace(/^#/, '')
    if (!raw) return { route: '/', anchor: '' }
    const hashIdx = raw.indexOf('#')
    let route = hashIdx >= 0 ? raw.slice(0, hashIdx) : raw
    const anchor = hashIdx >= 0 ? decodeURIComponent(raw.slice(hashIdx + 1)) : ''
    if (!route.startsWith('/')) route = '/' + route
    route = route.replace(/\.html$/, '')
    if (route !== '/' && !CATALOG.pages[route] && CATALOG.pages[route + '/']) {
      route = route + '/'
    }
    if (route !== '/' && !CATALOG.pages[route] && route.endsWith('/') && CATALOG.pages[route.slice(0, -1)]) {
      route = route.slice(0, -1)
    }
    return { route, anchor }
  }

  function navigateTo(route, anchor) {
    const target = '#' + route + (anchor ? '#' + encodeURIComponent(anchor) : '')
    if (window.location.hash === target) {
      handleRouteChange()
    } else {
      window.location.hash = target
    }
  }

  function loadPageData(route) {
    return new Promise((resolve, reject) => {
      global.__EBOOK_PAGES__ = global.__EBOOK_PAGES__ || {}
      if (global.__EBOOK_PAGES__[route]) {
        resolve(global.__EBOOK_PAGES__[route])
        return
      }
      const meta = CATALOG.pages[route]
      if (!meta) {
        reject(new Error('Route not found: ' + route))
        return
      }
      if (loadedScripts.has(meta.script)) {
        resolve(global.__EBOOK_PAGES__[route])
        return
      }
      const script = document.createElement('script')
      script.src = meta.script
      script.onload = () => {
        loadedScripts.add(meta.script)
        resolve(global.__EBOOK_PAGES__[route])
      }
      script.onerror = () => reject(new Error('Không thể tải nội dung trang: ' + meta.script))
      document.head.appendChild(script)
    })
  }

  function getSidebarGroupsForRoute(route) {
    const keys = Object.keys(CATALOG.sidebars || {}).sort((a, b) => b.length - a.length)
    for (const prefix of keys) {
      if (route === prefix || route.startsWith(prefix)) {
        return CATALOG.sidebars[prefix]
      }
    }
    return []
  }

  function getPrevNextForRoute(route) {
    const groups = getSidebarGroupsForRoute(route)
    if (!groups.length) return { prev: null, next: null }
    // Use first (primary) sidebar group for sequential reading order
    const items = (groups[0].items || []).filter(i => !i.icon)
    const idx = items.findIndex(i => i.route === route)
    if (idx === -1) return { prev: null, next: null }
    return {
      prev: idx > 0 ? items[idx - 1] : null,
      next: idx < items.length - 1 ? items[idx + 1] : null
    }
  }

  // =========================================================
  // RENDER NAVBAR & MOBILE DRAWER
  // =========================================================
  function renderNavbar() {
    const navContainer = document.getElementById('nav-links')
    if (!navContainer) return
    navContainer.innerHTML = CATALOG.nav.map(item => {
      if (item.items) {
        const isGroupActive = item.items.some(sub => currentRoute.startsWith(sub.route))
        return `
          <div class="nav-item">
            <button type="button" class="nav-link-btn${isGroupActive ? ' active' : ''}">
              <span>${escHtml(item.text)}</span>${ICONS.chevron}
            </button>
            <div class="nav-dropdown">
              ${item.items.map(sub =>
                `<a href="#${sub.route}" class="${currentRoute === sub.route || (sub.route !== '/' && currentRoute.startsWith(sub.route)) ? 'active' : ''}">${escHtml(sub.text)}</a>`
              ).join('')}
            </div>
          </div>
        `
      }
      const isAct = currentRoute === item.route
      return `<div class="nav-item"><a href="#${item.route}" class="nav-link-btn${isAct ? ' active' : ''}">${escHtml(item.text)}</a></div>`
    }).join('')
  }

  function renderMobileDrawer() {
    const drawer = document.getElementById('mobile-drawer')
    if (!drawer) return
    const sidebarGroups = currentRoute !== '/' ? getSidebarGroupsForRoute(currentRoute) : []

    let html = `
      <div style="display:flex;align-items:center;justify-content:space-between;padding-bottom:12px;margin-bottom:14px;border-bottom:1px solid var(--border);">
        <strong style="font-size:15px;">Điều hướng Giáo trình</strong>
        <button type="button" id="close-drawer-btn" class="theme-toggle-btn" title="Đóng menu">✕</button>
      </div>
    `

    if (sidebarGroups.length) {
      html += renderSidebarGroupsHtml(sidebarGroups)
      html += '<hr style="border:none;border-top:1px solid var(--border);margin:16px 0;" />'
    }

    html += '<div class="sidebar-group"><div class="sidebar-group-title">Mục chính</div><ul class="sidebar-list">'
    html += `<li><a href="#/" class="sidebar-link${currentRoute === '/' ? ' active' : ''}">Trang Chủ</a></li>`
    for (const item of CATALOG.nav) {
      if (item.items) {
        for (const sub of item.items) {
          html += `<li><a href="#${sub.route}" class="sidebar-link${currentRoute === sub.route ? ' active' : ''}">${escHtml(sub.text)}</a></li>`
        }
      } else if (item.route !== '/') {
        html += `<li><a href="#${item.route}" class="sidebar-link${currentRoute === item.route ? ' active' : ''}">${escHtml(item.text)}</a></li>`
      }
    }
    html += `<li><a href="${REPO_URL}" target="_blank" rel="noopener noreferrer" class="sidebar-link" style="color:#d97706;font-weight:700;">⭐ Ủng hộ Star trên GitHub</a></li>`
    html += '</ul></div>'

    drawer.innerHTML = html
    const closeBtn = document.getElementById('close-drawer-btn')
    if (closeBtn) closeBtn.addEventListener('click', closeMobileDrawer)
    drawer.querySelectorAll('a').forEach(a => a.addEventListener('click', closeMobileDrawer))
  }

  function openMobileDrawer() {
    renderMobileDrawer()
    document.getElementById('mobile-drawer-backdrop').classList.add('open')
    document.getElementById('mobile-drawer').classList.add('open')
  }

  function closeMobileDrawer() {
    document.getElementById('mobile-drawer-backdrop').classList.remove('open')
    document.getElementById('mobile-drawer').classList.remove('open')
  }

  function renderSidebarGroupsHtml(groups) {
    return groups.map(grp => `
      <div class="sidebar-group">
        <div class="sidebar-group-title">${escHtml(grp.text)}</div>
        <ul class="sidebar-list">
          ${grp.items.map(it => {
            const ic = it.icon && ICONS[it.icon] ? ICONS[it.icon] : ''
            const act = currentRoute === it.route ? ' active' : ''
            return `<li><a href="#${it.route}" class="sidebar-link${act}">${ic}<span>${escHtml(it.text)}</span></a></li>`
          }).join('')}
        </ul>
      </div>
    `).join('')
  }

  // =========================================================
  // RENDER HOMEPAGE (OPEN PUBLIC EDITION)
  // =========================================================
  function renderHomepage() {
    document.title = 'Cơ Học Lý Thuyết — Ebook Mở Miễn Phí (GS. TSKH. Đỗ Sanh)'
    const appEl = document.getElementById('app-root')
    appEl.innerHTML = `
      <main class="home-container">
        <section class="hero-section">
          <div class="hero-pill">
            <span>Mã nguồn mở giao diện (MIT) • Đọc trực tiếp Offline &amp; Online • Phi thương mại</span>
          </div>
          <h1 class="hero-title">CƠ HỌC LÝ THUYẾT</h1>
          <p class="hero-subtitle">Giáo Trình Cơ Học Toàn Diện &amp; Sách Bài Tập</p>
          <p class="hero-tagline">
            Số hóa nguyên bản bộ giáo trình kinh điển của <strong>GS. TSKH. ĐỖ SANH</strong> (Nhà Xuất Bản Bách Khoa Hà Nội) — đầy đủ 3 học phần Lý Thuyết, 3 tập Sách Bài Tập, 799 hình vẽ SVG sắc nét và công cụ Ghi chú dán trực tiếp trên trang sách.
          </p>
          <div class="hero-actions">
            <a href="#/tinh-hoc/" class="btn btn-brand">Quyển 1: Tĩnh Học</a>
            <a href="#/dong-hoc/" class="btn btn-alt">Quyển 2: Động Học</a>
            <a href="#/dong-luc-hoc/" class="btn btn-alt">Quyển 3: Động Lực Học</a>
            <a href="#/bai-tap/" class="btn btn-alt">Sách Bài Tập (19 Chương)</a>
            <a href="${REPO_URL}" target="_blank" rel="noopener noreferrer" class="btn btn-star">
              ${ICONS.star}<span>Ủng hộ 1 Star trên GitHub</span>
            </a>
          </div>
        </section>

        <section class="oss-star-banner" aria-label="Ủng hộ dự án mã nguồn mở">
          <div class="oss-star-text">
            <h3>${ICONS.star} Dự án Mã nguồn mở giao diện &amp; công cụ học tập phi thương mại</h3>
            <p>
              Mã nguồn giao diện web thuần HTML và công cụ Sticky Notes được mở nguồn (MIT) để mọi sinh viên dễ dàng đọc trực tuyến hoặc dùng offline không quảng cáo. Bản quyền nội dung giáo trình thuộc về <strong>GS. TSKH. Đỗ Sanh &amp; NXB Bách Khoa Hà Nội</strong> (khuyến khích mua sách chính hãng khi có điều kiện). Nếu công cụ này giúp ích cho bạn, hãy tặng dự án <strong>1 ngôi sao (⭐ Star) trên GitHub</strong> nhé!
            </p>
          </div>
          <div class="oss-star-actions">
            <a href="${REPO_URL}" target="_blank" rel="noopener noreferrer" class="btn btn-star">
              ${ICONS.github}<span>Vote Star ⭐ GitHub</span>
            </a>
            <a href="#/gioi-thieu" class="btn btn-alt">Về Giáo Trình</a>
          </div>
        </section>

        <h2 class="section-heading">Giáo Trình Lý Thuyết (Nguyên bản GS. TSKH. Đỗ Sanh)</h2>
        <div class="features-grid">
          <a href="#/tinh-hoc/" class="feature-card">
            <div class="feature-icon">
              <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
            </div>
            <h3>Phần 1: Tĩnh Học (Statics)</h3>
            <p>Nghiên cứu trạng thái cân bằng của vật rắn dưới tác dụng của các lực: Hệ tiên đề, Thu gọn hệ lực không gian, Điều kiện cân bằng, Ma sát trượt &amp; lăn, Xác định trọng tâm và 21 câu hỏi ôn tập.</p>
            <span class="feature-card-cta">Đọc Tĩnh Học →</span>
          </a>

          <a href="#/dong-hoc/" class="feature-card">
            <div class="feature-icon">
              <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="14" r="8"/><line x1="12" y1="2" x2="12" y2="6"/><line x1="12" y1="14" x2="15" y2="11"/></svg>
            </div>
            <h3>Phần 2: Động Học (Kinematics)</h3>
            <p>Khảo sát chuyển động về mặt hình học: Động học điểm (Descartes, Frenet, cực), Chuyển động cơ bản của vật rắn, Hợp chuyển động điểm (Coriolis) và Chuyển động song phẳng.</p>
            <span class="feature-card-cta">Đọc Động Học →</span>
          </a>

          <a href="#/dong-luc-hoc/" class="feature-card">
            <div class="feature-icon">
              <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1Z"/></svg>
            </div>
            <h3>Tập 2: Động Lực Học (Dynamics)</h3>
            <p>PTVP chuyển động, Các định lý tổng quát, Nguyên lý di chuyển khả dĩ, Nguyên lý Đalămbe, Phương trình Lagrange loại II, Lý thuyết va chạm và 29 câu hỏi ôn tập nguyên bản.</p>
            <span class="feature-card-cta">Đọc Động Lực Học →</span>
          </a>
        </div>

        <h2 class="section-heading">Tuyển Tập Sách Bài Tập &amp; Công Cụ Học Tập</h2>
        <div class="features-grid">
          <a href="#/bai-tap/tinh-hoc/" class="feature-card">
            <div class="feature-icon">${ICONS.exercise}</div>
            <h3>Bài Tập Tĩnh Học (5 Chương)</h3>
            <p>Cơ sở lý thuyết tóm tắt, hướng dẫn áp dụng, bài giải mẫu chi tiết và ngân hàng bài tập kèm 185 hình vẽ SVG: bài toán phẳng, hệ vật, không gian, ma sát và trọng tâm.</p>
            <span class="feature-card-cta">Mở Bài Tập Tĩnh Học →</span>
          </a>

          <a href="#/bai-tap/dong-hoc/" class="feature-card">
            <div class="feature-icon">${ICONS.exercise}</div>
            <h3>Bài Tập Động Học (6 Chương)</h3>
            <p>Đầy đủ 6 chương từ chuyển động điểm, quay quanh trục cố định, song phẳng, chuyển động cầu đến hợp chuyển động điểm &amp; vật rắn kèm 175 hình vẽ minh họa.</p>
            <span class="feature-card-cta">Mở Bài Tập Động Học →</span>
          </a>

          <a href="#/bai-tap/dong-luc-hoc/" class="feature-card">
            <div class="feature-icon">${ICONS.exercise}</div>
            <h3>Bài Tập Động Lực Học (8 Chương)</h3>
            <p>Trọn bộ Quyển 1 &amp; Quyển 2 với 227 hình vẽ gốc: PTVP chất điểm, Định lý tổng quát, Di chuyển khả dĩ, Đalămbe, Phương trình Lagrange, Vật rắn, Chuyển động tương đối &amp; Va chạm.</p>
            <span class="feature-card-cta">Mở Bài Tập Động Lực Học →</span>
          </a>

          <div class="feature-card">
            <div class="feature-icon">
              <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15.5 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8.5L15.5 3Z"/><path d="M15 3v6h6"/><line x1="12" y1="11" x2="12" y2="17"/><line x1="9" y1="14" x2="15" y2="14"/></svg>
            </div>
            <h3>Ghi Chú Dán Thông Minh (Sticky Notes)</h3>
            <p>Nhấn nút <strong>Dán Note</strong> góc dưới phải ở bất kỳ trang nào để tạo giấy nhớ riêng của bạn: gõ công thức nhanh (<code>/alpha</code>, <code>/vF</code>, <code>x^2</code>), vẽ sơ đồ lực tự nắn hình học, và tự động lưu cục bộ trên trình duyệt của bạn.</p>
          </div>

          <div class="feature-card">
            <div class="feature-icon">
              <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 15 3 6 4-13h11"/><path d="M14 9h7"/><path d="M14 15h7"/></svg>
            </div>
            <h3>Công Thức Toán &amp; 799 Hình Vẽ Vector</h3>
            <p>Toàn bộ ký hiệu vectơ, phương trình vi phân, tích phân và sơ đồ cơ cấu được dựng sẵn thành đồ họa vector SVG sắc nét ở mọi mức phóng to và hoạt động 100% không cần Internet.</p>
          </div>

          <div class="feature-card">
            <div class="feature-icon">
              <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            </div>
            <h3>Tìm Kiếm Toàn Văn &amp; Chế Độ Sáng / Tối</h3>
            <p>Nhấn <code>Ctrl + K</code> để tìm nhanh định lý, công thức và dạng bài tập trên toàn bộ 50 trang sách, hỗ trợ tìm không dấu tiếng Việt và chuyển đổi giao diện Sáng / Tối dịu mắt.</p>
          </div>
        </div>

        <section class="home-intro-box">
          <h2>Giới Thiệu Bộ Giáo Trình</h2>
          <p>
            Bộ giáo trình <strong>Cơ học lý thuyết</strong> của <strong>GS. TSKH. Đỗ Sanh</strong> do <strong>Nhà xuất bản Bách Khoa Hà Nội</strong> ấn hành là một trong những bộ tài liệu kinh điển và chuẩn mực nhất dành cho sinh viên, giảng viên và kỹ sư các khối ngành kỹ thuật tại Việt Nam.
          </p>
          <ol>
            <li><strong>TĨNH HỌC (Statics):</strong> Cung cấp nền tảng về hệ lực, phương pháp thu gọn hệ lực, thiết lập phương trình cân bằng cho hệ vật trong không gian, bài toán ma sát và trọng tâm.</li>
            <li><strong>ĐỘNG HỌC (Kinematics):</strong> Phương pháp khảo sát chuyển động hình học thuần túy của chất điểm và vật rắn, từ chuyển động quay quanh trục cố định đến chuyển động song phẳng và hợp chuyển động phức hợp.</li>
            <li><strong>ĐỘNG LỰC HỌC (Dynamics):</strong> Xây dựng các phương trình vi phân chuyển động, các định lý tổng quát về động lượng, mômen động lượng, động năng, cơ học giải tích với nguyên lý công ảo, nguyên lý Đalămbe, phương trình Lagrange loại 2 và bài toán va chạm.</li>
          </ol>
        </section>
      </main>
    `
  }

  // =========================================================
  // RENDER DOCUMENT PAGE
  // =========================================================
  async function renderDocPage(route, anchor) {
    const appEl = document.getElementById('app-root')
    const sidebarGroups = getSidebarGroupsForRoute(route)
    const { prev, next } = getPrevNextForRoute(route)

    appEl.innerHTML = `
      <div class="doc-shell">
        <aside class="doc-sidebar" aria-label="Mục lục giáo trình">
          ${renderSidebarGroupsHtml(sidebarGroups)}
        </aside>
        <main class="doc-main">
          <div class="loading-state">Đang tải nội dung chương...</div>
        </main>
        <aside class="doc-aside" aria-label="Mục lục trang"></aside>
      </div>
    `

    try {
      const page = await loadPageData(route)
      if (currentRoute !== route) return // user navigated away during load

      document.title = `${page.title} | Cơ Học Lý Thuyết`

      const mainEl = appEl.querySelector('.doc-main')
      const asideEl = appEl.querySelector('.doc-aside')

      const prevNextHtml = (prev || next) ? `
        <nav class="doc-prev-next" aria-label="Chuyển trang">
          ${prev ? `<a href="#${prev.route}" class="pager-link prev"><span class="pager-desc">← Trang trước</span><span class="pager-title">${escHtml(prev.text)}</span></a>` : '<div></div>'}
          ${next ? `<a href="#${next.route}" class="pager-link next"><span class="pager-desc">Trang sau →</span><span class="pager-title">${escHtml(next.text)}</span></a>` : ''}
        </nav>
      ` : ''

      mainEl.innerHTML = `
        <div class="doc-breadcrumb">
          <a href="#/">Trang Chủ</a>
          <span>/</span>
          <span>${escHtml(page.section)}</span>
        </div>
        <article class="vp-doc">${page.html}</article>
        ${prevNextHtml}
      `

      // Render Right Outline (Mục lục trang)
      const headings = page.headings || []
      if (headings.length > 0) {
        asideEl.innerHTML = `
          <div class="outline-title">Mục lục trang</div>
          <ul class="outline-list">
            ${headings.map(h =>
              `<li class="outline-item level-${h.level}"><a href="javascript:void(0)" data-scroll-id="${escHtml(h.id)}">${escHtml(h.text)}</a></li>`
            ).join('')}
          </ul>
        `
        asideEl.querySelectorAll('[data-scroll-id]').forEach(a => {
          a.addEventListener('click', (e) => {
            e.preventDefault()
            scrollToHeading(a.dataset.scrollId)
          })
        })
      } else {
        asideEl.innerHTML = ''
      }

      // Bind header anchor clicks inside article
      mainEl.querySelectorAll('.header-anchor[data-anchor]').forEach(a => {
        a.addEventListener('click', (e) => {
          e.preventDefault()
          scrollToHeading(a.dataset.anchor)
        })
      })

      // Bind figure zoom lightbox
      mainEl.querySelectorAll('.vp-doc img').forEach(img => {
        img.addEventListener('click', () => {
          const fig = img.closest('.figure-container, .figure-box')
          const cap = fig ? (fig.querySelector('.figure-caption')?.textContent || '') : (img.alt || '')
          openLightbox(img.src, cap)
        })
      })

      if (anchor) {
        setTimeout(() => scrollToHeading(anchor), 50)
      } else {
        window.scrollTo({ top: 0, behavior: 'instant' })
      }
    } catch (err) {
      const mainEl = appEl.querySelector('.doc-main')
      if (mainEl) {
        mainEl.innerHTML = `
          <div class="loading-state">
            <p><strong>Không tìm thấy trang này.</strong></p>
            <p style="margin-top:12px;"><a href="#/" class="btn btn-brand">Quay về Trang Chủ</a></p>
          </div>
        `
      }
    }
  }

  function scrollToHeading(id) {
    if (!id) return
    const target = document.getElementById(id)
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' })
      document.querySelectorAll('.outline-item a').forEach(a => {
        a.classList.toggle('active', a.dataset.scrollId === id)
      })
    }
  }

  // =========================================================
  // LIGHTBOX
  // =========================================================
  function openLightbox(src, caption) {
    const bd = document.getElementById('lightbox-backdrop')
    const img = document.getElementById('lightbox-img')
    const cap = document.getElementById('lightbox-caption')
    if (!bd || !img) return
    img.src = src
    cap.textContent = caption || ''
    cap.style.display = caption ? 'block' : 'none'
    bd.classList.add('open')
  }

  function closeLightbox() {
    const bd = document.getElementById('lightbox-backdrop')
    if (bd) bd.classList.remove('open')
  }

  // =========================================================
  // OFFLINE FULL-TEXT SEARCH MODAL
  // =========================================================
  function openSearchModal() {
    const bd = document.getElementById('search-backdrop')
    const inp = document.getElementById('search-modal-input')
    if (!bd || !inp) return
    bd.classList.add('open')
    inp.focus()
    inp.select()
    runSearch(inp.value)
  }

  function closeSearchModal() {
    const bd = document.getElementById('search-backdrop')
    if (bd) bd.classList.remove('open')
  }

  function buildSnippet(text, rawQuery) {
    if (!text) return ''
    const folded = foldVi(text)
    const tokens = foldVi(rawQuery).split(/\s+/).filter(Boolean)
    let pos = -1
    for (const tk of tokens) {
      const idx = folded.indexOf(tk)
      if (idx !== -1 && (pos === -1 || idx < pos)) pos = idx
    }
    const start = pos > 55 ? pos - 55 : 0
    const slice = (start > 0 ? '…' : '') + text.slice(start, start + 185) + (start + 185 < text.length ? '…' : '')
    let html = escHtml(slice)
    for (const rawTk of rawQuery.trim().split(/\s+/).filter(t => t.length >= 2)) {
      const safe = rawTk.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      try {
        html = html.replace(new RegExp(`(${safe})`, 'gi'), '<mark>$1</mark>')
      } catch {}
    }
    return html
  }

  function runSearch(query) {
    const resEl = document.getElementById('search-results')
    if (!resEl) return
    const q = (query || '').trim()
    if (!q) {
      currentSearchResults = []
      resEl.innerHTML = '<div class="search-empty">Nhập từ khóa (vd: <em>Poinsot</em>, <em>Coriolis</em>, <em>Lagrange</em>, <em>ma sát</em>, <em>trọng tâm</em>, <em>va chạm</em>...) để tìm trong toàn bộ 50 trang giáo trình &amp; bài tập.</div>'
      return
    }

    const qFold = foldVi(q)
    const tokens = qFold.split(/\s+/).filter(Boolean)
    const scored = []

    for (const item of SEARCH_INDEX) {
      const hFold = foldVi(item.heading)
      const tFold = foldVi(item.title)
      const bFold = foldVi(item.text)
      let ok = true
      let score = 0
      for (const tk of tokens) {
        const inH = hFold.includes(tk)
        const inT = tFold.includes(tk)
        const inB = bFold.includes(tk)
        if (!inH && !inT && !inB) { ok = false; break }
        if (inH) score += 12
        if (inT) score += 6
        if (inB) score += 2
      }
      if (ok) {
        if (hFold.includes(qFold)) score += 15
        scored.push({ item, score })
      }
    }

    scored.sort((a, b) => b.score - a.score)
    currentSearchResults = scored.slice(0, 24).map(s => s.item)
    searchSelectedIdx = 0

    if (!currentSearchResults.length) {
      resEl.innerHTML = `<div class="search-empty">Không tìm thấy kết quả phù hợp với "<strong>${escHtml(q)}</strong>".</div>`
      return
    }

    resEl.innerHTML = currentSearchResults.map((item, idx) => `
      <a href="javascript:void(0)" class="search-result-item${idx === 0 ? ' selected' : ''}" data-sr-idx="${idx}">
        <div class="sr-meta">${escHtml(item.section)} • ${escHtml(item.title)}</div>
        <div class="sr-heading">${escHtml(item.heading)}</div>
        <div class="sr-snippet">${buildSnippet(item.text, q)}</div>
      </a>
    `).join('')

    resEl.querySelectorAll('.search-result-item').forEach(el => {
      el.addEventListener('click', (e) => {
        e.preventDefault()
        const picked = currentSearchResults[Number(el.dataset.srIdx)]
        if (picked) {
          closeSearchModal()
          navigateTo(picked.route, picked.anchor)
        }
      })
    })
  }

  function updateSearchSelection() {
    const resEl = document.getElementById('search-results')
    if (!resEl) return
    resEl.querySelectorAll('.search-result-item').forEach((el, idx) => {
      el.classList.toggle('selected', idx === searchSelectedIdx)
      if (idx === searchSelectedIdx) el.scrollIntoView({ block: 'nearest' })
    })
  }

  // =========================================================
  // ROUTE LIFECYCLE & INIT
  // =========================================================
  function handleRouteChange() {
    const { route, anchor } = parseHash()
    currentRoute = route
    renderNavbar()
    if (route === '/') {
      renderHomepage()
      window.scrollTo({ top: 0, behavior: 'instant' })
    } else {
      renderDocPage(route, anchor)
    }
    if (global.EbookStickyNotes) {
      global.EbookStickyNotes.setRoute(route)
    }
  }

  function init() {
    initTheme()

    document.getElementById('theme-toggle-btn')?.addEventListener('click', () => {
      const next = document.documentElement.classList.contains('dark') ? 'light' : 'dark'
      applyTheme(next)
    })

    document.getElementById('mobile-menu-btn')?.addEventListener('click', openMobileDrawer)
    document.getElementById('mobile-drawer-backdrop')?.addEventListener('click', closeMobileDrawer)

    document.getElementById('nav-search-btn')?.addEventListener('click', openSearchModal)
    document.getElementById('search-backdrop')?.addEventListener('click', (e) => {
      if (e.target.id === 'search-backdrop') closeSearchModal()
    })
    document.getElementById('search-close-btn')?.addEventListener('click', closeSearchModal)

    const sInp = document.getElementById('search-modal-input')
    if (sInp) {
      sInp.addEventListener('input', () => runSearch(sInp.value))
      sInp.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') { closeSearchModal(); return }
        if (!currentSearchResults.length) return
        if (e.key === 'ArrowDown') {
          e.preventDefault()
          searchSelectedIdx = (searchSelectedIdx + 1) % currentSearchResults.length
          updateSearchSelection()
        } else if (e.key === 'ArrowUp') {
          e.preventDefault()
          searchSelectedIdx = (searchSelectedIdx - 1 + currentSearchResults.length) % currentSearchResults.length
          updateSearchSelection()
        } else if (e.key === 'Enter') {
          e.preventDefault()
          const picked = currentSearchResults[searchSelectedIdx]
          if (picked) {
            closeSearchModal()
            navigateTo(picked.route, picked.anchor)
          }
        }
      })
    }

    document.getElementById('lightbox-backdrop')?.addEventListener('click', (e) => {
      if (e.target.id === 'lightbox-backdrop') closeLightbox()
    })

    window.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        openSearchModal()
      } else if (e.key === 'Escape') {
        closeSearchModal()
        closeLightbox()
        closeMobileDrawer()
      }
    })

    window.addEventListener('hashchange', handleRouteChange)

    if (global.EbookStickyNotes) {
      global.EbookStickyNotes.init()
    }
    handleRouteChange()
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init)
  } else {
    init()
  }
})(window)

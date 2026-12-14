// Complete Vanilla JS Sticky Note System for Ebook Cơ Học Lý Thuyết (Open Edition)
// Zero preloaded personal notes — clean localStorage per page, 100% offline file:// & GitHub Pages ready
(function (global) {
  'use strict'

  const MathSym = global.EbookMathSymbols || {
    MATH_CATEGORIES: [],
    MATH_SYMBOLS: [],
    CHEATSHEET_RULES: [],
    extractTrailingSlashToken: () => null,
    getAutocompleteSuggestions: () => [],
    tryImmediateBraceTransform: () => null,
    tryExpandCommandAtCursor: () => null
  }

  const STORAGE_PREFIX = 'ebook_clt_open_notes_'

  const COLOR_THEMES = {
    yellow: { bg: '#fef9c3', header: '#fef08a', border: '#eab308', text: '#713f12' },
    green: { bg: '#dcfce7', header: '#bbf7d0', border: '#22c55e', text: '#14532d' },
    blue: { bg: '#e0f2fe', header: '#bae6fd', border: '#0ea5e9', text: '#0c4a6e' },
    purple: { bg: '#f3e8ff', header: '#e9d5ff', border: '#a855f7', text: '#581c87' },
    pink: { bg: '#ffe4e6', header: '#fecdd3', border: '#f43f5e', text: '#881337' },
    white: { bg: '#ffffff', header: '#f8fafc', border: '#cbd5e1', text: '#0f172a' }
  }

  const TEXT_COLORS = [
    { name: 'Đen mực', hex: '#0f172a' },
    { name: 'Đỏ', hex: '#dc2626' },
    { name: 'Xanh dương', hex: '#2563eb' },
    { name: 'Xanh lá', hex: '#15803d' },
    { name: 'Tím', hex: '#7c3aed' },
    { name: 'Cam đậm', hex: '#c2410c' }
  ]

  const TEXT_HIGHLIGHTS = [
    { name: 'Không tô nền', hex: 'transparent' },
    { name: 'Dạ quang vàng', hex: '#fde047' },
    { name: 'Dạ quang xanh lá', hex: '#86efac' },
    { name: 'Dạ quang xanh dương', hex: '#7dd3fc' },
    { name: 'Dạ quang hồng', hex: '#fda4af' }
  ]

  const FONT_SIZES = [14, 16, 18, 20, 24, 28]

  const BRUSH_COLORS = [
    { name: 'Đen', hex: '#1e293b' },
    { name: 'Đỏ', hex: '#dc2626' },
    { name: 'Xanh', hex: '#2563eb' },
    { name: 'Xanh lá', hex: '#16a34a' },
    { name: 'Cam', hex: '#d97706' }
  ]

  const BRUSH_SIZES = [
    { label: 'Mảnh', val: 2, isHigh: false },
    { label: 'Vừa', val: 4, isHigh: false },
    { label: 'Đậm', val: 7, isHigh: false },
    { label: 'Dạ quang', val: 18, isHigh: true }
  ]

  const DRAW_TOOLS = [
    { id: 'freehand', name: 'Bút tự do (Giữ chuột 0.4s cuối nét để tự nắn hình)', icon: '<path d="M3 17c3-6 6-6 9 0s6 6 9 0"/>' },
    { id: 'line', name: 'Đoạn thẳng (Hoặc giữ phím Shift khi vẽ)', icon: '<line x1="4" y1="20" x2="20" y2="4"/>' },
    { id: 'arrow', name: 'Mũi tên Vectơ lực (Hoặc giữ phím A / Alt khi vẽ)', icon: '<line x1="4" y1="20" x2="20" y2="4"/><polyline points="10 4 20 4 20 14"/>' },
    { id: 'circle', name: 'Hình tròn hoàn hảo (Hoặc giữ phím C khi vẽ)', icon: '<circle cx="12" cy="12" r="8"/>' },
    { id: 'square', name: 'Hình vuông hoàn hảo (Hoặc giữ phím V khi vẽ)', icon: '<rect x="4" y="4" width="16" height="16" rx="1.5"/>' },
    { id: 'rect', name: 'Hình chữ nhật (Hoặc giữ phím R khi vẽ)', icon: '<rect x="2.5" y="6" width="19" height="12" rx="1.5"/>' },
    { id: 'triangle', name: 'Hình tam giác cân / Gối tựa (Hoặc giữ phím T khi vẽ)', icon: '<polygon points="12 4 21 19 3 19"/>' },
    { id: 'eraser', name: 'Tẩy nét vẽ (Rê chuột để xóa từng phần)', icon: '<path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21"/><path d="M22 21H7"/>' }
  ]

  const SHAPE_NAMES_VI = {
    line: 'Đoạn thẳng chuẩn',
    arrow: 'Vectơ mũi tên',
    circle: 'Hình tròn hoàn hảo',
    square: 'Hình vuông hoàn hảo',
    rect: 'Hình chữ nhật chuẩn',
    triangle: 'Tam giác cân chuẩn'
  }

  function escHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
  }

  function convertVecArrowHtml(str) {
    if (!str || !str.includes('\u20d7')) return str
    return str.replace(/([A-Za-z0-9\u0391-\u03C9']+[\u0307\u0308]?)\u20d7/g, '<span class="m-vec">$1</span>')
  }

  function plainTextToHtml(txt) {
    if (!txt) return ''
    return txt
      .split('\n')
      .map(line => `<div>${convertVecArrowHtml(escHtml(line)) || '<br>'}</div>`)
      .join('')
  }

  function getCollapsedTitle(note) {
    if (note.title && String(note.title).trim()) return String(note.title).trim()
    const raw = (note.text || '').trim()
    if (!raw) return note.drawData ? 'Hình vẽ minh họa' : 'Ghi chú (đã cuộn rèm)'
    const lines = raw.split(/\r?\n/).map(l => l.trim()).filter(Boolean)
    const preferred = lines.find(l => !/^HÌNH\b/i.test(l)) || lines[0] || ''
    const clean = preferred.replace(/^[\-\*•]+\s*/, '').replace(/\s+/g, ' ').trim()
    if (!clean) return note.drawData ? 'Hình vẽ minh họa' : 'Ghi chú (đã cuộn rèm)'
    return clean.length > 36 ? clean.slice(0, 34) + '…' : clean
  }

  function sanitizeNote(n) {
    return {
      ...n,
      width: Math.max(260, Number(n.width) || 340),
      height: Math.max(200, Number(n.height) || 340),
      fontSize: Number(n.fontSize) || 18,
      textColor: n.textColor || '#0f172a',
      colorTheme: COLOR_THEMES[n.colorTheme] ? n.colorTheme : 'yellow',
      mode: n.mode === 'draw' ? 'draw' : 'text',
      drawTool: n.drawTool || 'freehand',
      autoShape: n.autoShape !== undefined ? !!n.autoShape : true,
      brushColor: n.brushColor || '#dc2626',
      brushSize: Number(n.brushSize) || 4,
      isHighlighter: !!n.isHighlighter,
      isCollapsed: !!n.isCollapsed,
      title: n.title ? String(n.title) : undefined,
      text: n.text || '',
      html: n.html !== undefined ? n.html : undefined,
      labels: Array.isArray(n.labels) ? n.labels : [],
      drawRegions: Array.isArray(n.drawRegions) ? n.drawRegions : [],
      drawData: n.drawData || null,
      zIndex: Number(n.zIndex) || 1000
    }
  }

  // Manager State
  let currentRoute = '/'
  let notes = []
  let activeNoteId = null
  let isVisible = true
  let topZIndex = 1000
  let showMathPanel = false
  let activeMathCat = 'all'
  let mathSearchQuery = ''
  let showDrawGuide = false
  let showColorPopover = false
  let activeTextColor = '#0f172a'
  const formatState = {
    bold: false, italic: false, underline: false, strikeThrough: false,
    subscript: false, superscript: false, justifyCenter: false,
    justifyRight: false, insertUnorderedList: false
  }

  // DOM References
  let rootEl = null
  let layerEl = null
  let dockPanelEl = null
  let popoverContainerEl = null
  const cardInstances = new Map() // noteId -> controller

  function getActiveNote() {
    if (!notes.length) return null
    return notes.find(n => n.id === activeNoteId) || notes[notes.length - 1]
  }

  function storageKeyFor(route) {
    const clean = (route || '/').replace(/\/+$/, '') || 'root'
    return STORAGE_PREFIX + clean
  }

  function saveNotes() {
    try {
      localStorage.setItem(storageKeyFor(currentRoute), JSON.stringify(notes))
    } catch (err) {
      console.warn('Không thể lưu ghi chú vào localStorage:', err)
    }
  }

  function loadNotes() {
    destroyAllCards()
    try {
      const raw = localStorage.getItem(storageKeyFor(currentRoute))
      const parsed = raw ? JSON.parse(raw) : []
      notes = Array.isArray(parsed) ? parsed.filter(n => n && n.id).map(sanitizeNote) : []
      if (notes.length > 0) {
        topZIndex = notes.reduce((m, n) => Math.max(m, n.zIndex || 1000), 1000) + 1
        activeNoteId = notes[notes.length - 1].id
      } else {
        activeNoteId = null
      }
    } catch (err) {
      notes = []
      activeNoteId = null
    }
    renderAllCards()
    renderDock()
    renderPopovers()
  }

  function destroyAllCards() {
    for (const ctrl of cardInstances.values()) {
      ctrl.destroy()
    }
    cardInstances.clear()
    if (layerEl) layerEl.innerHTML = ''
  }

  function addNote() {
    const scrollY = window.scrollY || window.pageYOffset || document.documentElement.scrollTop || 0
    const winW = window.innerWidth || 1024
    const noteWidth = Math.max(300, Math.min(360, winW - 40))
    const noteHeight = 340
    const noteX = Math.max(20, Math.min(winW - noteWidth - 40, Math.round((winW - noteWidth) / 2)))
    const noteY = Math.round(scrollY + 100)

    const newNote = sanitizeNote({
      id: 'note_' + Date.now() + '_' + Math.random().toString(36).slice(2, 7),
      x: noteX,
      y: noteY,
      width: noteWidth,
      height: noteHeight,
      text: '',
      html: '',
      fontSize: 18,
      textColor: '#0f172a',
      colorTheme: 'yellow',
      mode: 'text',
      drawTool: 'freehand',
      autoShape: true,
      brushColor: '#dc2626',
      brushSize: 4,
      isHighlighter: false,
      isCollapsed: false,
      labels: [],
      drawRegions: [],
      drawData: null,
      zIndex: ++topZIndex,
      createdAt: Date.now()
    })

    notes.push(newNote)
    activeNoteId = newNote.id
    isVisible = true
    saveNotes()

    const ctrl = createNoteCard(newNote)
    cardInstances.set(newNote.id, ctrl)
    layerEl.appendChild(ctrl.el)
    updateAllCardActiveStates()
    updateLayerVisibility()
    renderDock()
    renderPopovers()
    setTimeout(() => ctrl.focusTextarea(), 30)
  }

  function deleteNote(noteId) {
    const ctrl = cardInstances.get(noteId)
    if (ctrl) {
      ctrl.destroy()
      ctrl.el.remove()
      cardInstances.delete(noteId)
    }
    notes = notes.filter(n => n.id !== noteId)
    if (activeNoteId === noteId) {
      activeNoteId = notes.length ? notes[notes.length - 1].id : null
    }
    if (notes.length === 0) {
      showMathPanel = false
      showColorPopover = false
      showDrawGuide = false
    }
    saveNotes()
    updateAllCardActiveStates()
    renderDock()
    renderPopovers()
  }

  function selectAndBringToFront(noteId) {
    const target = notes.find(n => n.id === noteId)
    if (!target) return
    const prevActive = activeNoteId
    activeNoteId = noteId
    if ((target.zIndex || 1000) < topZIndex) {
      target.zIndex = ++topZIndex
      const ctrl = cardInstances.get(noteId)
      if (ctrl) ctrl.el.style.zIndex = String(target.zIndex)
      saveNotes()
    }
    if (prevActive !== activeNoteId) {
      updateAllCardActiveStates()
      renderDock()
    }
  }

  function updateAllCardActiveStates() {
    const active = getActiveNote()
    for (const [id, ctrl] of cardInstances.entries()) {
      ctrl.setActive(!!(active && active.id === id))
    }
  }

  function updateLayerVisibility() {
    if (!layerEl) return
    layerEl.classList.toggle('is-hidden', !isVisible)
  }

  // =========================================================
  // NOTE CARD CONTROLLER (100% feature parity with StickyNoteItem.vue)
  // =========================================================
  function createNoteCard(note) {
    let isActive = !!(getActiveNote() && getActiveNote().id === note.id)
    let isDragging = false
    let isResizing = false
    let dragStart = { mouseX: 0, mouseY: 0, noteX: 0, noteY: 0 }
    let resizeStart = { mouseX: 0, mouseY: 0, width: 0, height: 0 }
    let headerDragMoved = false
    let headerWasCollapsed = false

    let ctx = null
    let savedRange = null
    let isDrawing = false
    let strokeHistory = []
    let redoHistory = []
    let strokePoints = []
    let snapshotBeforeStroke = null
    let holdSnapTimer = null
    let activeSnappedShape = null
    let snapBoundingBox = null
    let snapToastTimer = null

    let activeLabelId = null
    let draggingLabelId = null
    let labelDragStart = { mouseX: 0, mouseY: 0, labelX: 0, labelY: 0 }
    const lastWorkspaceMouse = { x: 120, y: 90, inside: false }
    const pressedKeys = { shift: false, alt: false, c: false, v: false, r: false, t: false, a: false, l: false }

    let suggestions = []
    let selectedSuggestionIdx = 0
    let currentSlashInfo = null

    // Build DOM
    const card = document.createElement('div')
    card.className = 'sticky-note-card'
    card.dataset.noteId = note.id

    // Header
    const headerEl = document.createElement('div')
    headerEl.className = 'note-header'

    const headerLeft = document.createElement('div')
    headerLeft.className = 'header-left'
    headerLeft.innerHTML =
      '<svg class="header-icon grip-icon" viewBox="0 0 10 16" width="9" height="15" fill="currentColor" title="Giữ chuột để di chuyển">' +
        '<circle cx="2.5" cy="3" r="1.3"/><circle cx="7.5" cy="3" r="1.3"/>' +
        '<circle cx="2.5" cy="8" r="1.3"/><circle cx="7.5" cy="8" r="1.3"/>' +
        '<circle cx="2.5" cy="13" r="1.3"/><circle cx="7.5" cy="13" r="1.3"/>' +
      '</svg>' +
      '<svg class="header-icon pin-icon" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
        '<line x1="12" y1="17" x2="12" y2="22"/>' +
        '<path d="M5 17h14v-2l-2-2V5h1V3H6v2h1v8l-2 2v2Z"/>' +
      '</svg>'

    const titleSpan = document.createElement('span')
    headerLeft.appendChild(titleSpan)

    const headerActions = document.createElement('div')
    headerActions.className = 'header-actions'

    const btnAddLabel = document.createElement('button')
    btnAddLabel.type = 'button'
    btnAddLabel.className = 'btn-icon btn-add-label'
    btnAddLabel.title = 'Thêm hộp Text nhập tọa độ điểm / ký hiệu trên hình (Ctrl + T hoặc Nhấp đúp lên hình)'
    btnAddLabel.innerHTML =
      '<svg class="btn-svg" viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' +
        '<polyline points="4 7 4 4 20 4 20 7"/><line x1="9" y1="20" x2="15" y2="20"/><line x1="12" y1="4" x2="12" y2="20"/>' +
      '</svg><span>+Điểm</span>'
    btnAddLabel.addEventListener('click', (e) => {
      e.stopPropagation()
      addPointLabelBox()
    })

    const btnCollapse = document.createElement('button')
    btnCollapse.type = 'button'
    btnCollapse.className = 'btn-icon btn-collapse'
    btnCollapse.addEventListener('click', (e) => {
      e.stopPropagation()
      toggleCollapse()
    })

    const btnDelete = document.createElement('button')
    btnDelete.type = 'button'
    btnDelete.className = 'btn-icon btn-delete'
    btnDelete.title = 'Xóa tờ note này'
    btnDelete.innerHTML =
      '<svg class="btn-svg" viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">' +
        '<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>' +
      '</svg>'
    btnDelete.addEventListener('click', (e) => {
      e.stopPropagation()
      deleteNote(note.id)
    })

    headerActions.append(btnAddLabel, btnCollapse, btnDelete)
    headerEl.append(headerLeft, headerActions)

    // Curtain Wrapper
    const curtainEl = document.createElement('div')
    curtainEl.className = 'note-curtain-wrapper'

    const workspaceEl = document.createElement('div')
    workspaceEl.className = 'note-workspace'

    const zonesContainer = document.createElement('div')
    zonesContainer.className = 'occupied-zones-wrap'

    const editorEl = document.createElement('div')
    editorEl.className = 'note-rich-editor'

    const canvasEl = document.createElement('canvas')
    canvasEl.className = 'note-canvas'

    const labelsContainer = document.createElement('div')
    labelsContainer.className = 'point-labels-wrap'

    workspaceEl.append(zonesContainer, editorEl, canvasEl, labelsContainer)

    // Autocomplete popup
    const acPopupEl = document.createElement('div')
    acPopupEl.className = 'math-autocomplete-popup'
    acPopupEl.style.display = 'none'

    // Snap toast overlay
    const snapOverlayEl = document.createElement('div')
    snapOverlayEl.className = 'snap-badge-overlay'
    snapOverlayEl.style.display = 'none'

    // Resize handle
    const resizeHandleEl = document.createElement('div')
    resizeHandleEl.className = 'note-resize-handle'
    resizeHandleEl.title = 'Kéo góc này để mở rộng hoặc thu nhỏ kích thước tờ note'
    resizeHandleEl.innerHTML =
      '<svg viewBox="0 0 10 10" width="10" height="10">' +
        '<path d="M9 1 L1 9 M9 5 L5 9 M9 9 L9 9" stroke="#64748b" stroke-width="1.8" stroke-linecap="round" />' +
      '</svg>'

    curtainEl.append(workspaceEl, acPopupEl, snapOverlayEl, resizeHandleEl)
    card.append(headerEl, curtainEl)

    // Helpers for positioning & styling
    function getEffectiveWidth() {
      return note.isCollapsed ? 268 : (note.width || 340)
    }

    function getEffectiveLeft() {
      const vw = window.innerWidth || 1440
      const maxLeft = Math.max(12, vw - getEffectiveWidth() - 14)
      return Math.max(10, Math.min(Number(note.x) || 20, maxLeft))
    }

    function applyCardVisuals() {
      const th = COLOR_THEMES[note.colorTheme || 'yellow'] || COLOR_THEMES.yellow
      card.style.left = getEffectiveLeft() + 'px'
      card.style.top = (Number(note.y) || 80) + 'px'
      card.style.width = getEffectiveWidth() + 'px'
      card.style.height = note.isCollapsed ? 'auto' : (note.height || 340) + 'px'
      card.style.zIndex = String(note.zIndex || 1000)
      card.style.setProperty('--note-bg', th.bg)
      card.style.setProperty('--note-header', th.header)
      card.style.setProperty('--note-border', th.border)
      card.style.setProperty('--note-text', th.text)

      card.classList.toggle('is-collapsed', !!note.isCollapsed)
      card.classList.toggle('is-dragging', isDragging)
      card.classList.toggle('is-active', isActive)
      headerEl.classList.toggle('is-collapsed-bar', !!note.isCollapsed)
      curtainEl.classList.toggle('curtain-rolled-up', !!note.isCollapsed)

      if (note.isCollapsed) {
        const preview = getCollapsedTitle(note)
        titleSpan.className = 'note-title-preview'
        titleSpan.textContent = preview
        titleSpan.title = preview
        btnAddLabel.style.display = 'none'
        btnCollapse.title = 'Kéo rèm xuống (Mở lại để viết/vẽ)'
        btnCollapse.innerHTML =
          '<svg class="btn-svg" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="6 9 12 15 18 9"/></svg><span>Mở rèm</span>'
      } else {
        titleSpan.className = 'note-title'
        titleSpan.textContent = 'GHI CHÚ'
        titleSpan.title = ''
        btnAddLabel.style.display = 'flex'
        btnCollapse.title = 'Kéo rèm lên (Thu gọn lại thành 1 thanh)'
        btnCollapse.innerHTML =
          '<svg class="btn-svg" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="18 15 12 9 6 15"/></svg><span>Kéo rèm</span>'
      }

      const isDraw = note.mode === 'draw'
      workspaceEl.classList.toggle('drawing-active', isDraw)
      editorEl.classList.toggle('is-disabled', isDraw)
      editorEl.contentEditable = isDraw ? 'false' : 'true'
      editorEl.style.fontSize = (note.fontSize || 18) + 'px'
      editorEl.style.color = note.textColor || '#0f172a'
      canvasEl.classList.toggle('is-interactive', isDraw)

      renderOccupiedZones()
    }

    function renderOccupiedZones() {
      zonesContainer.innerHTML = ''
      const regions = note.drawRegions || []
      for (const reg of regions) {
        const div = document.createElement('div')
        div.className = 'occupied-drawing-zone' + (note.mode === 'draw' ? ' in-draw-mode' : '')
        div.style.left = reg.x + 'px'
        div.style.top = reg.y + 'px'
        div.style.width = reg.w + 'px'
        div.style.height = reg.h + 'px'
        div.addEventListener('dblclick', (e) => {
          e.stopPropagation()
          onCanvasDblClick(e)
        })
        zonesContainer.appendChild(div)
      }
    }

    // === EDITOR SYNC & SELECTION ===
    function syncEditorFromNote() {
      const rawHtml = note.html !== undefined && note.html !== null
        ? note.html
        : plainTextToHtml(note.text || '')
      const targetHtml = convertVecArrowHtml(rawHtml)
      if (editorEl.innerHTML !== targetHtml) {
        editorEl.innerHTML = targetHtml
      }
      requestAnimationFrame(() => applyDrawingObstacleAvoidance())
    }

    function saveSelection() {
      const sel = window.getSelection()
      if (sel && sel.rangeCount > 0) {
        const r = sel.getRangeAt(0)
        if (editorEl.contains(r.commonAncestorContainer)) {
          savedRange = r.cloneRange()
        }
      }
    }

    function restoreSelection() {
      editorEl.focus()
      if (savedRange) {
        try {
          const sel = window.getSelection()
          sel.removeAllRanges()
          sel.addRange(savedRange)
        } catch {
          // ignore
        }
      }
    }

    function checkFormatState() {
      saveSelection()
      try {
        formatState.bold = document.queryCommandState('bold')
        formatState.italic = document.queryCommandState('italic')
        formatState.underline = document.queryCommandState('underline')
        formatState.strikeThrough = document.queryCommandState('strikeThrough')
        formatState.subscript = document.queryCommandState('subscript')
        formatState.superscript = document.queryCommandState('superscript')
        formatState.justifyCenter = document.queryCommandState('justifyCenter')
        formatState.justifyRight = document.queryCommandState('justifyRight')
        formatState.insertUnorderedList = document.queryCommandState('insertUnorderedList')
        updateDockFormatButtons()
      } catch {
        // ignore
      }
    }

    function execFormat(cmd, val) {
      restoreSelection()
      try {
        document.execCommand('styleWithCSS', false, true)
        document.execCommand(cmd, false, val === undefined ? null : val)
      } catch {
        try { document.execCommand(cmd, false, val === undefined ? null : val) } catch {}
      }
      saveSelection()
      syncNoteFromEditor()
      checkFormatState()
    }

    function syncNoteFromEditor() {
      applyDrawingObstacleAvoidance()
      note.html = editorEl.innerHTML
      note.text = editorEl.innerText || editorEl.textContent || ''
      saveNotes()
    }

    // === OCCUPIED DRAWING SPACE & OBSTACLE AVOIDANCE ===
    function computeCanvasOccupiedBoxes() {
      if (!canvasEl || !ctx || canvasEl.width === 0 || canvasEl.height === 0) {
        note.drawRegions = []
        renderOccupiedZones()
        return
      }
      const dpr = window.devicePixelRatio || 1
      const wPx = canvasEl.width
      const hPx = canvasEl.height
      const logicalW = Math.round(wPx / dpr)
      const logicalH = Math.round(hPx / dpr)
      let imgData = null
      try {
        imgData = ctx.getImageData(0, 0, wPx, hPx).data
      } catch {
        return
      }
      const cellSize = 14
      const cols = Math.ceil(logicalW / cellSize)
      const rows = Math.ceil(logicalH / cellSize)
      const grid = new Uint8Array(cols * rows)
      const stepPx = Math.max(1, Math.floor(dpr * 2))
      for (let py = 0; py < hPx; py += stepPx) {
        const gy = Math.min(rows - 1, Math.floor((py / dpr) / cellSize))
        const rowOffset = py * wPx * 4
        for (let px = 0; px < wPx; px += stepPx) {
          if (imgData[rowOffset + px * 4 + 3] > 28) {
            const gx = Math.min(cols - 1, Math.floor((px / dpr) / cellSize))
            grid[gy * cols + gx] = 1
          }
        }
      }
      const visited = new Uint8Array(cols * rows)
      const rawBoxes = []
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const idx = r * cols + c
          if (grid[idx] && !visited[idx]) {
            let minC = c, maxC = c, minR = r, maxR = r
            const queue = [idx]
            visited[idx] = 1
            while (queue.length > 0) {
              const cur = queue.pop()
              const cr = Math.floor(cur / cols)
              const cc = cur % cols
              if (cc < minC) minC = cc
              if (cc > maxC) maxC = cc
              if (cr < minR) minR = cr
              if (cr > maxR) maxR = cr
              for (let dr = -2; dr <= 2; dr++) {
                for (let dc = -2; dc <= 2; dc++) {
                  const nr = cr + dr
                  const nc = cc + dc
                  if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) {
                    const nIdx = nr * cols + nc
                    if (grid[nIdx] && !visited[nIdx]) {
                      visited[nIdx] = 1
                      queue.push(nIdx)
                    }
                  }
                }
              }
            }
            const bx = Math.max(0, minC * cellSize - 4)
            const by = Math.max(0, minR * cellSize - 4)
            const bw = Math.min(logicalW - bx, (maxC - minC + 1) * cellSize + 8)
            const bh = Math.min(logicalH - by, (maxR - minR + 1) * cellSize + 8)
            if (bw >= 12 && bh >= 12) rawBoxes.push({ x: bx, y: by, w: bw, h: bh })
          }
        }
      }
      rawBoxes.sort((a, b) => a.y - b.y)
      note.drawRegions = rawBoxes
      renderOccupiedZones()
      applyDrawingObstacleAvoidance()
    }

    function setCaretInTextNode(node, offset) {
      const sel = window.getSelection()
      const range = document.createRange()
      const safeOffset = Math.max(0, Math.min(offset, (node.nodeValue || '').length))
      range.setStart(node, safeOffset)
      range.collapse(true)
      sel.removeAllRanges()
      sel.addRange(range)
      savedRange = range.cloneRange()
    }

    function ensureEditorBlockChildren() {
      const childNodes = Array.from(editorEl.childNodes)
      for (const node of childNodes) {
        if (node.nodeType === Node.TEXT_NODE && (node.nodeValue || '').trim().length > 0) {
          const sel = window.getSelection()
          const isAnchor = sel && sel.anchorNode === node
          const savedOffset = isAnchor ? sel.anchorOffset : 0
          const wrapper = document.createElement('div')
          editorEl.insertBefore(wrapper, node)
          wrapper.appendChild(node)
          if (isAnchor) setCaretInTextNode(node, savedOffset)
        }
      }
    }

    function applyDrawingObstacleAvoidance() {
      const regions = note.drawRegions || []
      ensureEditorBlockChildren()
      const blocks = Array.from(editorEl.children).filter(
        ch => ch.tagName === 'DIV' || ch.tagName === 'P' || ch.tagName === 'UL' || ch.tagName === 'OL'
      )
      if (blocks.length === 0 && regions.length > 0 && document.activeElement === editorEl) {
        const firstDiv = document.createElement('div')
        firstDiv.innerHTML = '<br>'
        editorEl.appendChild(firstDiv)
        blocks.push(firstDiv)
      }
      for (const b of blocks) {
        b.style.marginTop = ''
        b.style.paddingLeft = ''
        b.style.paddingRight = ''
      }
      if (regions.length === 0 || blocks.length === 0) return

      const wsWidth = (note.width || 340) - 4
      const MIN_TEXT_COL = 120
      const totalLen = (note.text || '').trim().length

      for (let idx = 0; idx < blocks.length; idx++) {
        const b = blocks[idx]
        const rawTxt = (b.innerText || b.textContent || '').trim()
        if ((idx === 0 && /^HÌNH\b/i.test(rawTxt) && rawTxt.length < 90) || (!!note.drawData && blocks.length <= 2 && totalLen < 90)) {
          continue
        }
        let bTop = b.offsetTop
        let bHeight = Math.max(24, b.offsetHeight)
        let bBottom = bTop + bHeight

        for (const reg of regions) {
          const rTop = reg.y - 4
          const rBottom = reg.y + reg.h + 4
          if (bBottom > rTop && bTop < rBottom) {
            const leftSpace = reg.x - 18
            const rightSpace = (wsWidth - 18) - (reg.x + reg.w)
            const curPadL = parseInt(b.style.paddingLeft || '0', 10)
            const curPadR = parseInt(b.style.paddingRight || '0', 10)
            let didSideWrap = false
            if (leftSpace >= MIN_TEXT_COL && leftSpace >= rightSpace) {
              const padR = Math.max(0, Math.ceil(wsWidth - reg.x + 10))
              const nextPadR = Math.max(curPadR, padR)
              if (wsWidth - curPadL - nextPadR - 16 >= MIN_TEXT_COL) {
                if (nextPadR > curPadR) {
                  b.style.paddingRight = nextPadR + 'px'
                  bHeight = Math.max(24, b.offsetHeight)
                  bBottom = bTop + bHeight
                }
                didSideWrap = true
              }
            } else if (rightSpace >= MIN_TEXT_COL) {
              const padL = Math.max(0, Math.ceil(reg.x + reg.w + 10))
              const nextPadL = Math.max(curPadL, padL)
              if (wsWidth - nextPadL - curPadR - 16 >= MIN_TEXT_COL) {
                if (nextPadL > curPadL) {
                  b.style.paddingLeft = nextPadL + 'px'
                  bHeight = Math.max(24, b.offsetHeight)
                  bBottom = bTop + bHeight
                }
                didSideWrap = true
              }
            }
            if (!didSideWrap) {
              const pushDown = Math.ceil(rBottom - bTop + 6)
              if (pushDown > 0) {
                const curMargin = parseInt(b.style.marginTop || '0', 10)
                b.style.marginTop = (curMargin + pushDown) + 'px'
                bTop = b.offsetTop
                bHeight = Math.max(24, b.offsetHeight)
                bBottom = bTop + bHeight
              }
            }
          }
        }
      }
    }

    // === AUTOCOMPLETE POPUP ===
    function renderAutocompletePopup() {
      if (!suggestions.length) {
        acPopupEl.style.display = 'none'
        acPopupEl.innerHTML = ''
        return
      }
      acPopupEl.style.display = 'flex'
      acPopupEl.innerHTML =
        '<div class="math-ac-header"><span>Gợi ý lệnh Toán - Cơ học (Nhấn Tab hoặc Click để chọn)</span></div>' +
        suggestions.map((item, idx) =>
          `<button type="button" class="math-ac-item${idx === selectedSuggestionIdx ? ' active' : ''}" data-ac-idx="${idx}">` +
            `<span class="math-ac-sym">${escHtml(item.symbol)}</span>` +
            `<code class="math-ac-cmd">${escHtml(item.cmd)}</code>` +
            `<span class="math-ac-lbl">${escHtml(item.label)}</span>` +
          `</button>`
        ).join('')

      acPopupEl.querySelectorAll('.math-ac-item').forEach(btn => {
        btn.addEventListener('mousedown', (e) => {
          e.preventDefault()
          const i = Number(btn.dataset.acIdx)
          if (suggestions[i]) applySuggestion(suggestions[i])
        })
      })
    }

    function clearSuggestions() {
      suggestions = []
      currentSlashInfo = null
      renderAutocompletePopup()
    }

    function getActiveTextNodeAndOffset() {
      const sel = window.getSelection()
      if (!sel || sel.rangeCount === 0) return null
      const node = sel.anchorNode
      const offset = sel.anchorOffset
      if (!node || !editorEl.contains(node)) return null
      if (node.nodeType === Node.TEXT_NODE) return { node, offset }
      return null
    }

    function updateAutocompleteState() {
      const info = getActiveTextNodeAndOffset()
      if (!info) { clearSuggestions(); return }
      const before = (info.node.nodeValue || '').slice(0, info.offset)
      const query = MathSym.extractTrailingSlashToken(before)
      if (query && query.length >= 2) {
        const list = MathSym.getAutocompleteSuggestions(query, 6)
        suggestions = list
        selectedSuggestionIdx = 0
        currentSlashInfo = list.length > 0
          ? { targetType: 'editor', node: info.node, startOffset: info.offset - query.length, endOffset: info.offset, query }
          : null
        renderAutocompletePopup()
      } else {
        clearSuggestions()
      }
    }

    function applySuggestion(item) {
      if (currentSlashInfo && currentSlashInfo.targetType === 'label' && currentSlashInfo.labelObj) {
        const { labelObj, inputEl, startOffset, endOffset } = currentSlashInfo
        const val = labelObj.text || ''
        labelObj.text = val.slice(0, startOffset) + item.symbol + val.slice(endOffset)
        const newCursor = startOffset + item.symbol.length
        clearSuggestions()
        saveNotes()
        if (inputEl) {
          inputEl.value = labelObj.text
          inputEl.style.width = Math.max(32, (labelObj.text.length || 3) * 9 + 10) + 'px'
          inputEl.focus()
          inputEl.setSelectionRange(newCursor, newCursor)
        }
        return
      }
      if (currentSlashInfo && currentSlashInfo.node && editorEl.contains(currentSlashInfo.node)) {
        const { node, startOffset, endOffset } = currentSlashInfo
        const val = node.nodeValue || ''
        node.nodeValue = val.slice(0, startOffset) + item.symbol + val.slice(endOffset)
        const newCursor = startOffset + item.symbol.length
        clearSuggestions()
        setCaretInTextNode(node, newCursor)
        syncNoteFromEditor()
        return
      }
      insertTextAtCursor(item.symbol)
    }

    function insertTextAtCursor(str) {
      if (activeLabelId && Array.isArray(note.labels)) {
        const lbl = note.labels.find(l => l.id === activeLabelId)
        const inp = labelsContainer.querySelector(`input[data-label-id="${activeLabelId}"]`)
        if (lbl && inp) {
          const start = typeof inp.selectionStart === 'number' ? inp.selectionStart : (lbl.text || '').length
          const end = typeof inp.selectionEnd === 'number' ? inp.selectionEnd : (lbl.text || '').length
          const cur = lbl.text || ''
          lbl.text = cur.slice(0, start) + str + cur.slice(end)
          const nextPos = start + str.length
          inp.value = lbl.text
          inp.style.width = Math.max(32, (lbl.text.length || 3) * 9 + 10) + 'px'
          saveNotes()
          inp.focus()
          inp.setSelectionRange(nextPos, nextPos)
          return
        }
      }

      restoreSelection()
      const sel = window.getSelection()
      if (sel && sel.rangeCount > 0 && editorEl.contains(sel.anchorNode)) {
        const range = sel.getRangeAt(0)
        range.deleteContents()
        const textNode = document.createTextNode(str)
        range.insertNode(textNode)
        range.setStartAfter(textNode)
        range.collapse(true)
        sel.removeAllRanges()
        sel.addRange(range)
        savedRange = range.cloneRange()
      } else {
        editorEl.focus()
        const div = document.createElement('div')
        const textNode = document.createTextNode(str)
        div.appendChild(textNode)
        editorEl.appendChild(div)
        setCaretInTextNode(textNode, str.length)
      }
      clearSuggestions()
      syncNoteFromEditor()
    }

    // Editor events
    editorEl.addEventListener('input', (e) => {
      if (e.isComposing) return
      saveSelection()
      const info = getActiveTextNodeAndOffset()
      if (info) {
        const braceRes = MathSym.tryImmediateBraceTransform(info.node.nodeValue || '', info.offset)
        if (braceRes) {
          info.node.nodeValue = braceRes.text
          setCaretInTextNode(info.node, braceRes.cursor)
          clearSuggestions()
          syncNoteFromEditor()
          return
        }
      }
      updateAutocompleteState()
      syncNoteFromEditor()
      checkFormatState()
    })

    editorEl.addEventListener('keydown', (e) => {
      if (e.isComposing || e.keyCode === 229) return
      if ((e.ctrlKey || e.metaKey || e.altKey) && e.key.toLowerCase() === 't') {
        e.preventDefault()
        addPointLabelBox()
        return
      }
      if (suggestions.length > 0 && currentSlashInfo && currentSlashInfo.targetType === 'editor') {
        if (e.key === 'ArrowDown') {
          e.preventDefault()
          selectedSuggestionIdx = (selectedSuggestionIdx + 1) % suggestions.length
          renderAutocompletePopup()
          return
        }
        if (e.key === 'ArrowUp') {
          e.preventDefault()
          selectedSuggestionIdx = (selectedSuggestionIdx - 1 + suggestions.length) % suggestions.length
          renderAutocompletePopup()
          return
        }
        if (e.key === 'Tab') {
          e.preventDefault()
          applySuggestion(suggestions[selectedSuggestionIdx])
          return
        }
        if (e.key === 'Escape') {
          e.preventDefault()
          clearSuggestions()
          return
        }
      }
      if (e.key === ' ' || e.key === 'Tab' || e.key === 'Enter') {
        const info = getActiveTextNodeAndOffset()
        if (info) {
          const expanded = MathSym.tryExpandCommandAtCursor(info.node.nodeValue || '', info.offset)
          if (expanded) {
            e.preventDefault()
            const suffix = e.key === ' ' ? ' ' : ''
            info.node.nodeValue = expanded.text.slice(0, expanded.cursor) + suffix + expanded.text.slice(expanded.cursor)
            const nextPos = expanded.cursor + suffix.length
            clearSuggestions()
            setCaretInTextNode(info.node, nextPos)
            if (e.key === 'Enter') document.execCommand('insertParagraph')
            syncNoteFromEditor()
            return
          }
        }
        clearSuggestions()
      }
    })

    editorEl.addEventListener('keyup', checkFormatState)
    editorEl.addEventListener('mouseup', checkFormatState)
    editorEl.addEventListener('click', () => {
      activeLabelId = null
      renderLabels()
      updateAutocompleteState()
      checkFormatState()
    })
    editorEl.addEventListener('blur', () => {
      saveSelection()
      setTimeout(() => { if (!activeLabelId) clearSuggestions() }, 180)
    })

    // === POINT / COORDINATE LABEL BOXES ===
    function renderLabels() {
      labelsContainer.innerHTML = ''
      for (const lbl of (note.labels || [])) {
        const box = document.createElement('div')
        box.className = 'point-label-box' +
          (activeLabelId === lbl.id ? ' is-focused' : '') +
          (lbl.bgTransparent ? ' is-transparent' : '')
        box.style.left = lbl.x + 'px'
        box.style.top = lbl.y + 'px'
        box.style.color = lbl.color || '#0f172a'
        box.addEventListener('pointerdown', (e) => {
          e.stopPropagation()
          if (activeLabelId !== lbl.id) {
            activeLabelId = lbl.id
            updateLabelFocusClasses()
          }
        })

        const grip = document.createElement('span')
        grip.className = 'plb-drag-handle'
        grip.title = 'Kéo để đặt nhãn vào đúng tọa độ điểm trên hình'
        grip.innerHTML =
          '<svg viewBox="0 0 8 12" width="7" height="10" fill="currentColor">' +
            '<circle cx="2" cy="2" r="1.1"/><circle cx="6" cy="2" r="1.1"/>' +
            '<circle cx="2" cy="6" r="1.1"/><circle cx="6" cy="6" r="1.1"/>' +
            '<circle cx="2" cy="10" r="1.1"/><circle cx="6" cy="10" r="1.1"/>' +
          '</svg>'
        grip.addEventListener('pointerdown', (e) => {
          e.preventDefault()
          e.stopPropagation()
          draggingLabelId = lbl.id
          activeLabelId = lbl.id
          labelDragStart = { mouseX: e.clientX, mouseY: e.clientY, labelX: lbl.x, labelY: lbl.y }
          window.addEventListener('pointermove', onLabelPointerMove)
          window.addEventListener('pointerup', onLabelPointerUp)
        })

        const inp = document.createElement('input')
        inp.type = 'text'
        inp.className = 'plb-input'
        inp.dataset.labelId = lbl.id
        inp.value = lbl.text || ''
        inp.placeholder = 'A(x,y)'
        inp.style.width = Math.max(32, ((lbl.text || '').length || 3) * 9 + 10) + 'px'
        inp.style.color = lbl.color || '#0f172a'

        inp.addEventListener('focus', () => {
          activeLabelId = lbl.id
          updateLabelFocusClasses()
        })

        inp.addEventListener('input', (e) => {
          lbl.text = inp.value
          inp.style.width = Math.max(32, (lbl.text.length || 3) * 9 + 10) + 'px'
          if (e.isComposing) return
          const cursor = inp.selectionStart || 0
          const braceRes = MathSym.tryImmediateBraceTransform(lbl.text, cursor)
          if (braceRes) {
            lbl.text = braceRes.text
            inp.value = lbl.text
            inp.style.width = Math.max(32, (lbl.text.length || 3) * 9 + 10) + 'px'
            clearSuggestions()
            saveNotes()
            inp.focus()
            inp.setSelectionRange(braceRes.cursor, braceRes.cursor)
            return
          }
          const before = lbl.text.slice(0, cursor)
          const query = MathSym.extractTrailingSlashToken(before)
          if (query && query.length >= 2) {
            const list = MathSym.getAutocompleteSuggestions(query, 5)
            suggestions = list
            selectedSuggestionIdx = 0
            currentSlashInfo = list.length > 0
              ? { targetType: 'label', labelObj: lbl, inputEl: inp, startOffset: cursor - query.length, endOffset: cursor, query }
              : null
            renderAutocompletePopup()
          } else {
            clearSuggestions()
          }
          saveNotes()
        })

        inp.addEventListener('keydown', (e) => {
          if (e.isComposing || e.keyCode === 229) return
          if (suggestions.length > 0 && currentSlashInfo && currentSlashInfo.targetType === 'label') {
            if (e.key === 'ArrowDown') { e.preventDefault(); selectedSuggestionIdx = (selectedSuggestionIdx + 1) % suggestions.length; renderAutocompletePopup(); return }
            if (e.key === 'ArrowUp') { e.preventDefault(); selectedSuggestionIdx = (selectedSuggestionIdx - 1 + suggestions.length) % suggestions.length; renderAutocompletePopup(); return }
            if (e.key === 'Tab') { e.preventDefault(); applySuggestion(suggestions[selectedSuggestionIdx]); return }
            if (e.key === 'Escape') { e.preventDefault(); clearSuggestions(); return }
          }
          if (e.key === ' ' || e.key === 'Tab' || e.key === 'Enter') {
            const cursor = inp.selectionStart || 0
            const expanded = MathSym.tryExpandCommandAtCursor(lbl.text || '', cursor)
            if (expanded) {
              e.preventDefault()
              const suffix = e.key === ' ' ? ' ' : ''
              lbl.text = expanded.text.slice(0, expanded.cursor) + suffix + expanded.text.slice(expanded.cursor)
              const nextPos = expanded.cursor + suffix.length
              inp.value = lbl.text
              inp.style.width = Math.max(32, (lbl.text.length || 3) * 9 + 10) + 'px'
              clearSuggestions()
              saveNotes()
              inp.focus()
              inp.setSelectionRange(nextPos, nextPos)
              return
            }
            if (e.key === 'Enter') { e.preventDefault(); inp.blur(); return }
          }
          if ((e.key === 'Backspace' || e.key === 'Delete') && !lbl.text) {
            e.preventDefault()
            removePointLabel(lbl.id)
          }
        })

        inp.addEventListener('blur', () => {
          setTimeout(() => {
            if (activeLabelId === lbl.id) {
              activeLabelId = null
              updateLabelFocusClasses()
            }
            if (!lbl.text || !lbl.text.trim()) {
              removePointLabel(lbl.id)
            }
          }, 180)
        })

        const tools = document.createElement('div')
        tools.className = 'plb-mini-tools'
        tools.style.display = activeLabelId === lbl.id ? 'inline-flex' : 'none'
        tools.addEventListener('mousedown', (e) => e.preventDefault())

        const btnColor = document.createElement('button')
        btnColor.type = 'button'
        btnColor.className = 'plb-tool-btn'
        btnColor.title = 'Đổi màu chữ tọa độ điểm'
        btnColor.innerHTML = `<span class="plb-color-dot" style="background-color:${lbl.color || '#0f172a'}"></span>`
        btnColor.addEventListener('click', (e) => {
          e.stopPropagation()
          const palette = ['#0f172a', '#dc2626', '#2563eb', '#15803d', '#7c3aed', '#c2410c']
          const idx = palette.indexOf(lbl.color || '#0f172a')
          lbl.color = palette[(idx + 1) % palette.length]
          saveNotes()
          renderLabels()
          const newInp = labelsContainer.querySelector(`input[data-label-id="${lbl.id}"]`)
          if (newInp) newInp.focus()
        })

        const btnBg = document.createElement('button')
        btnBg.type = 'button'
        btnBg.className = 'plb-tool-btn'
        btnBg.title = 'Bật/Tắt khung nền nhãn'
        btnBg.innerHTML = '<svg viewBox="0 0 24 24" width="10" height="10" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="3" width="18" height="18" rx="3"/></svg>'
        btnBg.addEventListener('click', (e) => {
          e.stopPropagation()
          lbl.bgTransparent = !lbl.bgTransparent
          saveNotes()
          renderLabels()
        })

        const btnDel = document.createElement('button')
        btnDel.type = 'button'
        btnDel.className = 'plb-tool-btn plb-del'
        btnDel.title = 'Xóa nhãn điểm này'
        btnDel.innerHTML = '<svg viewBox="0 0 24 24" width="10" height="10" fill="none" stroke="currentColor" stroke-width="2.4"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>'
        btnDel.addEventListener('click', (e) => {
          e.stopPropagation()
          removePointLabel(lbl.id)
        })

        tools.append(btnColor, btnBg, btnDel)
        box.dataset.labelId = lbl.id
        box.append(grip, inp, tools)
        labelsContainer.appendChild(box)
      }
    }

    function updateLabelFocusClasses() {
      labelsContainer.querySelectorAll('.point-label-box').forEach(box => {
        const focused = box.dataset.labelId === activeLabelId
        box.classList.toggle('is-focused', focused)
        const tools = box.querySelector('.plb-mini-tools')
        if (tools) tools.style.display = focused ? 'inline-flex' : 'none'
      })
    }

    function onLabelPointerMove(e) {
      if (!draggingLabelId || !Array.isArray(note.labels)) return
      const lbl = note.labels.find(l => l.id === draggingLabelId)
      if (!lbl) return
      const dx = e.clientX - labelDragStart.mouseX
      const dy = e.clientY - labelDragStart.mouseY
      const wsW = Math.max(260, note.width || 340)
      lbl.x = Math.max(2, Math.min(wsW - 40, labelDragStart.labelX + dx))
      lbl.y = Math.max(2, labelDragStart.labelY + dy)
      const box = labelsContainer.querySelector(`.point-label-box[data-label-id="${lbl.id}"]`)
      if (box) {
        box.style.left = lbl.x + 'px'
        box.style.top = lbl.y + 'px'
      }
    }

    function onLabelPointerUp() {
      if (draggingLabelId) {
        draggingLabelId = null
        window.removeEventListener('pointermove', onLabelPointerMove)
        window.removeEventListener('pointerup', onLabelPointerUp)
        saveNotes()
      }
    }

    function addPointLabelBox(customX, customY) {
      if (!Array.isArray(note.labels)) note.labels = []
      if (note.isCollapsed) {
        note.isCollapsed = false
        applyCardVisuals()
      }
      const wsW = Math.max(260, note.width || 340)
      const wsH = Math.max(180, (note.height || 340) - 36)
      const x = customX !== undefined && customX !== null
        ? Math.max(8, Math.min(wsW - 70, customX))
        : (lastWorkspaceMouse.inside ? Math.max(8, Math.min(wsW - 70, lastWorkspaceMouse.x - 20)) : Math.round(wsW / 2 - 35))
      const y = customY !== undefined && customY !== null
        ? Math.max(8, Math.min(wsH - 34, customY))
        : (lastWorkspaceMouse.inside ? Math.max(8, Math.min(wsH - 34, lastWorkspaceMouse.y - 12)) : Math.round(wsH / 2 - 16))

      const newLabel = {
        id: 'lbl_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        x, y, text: '',
        color: note.mode === 'draw' ? (note.brushColor || '#dc2626') : (note.textColor || '#0f172a'),
        bgTransparent: false
      }
      note.labels.push(newLabel)
      activeLabelId = newLabel.id
      saveNotes()
      renderLabels()
      const inp = labelsContainer.querySelector(`input[data-label-id="${newLabel.id}"]`)
      if (inp) inp.focus()
    }

    function removePointLabel(labelId) {
      note.labels = (note.labels || []).filter(l => l.id !== labelId)
      if (activeLabelId === labelId) activeLabelId = null
      clearSuggestions()
      saveNotes()
      renderLabels()
    }

    workspaceEl.addEventListener('pointermove', (e) => {
      const rect = workspaceEl.getBoundingClientRect()
      lastWorkspaceMouse.x = e.clientX - rect.left
      lastWorkspaceMouse.y = e.clientY - rect.top + (workspaceEl.scrollTop || 0)
      lastWorkspaceMouse.inside = true
    })
    workspaceEl.addEventListener('pointerleave', () => { lastWorkspaceMouse.inside = false })

    function onCanvasDblClick(e) {
      const rect = workspaceEl.getBoundingClientRect()
      const x = e.clientX - rect.left - 16
      const y = e.clientY - rect.top + (workspaceEl.scrollTop || 0) - 12
      addPointLabelBox(x, y)
    }

    // === CARD DRAG, RESIZE, COLLAPSE ===
    card.addEventListener('pointerdown', () => {
      selectAndBringToFront(note.id)
    })

    headerEl.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return
      headerDragMoved = false
      headerWasCollapsed = !!note.isCollapsed
      isDragging = true
      selectAndBringToFront(note.id)
      dragStart = { mouseX: e.pageX, mouseY: e.pageY, noteX: getEffectiveLeft(), noteY: Number(note.y) || 80 }
      card.classList.add('is-dragging')
      window.addEventListener('pointermove', onCardMove)
      window.addEventListener('pointerup', onCardUp)
      e.preventDefault()
    })

    resizeHandleEl.addEventListener('pointerdown', (e) => {
      isResizing = true
      selectAndBringToFront(note.id)
      resizeStart = { mouseX: e.pageX, mouseY: e.pageY, width: note.width || 340, height: note.height || 340 }
      window.addEventListener('pointermove', onCardMove)
      window.addEventListener('pointerup', onCardUp)
      e.preventDefault()
      e.stopPropagation()
    })

    function onCardMove(e) {
      if (isDragging) {
        const dx = e.pageX - dragStart.mouseX
        const dy = e.pageY - dragStart.mouseY
        if (Math.abs(dx) > 4 || Math.abs(dy) > 4) headerDragMoved = true
        const vw = window.innerWidth || 1440
        const maxDragX = Math.max(12, vw - getEffectiveWidth() - 10)
        note.x = Math.max(10, Math.min(maxDragX, dragStart.noteX + dx))
        note.y = Math.max(10, dragStart.noteY + dy)
        card.style.left = getEffectiveLeft() + 'px'
        card.style.top = note.y + 'px'
      } else if (isResizing) {
        const dx = e.pageX - resizeStart.mouseX
        const dy = e.pageY - resizeStart.mouseY
        note.width = Math.max(260, resizeStart.width + dx)
        note.height = Math.max(200, resizeStart.height + dy)
        card.style.width = note.width + 'px'
        card.style.height = note.height + 'px'
        resizeCanvas(true)
        applyDrawingObstacleAvoidance()
      }
    }

    function onCardUp() {
      if (isDragging || isResizing) {
        const expandOnBarClick = isDragging && headerWasCollapsed && !headerDragMoved
        isDragging = false
        isResizing = false
        card.classList.remove('is-dragging')
        window.removeEventListener('pointermove', onCardMove)
        window.removeEventListener('pointerup', onCardUp)
        if (expandOnBarClick) {
          note.isCollapsed = false
          clearSuggestions()
          applyCardVisuals()
          setTimeout(() => { syncEditorFromNote(); initCanvas() }, 40)
        }
        saveNotes()
      }
    }

    function toggleCollapse() {
      note.isCollapsed = !note.isCollapsed
      clearSuggestions()
      applyCardVisuals()
      if (!note.isCollapsed) {
        selectAndBringToFront(note.id)
        setTimeout(() => { syncEditorFromNote(); initCanvas() }, 40)
      }
      saveNotes()
    }

    // === SMART DRAWING CANVAS ===
    function getTargetCanvasSize() {
      return {
        width: Math.max(250, (note.width || 340) - 3),
        height: Math.max(240, (note.height || 340) - 36)
      }
    }

    function resizeCanvas(preserve) {
      if (note.isCollapsed) return
      const { width, height } = getTargetCanvasSize()
      const dpr = window.devicePixelRatio || 1
      const targetW = Math.round(width * dpr)
      const targetH = Math.round(height * dpr)
      if (canvasEl.width === targetW && canvasEl.height === targetH && ctx) return

      let temp = null
      if (preserve && canvasEl.width > 0 && canvasEl.height > 0) {
        temp = document.createElement('canvas')
        temp.width = canvasEl.width
        temp.height = canvasEl.height
        const tctx = temp.getContext('2d')
        if (tctx) tctx.drawImage(canvasEl, 0, 0)
      }

      canvasEl.width = targetW
      canvasEl.height = targetH
      canvasEl.style.width = width + 'px'
      canvasEl.style.height = height + 'px'
      ctx = canvasEl.getContext('2d')
      if (ctx) {
        ctx.scale(dpr, dpr)
        ctx.lineCap = 'round'
        ctx.lineJoin = 'round'
        if (temp) ctx.drawImage(temp, 0, 0, temp.width / dpr, temp.height / dpr)
      }
    }

    function initCanvas() {
      if (note.isCollapsed) return
      resizeCanvas(false)
      if (note.drawData) {
        const img = new Image()
        img.onload = () => {
          const dpr = window.devicePixelRatio || 1
          ctx = canvasEl.getContext('2d')
          if (ctx) {
            ctx.globalCompositeOperation = 'source-over'
            ctx.clearRect(0, 0, canvasEl.width / dpr, canvasEl.height / dpr)
            ctx.drawImage(img, 0, 0, canvasEl.width / dpr, canvasEl.height / dpr)
            computeCanvasOccupiedBoxes()
          }
        }
        img.src = note.drawData
      } else {
        note.drawRegions = []
        renderOccupiedZones()
        applyDrawingObstacleAvoidance()
      }
    }

    function saveCanvasData() {
      if (note.isCollapsed) return
      computeCanvasOccupiedBoxes()
      note.drawData = canvasEl.toDataURL()
      saveNotes()
    }

    function applyStrokeStyle() {
      if (!ctx) return
      const bColor = note.brushColor || '#dc2626'
      const bSize = note.brushSize || 4
      const isHigh = !!note.isHighlighter
      const tool = note.drawTool || 'freehand'
      ctx.globalCompositeOperation = tool === 'eraser' ? 'destination-out' : 'source-over'
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      if (tool === 'eraser') {
        ctx.strokeStyle = 'rgba(0,0,0,1)'
        ctx.fillStyle = 'rgba(0,0,0,1)'
        ctx.lineWidth = Math.max(16, bSize * 3)
      } else if (isHigh) {
        ctx.strokeStyle = bColor + '55'
        ctx.fillStyle = bColor + '55'
        ctx.lineWidth = bSize
      } else {
        ctx.strokeStyle = bColor
        ctx.fillStyle = bColor
        ctx.lineWidth = bSize
      }
    }

    function getForcedShapeFromInput(e) {
      const tool = note.drawTool || 'freehand'
      if (tool && tool !== 'freehand' && tool !== 'eraser') return tool
      if (pressedKeys.c) return 'circle'
      if (pressedKeys.v) return 'square'
      if (pressedKeys.r) return 'rect'
      if (pressedKeys.t) return 'triangle'
      if (pressedKeys.a || (e && e.altKey) || pressedKeys.alt) return 'arrow'
      if (pressedKeys.l || (e && e.shiftKey) || pressedKeys.shift) return 'line'
      return null
    }

    function computePointsBBox(pts) {
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
      for (const p of pts) {
        if (p.x < minX) minX = p.x
        if (p.y < minY) minY = p.y
        if (p.x > maxX) maxX = p.x
        if (p.y > maxY) maxY = p.y
      }
      return { minX, minY, maxX, maxY }
    }

    function recognizeFreehandShape(pts) {
      if (!pts || pts.length < 6) return null
      const start = pts[0], end = pts[pts.length - 1]
      const directDist = Math.hypot(end.x - start.x, end.y - start.y)
      let pathLen = 0
      for (let i = 1; i < pts.length; i++) pathLen += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y)
      if (pathLen < 24) return null
      if (directDist / pathLen > 0.85) return { type: 'line', bbox: null }

      const bbox = computePointsBBox(pts)
      const w = bbox.maxX - bbox.minX, h = bbox.maxY - bbox.minY
      const diag = Math.hypot(w, h)
      if (w < 16 || h < 16) return null

      if (directDist < diag * 0.48 && pathLen > diag * 1.65) {
        const cx = (bbox.minX + bbox.maxX) / 2, cy = (bbox.minY + bbox.maxY) / 2
        const rx = w / 2, ry = h / 2
        let sumR = 0
        const normRs = []
        for (const p of pts) {
          const nr = Math.hypot((p.x - cx) / rx, (p.y - cy) / ry)
          sumR += nr
          normRs.push(nr)
        }
        const meanR = sumR / pts.length
        let varR = 0
        for (const nr of normRs) varR += (nr - meanR) ** 2
        const stdR = Math.sqrt(varR / pts.length)

        let area2 = 0
        for (let i = 0; i < pts.length; i++) {
          const p1 = pts[i], p2 = pts[(i + 1) % pts.length]
          area2 += p1.x * p2.y - p2.x * p1.y
        }
        const areaRatio = (Math.abs(area2) / 2) / (w * h)
        const isNearlyEqualSide = Math.abs(w - h) / Math.max(w, h) < 0.22
        if (stdR < 0.145 && areaRatio > 0.62 && areaRatio < 0.90) return { type: 'circle', bbox }
        if (areaRatio >= 0.34 && areaRatio <= 0.61) return { type: 'triangle', bbox }
        return { type: isNearlyEqualSide ? 'square' : 'rect', bbox }
      }
      return null
    }

    function renderGeometricShape(shapeType, pStart, pEnd, customBBox, constrainAspect) {
      if (!ctx) return
      if (snapshotBeforeStroke) ctx.putImageData(snapshotBeforeStroke, 0, 0)
      applyStrokeStyle()

      let x1 = pStart.x, y1 = pStart.y, x2 = pEnd.x, y2 = pEnd.y
      const dragDist = Math.hypot(x2 - x1, y2 - y1)
      if (customBBox && dragDist < Math.hypot(customBBox.maxX - customBBox.minX, customBBox.maxY - customBBox.minY) * 0.45 && shapeType !== 'line' && shapeType !== 'arrow') {
        x1 = customBBox.minX; y1 = customBBox.minY; x2 = customBBox.maxX; y2 = customBBox.maxY
      }

      ctx.beginPath()
      if (shapeType === 'line' || shapeType === 'arrow') {
        let tx = x2, ty = y2
        if (constrainAspect) {
          const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy)
          const snapAngle = Math.round(Math.atan2(dy, dx) / (Math.PI / 12)) * (Math.PI / 12)
          tx = x1 + len * Math.cos(snapAngle)
          ty = y1 + len * Math.sin(snapAngle)
        }
        ctx.moveTo(x1, y1)
        ctx.lineTo(tx, ty)
        ctx.stroke()
        if (shapeType === 'arrow') {
          const angle = Math.atan2(ty - y1, tx - x1)
          const headLen = Math.max(11, (note.brushSize || 4) * 3.2)
          ctx.beginPath()
          ctx.moveTo(tx, ty)
          ctx.lineTo(tx - headLen * Math.cos(angle - Math.PI / 6), ty - headLen * Math.sin(angle - Math.PI / 6))
          ctx.lineTo(tx - headLen * Math.cos(angle + Math.PI / 6), ty - headLen * Math.sin(angle + Math.PI / 6))
          ctx.closePath()
          ctx.fill()
        }
        return
      }

      const left = Math.min(x1, x2), top = Math.min(y1, y2)
      const w = Math.abs(x2 - x1), h = Math.abs(y2 - y1)
      if (shapeType === 'square' || (shapeType === 'rect' && constrainAspect)) {
        const side = Math.max(w, h)
        ctx.strokeRect(x2 >= x1 ? x1 : x1 - side, y2 >= y1 ? y1 : y1 - side, side, side)
      } else if (shapeType === 'rect') {
        ctx.strokeRect(left, top, w, h)
      } else if (shapeType === 'circle') {
        ctx.arc((x1 + x2) / 2, (y1 + y2) / 2, Math.max(2, Math.max(w, h) / 2), 0, Math.PI * 2)
        ctx.stroke()
      } else if (shapeType === 'triangle') {
        ctx.moveTo(left + w / 2, top)
        ctx.lineTo(left + w, top + h)
        ctx.lineTo(left, top + h)
        ctx.closePath()
        ctx.stroke()
      }
    }

    function showSnapToast(msg) {
      const text = SHAPE_NAMES_VI[msg] || msg
      if (snapToastTimer) clearTimeout(snapToastTimer)
      snapOverlayEl.innerHTML =
        `<div class="snap-badge-pill">` +
          `<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>` +
          `<span>${escHtml(text)}</span>` +
        `</div>`
      snapOverlayEl.style.display = 'flex'
      snapToastTimer = setTimeout(() => {
        if (!isDrawing) snapOverlayEl.style.display = 'none'
      }, 1050)
    }

    canvasEl.addEventListener('pointerdown', (e) => {
      if (note.mode !== 'draw' || note.isCollapsed) return
      selectAndBringToFront(note.id)
      isDrawing = true
      const rect = canvasEl.getBoundingClientRect()
      const x = e.clientX - rect.left
      const y = e.clientY - rect.top
      if (!ctx) initCanvas()
      if (!ctx) return

      strokePoints = [{ x, y }]
      snapBoundingBox = null
      activeSnappedShape = getForcedShapeFromInput(e)

      try {
        snapshotBeforeStroke = ctx.getImageData(0, 0, canvasEl.width, canvasEl.height)
        strokeHistory.push(snapshotBeforeStroke)
        if (strokeHistory.length > 30) strokeHistory.shift()
        redoHistory = []
      } catch {
        snapshotBeforeStroke = null
      }

      applyStrokeStyle()
      ctx.beginPath()
      ctx.moveTo(x, y)
      if (activeSnappedShape) showSnapToast(activeSnappedShape)
      e.preventDefault()
      e.stopPropagation()
    })

    canvasEl.addEventListener('pointermove', (e) => {
      if (!isDrawing || note.mode !== 'draw' || !ctx) return
      const rect = canvasEl.getBoundingClientRect()
      const x = e.clientX - rect.left
      const y = e.clientY - rect.top
      strokePoints.push({ x, y })

      const forcedNow = getForcedShapeFromInput(e)
      if (forcedNow && activeSnappedShape !== forcedNow) {
        activeSnappedShape = forcedNow
        snapBoundingBox = computePointsBBox(strokePoints)
        showSnapToast(activeSnappedShape)
      }

      if (activeSnappedShape) {
        if (holdSnapTimer) { clearTimeout(holdSnapTimer); holdSnapTimer = null }
        renderGeometricShape(activeSnappedShape, strokePoints[0], { x, y }, snapBoundingBox, !!(e.shiftKey || pressedKeys.shift))
        e.preventDefault()
        return
      }

      applyStrokeStyle()
      ctx.lineTo(x, y)
      ctx.stroke()

      if (note.autoShape !== false && (note.drawTool || 'freehand') === 'freehand') {
        if (holdSnapTimer) clearTimeout(holdSnapTimer)
        holdSnapTimer = setTimeout(() => {
          if (!isDrawing || activeSnappedShape) return
          const detected = recognizeFreehandShape(strokePoints)
          if (detected) {
            activeSnappedShape = detected.type
            snapBoundingBox = detected.bbox
            renderGeometricShape(activeSnappedShape, strokePoints[0], strokePoints[strokePoints.length - 1], snapBoundingBox, false)
            showSnapToast(activeSnappedShape)
          }
        }, 380)
      }
      e.preventDefault()
    })

    function finishStroke() {
      if (holdSnapTimer) { clearTimeout(holdSnapTimer); holdSnapTimer = null }
      if (isDrawing) {
        isDrawing = false
        if (ctx) ctx.globalCompositeOperation = 'source-over'
        activeSnappedShape = null
        snapBoundingBox = null
        saveCanvasData()
      }
    }

    canvasEl.addEventListener('pointerup', finishStroke)
    canvasEl.addEventListener('pointerleave', finishStroke)
    canvasEl.addEventListener('dblclick', onCanvasDblClick)

    function clearCanvas() {
      if (!ctx) return
      try {
        strokeHistory.push(ctx.getImageData(0, 0, canvasEl.width, canvasEl.height))
        if (strokeHistory.length > 30) strokeHistory.shift()
        redoHistory = []
      } catch {}
      const dpr = window.devicePixelRatio || 1
      ctx.globalCompositeOperation = 'source-over'
      ctx.clearRect(0, 0, canvasEl.width / dpr, canvasEl.height / dpr)
      note.drawData = null
      note.drawRegions = []
      renderOccupiedZones()
      applyDrawingObstacleAvoidance()
      saveNotes()
    }

    function undoCanvas() {
      if (!ctx) initCanvas()
      if (!ctx || strokeHistory.length === 0) {
        showSnapToast('Không còn nét vẽ để hoàn tác')
        return
      }
      try {
        redoHistory.push(ctx.getImageData(0, 0, canvasEl.width, canvasEl.height))
        if (redoHistory.length > 30) redoHistory.shift()
      } catch {}
      ctx.putImageData(strokeHistory.pop(), 0, 0)
      saveCanvasData()
      showSnapToast('Đã hoàn tác nét vẽ (Ctrl + Z)')
    }

    function redoCanvas() {
      if (!ctx || redoHistory.length === 0) return
      try {
        strokeHistory.push(ctx.getImageData(0, 0, canvasEl.width, canvasEl.height))
        if (strokeHistory.length > 30) strokeHistory.shift()
      } catch {}
      ctx.putImageData(redoHistory.pop(), 0, 0)
      saveCanvasData()
      showSnapToast('Đã làm lại nét vẽ (Ctrl + Y)')
    }

    // Global keyboard shortcuts when this card is active
    function resetPressedKeys() {
      Object.keys(pressedKeys).forEach(k => { pressedKeys[k] = false })
    }

    function onGlobalKeyDown(e) {
      if (!isActive || note.isCollapsed || !isVisible) return
      if ((e.ctrlKey || e.metaKey || e.altKey) && (e.key.toLowerCase() === 't' || e.code === 'KeyT')) {
        e.preventDefault()
        addPointLabelBox()
        return
      }
      const tag = (e.target && e.target.tagName ? e.target.tagName : '').toLowerCase()
      const isTyping = tag === 'input' || tag === 'textarea' || (e.target && e.target.isContentEditable && note.mode === 'text')
      if ((e.ctrlKey || e.metaKey) && !isTyping) {
        const k = e.key.toLowerCase()
        if ((k === 'z' || e.code === 'KeyZ') && !e.shiftKey) {
          e.preventDefault(); e.stopPropagation(); undoCanvas(); return
        }
        if (k === 'y' || e.code === 'KeyY' || ((k === 'z' || e.code === 'KeyZ') && e.shiftKey)) {
          e.preventDefault(); e.stopPropagation(); redoCanvas(); return
        }
        return
      }
      if (note.mode !== 'draw' || isTyping || e.ctrlKey || e.metaKey) return
      if (e.key === 'Shift') pressedKeys.shift = true
      if (e.key === 'Alt') pressedKeys.alt = true
      const k = e.key.toLowerCase()
      if (k in pressedKeys) pressedKeys[k] = true
      if (isDrawing && strokePoints.length >= 2) {
        const forced = getForcedShapeFromInput(e)
        if (forced) {
          activeSnappedShape = forced
          snapBoundingBox = computePointsBBox(strokePoints)
          renderGeometricShape(activeSnappedShape, strokePoints[0], strokePoints[strokePoints.length - 1], snapBoundingBox, pressedKeys.shift)
          showSnapToast(activeSnappedShape)
        }
      }
    }

    function onGlobalKeyUp(e) {
      if (e.key === 'Shift') pressedKeys.shift = false
      if (e.key === 'Alt') pressedKeys.alt = false
      const k = e.key.toLowerCase()
      if (k in pressedKeys) pressedKeys[k] = false
    }

    window.addEventListener('keydown', onGlobalKeyDown, { capture: true })
    window.addEventListener('keyup', onGlobalKeyUp, { capture: true })
    window.addEventListener('blur', resetPressedKeys)

    // Initial render
    applyCardVisuals()
    renderLabels()
    syncEditorFromNote()
    setTimeout(() => initCanvas(), 40)

    return {
      el: card,
      setActive(val) {
        isActive = !!val
        card.classList.toggle('is-active', isActive)
      },
      refreshVisuals() {
        applyCardVisuals()
      },
      syncMode(newMode) {
        applyCardVisuals()
        if (newMode === 'text') {
          resetPressedKeys()
          setTimeout(() => { applyDrawingObstacleAvoidance(); editorEl.focus() }, 20)
        } else {
          if (document.activeElement === editorEl) editorEl.blur()
          clearSuggestions()
          setTimeout(() => initCanvas(), 20)
        }
      },
      focusTextarea() {
        if (!note.isCollapsed) {
          editorEl.focus()
          applyDrawingObstacleAvoidance()
        }
      },
      execFormat,
      insertTextAtCursor,
      addPointLabelBox,
      undoCanvas,
      redoCanvas,
      clearCanvas,
      reclampPosition() {
        card.style.left = getEffectiveLeft() + 'px'
      },
      destroy() {
        window.removeEventListener('keydown', onGlobalKeyDown, { capture: true })
        window.removeEventListener('keyup', onGlobalKeyUp, { capture: true })
        window.removeEventListener('blur', resetPressedKeys)
        window.removeEventListener('pointermove', onCardMove)
        window.removeEventListener('pointerup', onCardUp)
        window.removeEventListener('pointermove', onLabelPointerMove)
        window.removeEventListener('pointerup', onLabelPointerUp)
        if (holdSnapTimer) clearTimeout(holdSnapTimer)
        if (snapToastTimer) clearTimeout(snapToastTimer)
      }
    }
  }

  function renderAllCards() {
    destroyAllCards()
    for (const note of notes) {
      const ctrl = createNoteCard(note)
      cardInstances.set(note.id, ctrl)
      layerEl.appendChild(ctrl.el)
    }
    updateAllCardActiveStates()
    updateLayerVisibility()
  }

  // =========================================================
  // DOCK & POPOVERS RENDERING
  // =========================================================
  function triggerFormat(cmd, val) {
    const active = getActiveNote()
    if (!active) return
    if (active.mode !== 'text') {
      active.mode = 'text'
      saveNotes()
      const c = cardInstances.get(active.id)
      if (c) c.syncMode('text')
      renderDock()
    }
    const ctrl = cardInstances.get(active.id)
    if (ctrl) ctrl.execFormat(cmd, val)
  }

  function applyTextColor(hex) {
    activeTextColor = hex
    const active = getActiveNote()
    if (!active) return
    const sel = window.getSelection()
    const hasSel = sel && sel.rangeCount > 0 && !sel.isCollapsed
    if (!hasSel && !active.text) {
      active.textColor = hex
      saveNotes()
      const ctrl = cardInstances.get(active.id)
      if (ctrl) ctrl.refreshVisuals()
    }
    triggerFormat('foreColor', hex)
    const bar = dockPanelEl && dockPanelEl.querySelector('.fmt-color-bar')
    if (bar) bar.style.backgroundColor = hex
  }

  function insertSymbolToActiveNote(symStr) {
    const active = getActiveNote()
    if (!active) return
    if (active.isCollapsed) {
      active.isCollapsed = false
      const ctrl = cardInstances.get(active.id)
      if (ctrl) ctrl.refreshVisuals()
    }
    if (active.mode !== 'text') {
      active.mode = 'text'
      saveNotes()
      const ctrl = cardInstances.get(active.id)
      if (ctrl) ctrl.syncMode('text')
      renderDock()
    }
    const ctrl = cardInstances.get(active.id)
    if (ctrl) ctrl.insertTextAtCursor(symStr)
  }

  function updateDockFormatButtons() {
    if (!dockPanelEl) return
    const map = ['bold', 'italic', 'underline', 'strikeThrough', 'subscript', 'superscript']
    map.forEach(cmd => {
      const btn = dockPanelEl.querySelector(`[data-fmt="${cmd}"]`)
      if (btn) btn.classList.toggle('active', !!formatState[cmd])
    })
  }

  function renderDock() {
    if (!dockPanelEl) return
    const active = getActiveNote()
    const hasNotes = notes.length > 0

    let toolbarHtml = ''
    if (hasNotes && active && isVisible) {
      const mode = active.mode || 'text'
      const textGroup = mode === 'text' ? `
        <div class="dock-subgroup">
          <div class="dock-format-group">
            <button type="button" class="fmt-btn${formatState.bold ? ' active' : ''}" data-fmt="bold" title="In đậm (Ctrl + B)">
              <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4h8a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z"/><path d="M6 12h9a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z"/></svg>
            </button>
            <button type="button" class="fmt-btn${formatState.italic ? ' active' : ''}" data-fmt="italic" title="In nghiêng (Ctrl + I)">
              <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="4" x2="10" y2="4"/><line x1="14" y1="20" x2="5" y2="20"/><line x1="15" y1="4" x2="9" y2="20"/></svg>
            </button>
            <button type="button" class="fmt-btn${formatState.underline ? ' active' : ''}" data-fmt="underline" title="Gạch chân (Ctrl + U)">
              <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M6 4v6a6 6 0 0 0 12 0V4"/><line x1="4" y1="20" x2="20" y2="20"/></svg>
            </button>
            <button type="button" class="fmt-btn${formatState.strikeThrough ? ' active' : ''}" data-fmt="strikeThrough" title="Gạch ngang chữ">
              <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 4H9a3 3 0 0 0-2.83 4"/><path d="M14 12a4 4 0 0 1 0 8H6"/><line x1="4" y1="12" x2="20" y2="12"/></svg>
            </button>
            <button type="button" class="fmt-btn fmt-text-icon${formatState.subscript ? ' active' : ''}" data-fmt="subscript" title="Chỉ số dưới (x₂)"><span>x<sub>2</sub></span></button>
            <button type="button" class="fmt-btn fmt-text-icon${formatState.superscript ? ' active' : ''}" data-fmt="superscript" title="Số mũ (x²)"><span>x<sup>2</sup></span></button>
            <button type="button" class="fmt-btn fmt-color-btn${showColorPopover ? ' active' : ''}" data-action="toggle-color" title="Màu chữ, tô nền & căn lề">
              <span class="fmt-letter-a">A</span>
              <span class="fmt-color-bar" style="background-color:${activeTextColor}"></span>
            </button>
          </div>
          <div class="dock-divider"></div>
          <button type="button" class="dock-math-btn${showMathPanel && activeMathCat !== 'cheatsheet' ? ' active' : ''}" data-action="toggle-math" title="Mở bảng Ký hiệu Toán - Cơ học">
            <svg class="dock-svg" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 4H6l6 8-6 8h12"/></svg>
            <span>Toán &amp; Lệnh</span>
          </button>
          <button type="button" class="dock-cs-btn${showMathPanel && activeMathCat === 'cheatsheet' ? ' active' : ''}" data-action="open-cheatsheet" title="Cheatsheet cú pháp gõ lệnh toán học">
            <svg class="dock-svg" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M6 8h.01M10 8h.01M14 8h.01M18 8h.01M8 12h.01M12 12h.01M16 12h.01M7 16h10"/></svg>
            <span>Cheatsheet</span>
          </button>
          <div class="dock-divider"></div>
          <div class="dock-field">
            <span class="dock-label">Cỡ:</span>
            <select class="dock-select" data-action="font-size" title="Cỡ chữ Times New Roman">
              ${FONT_SIZES.map(s => `<option value="${s}"${(active.fontSize || 18) === s ? ' selected' : ''}>${s}px</option>`).join('')}
            </select>
          </div>
          <div class="dock-divider"></div>
          <div class="dock-palette" title="Đổi màu giấy note">
            ${Object.entries(COLOR_THEMES).map(([name, th]) =>
              `<button type="button" class="theme-dot${(active.colorTheme || 'yellow') === name ? ' active' : ''}" data-theme="${name}" style="background-color:${th.header}" title="Màu giấy ${name}"></button>`
            ).join('')}
          </div>
        </div>
      ` : ''

      const drawGroup = mode === 'draw' ? `
        <div class="dock-subgroup">
          <div class="dock-format-group">
            ${DRAW_TOOLS.map(dt =>
              `<button type="button" class="fmt-btn${(active.drawTool || 'freehand') === dt.id ? ' active' : ''}" data-draw-tool="${dt.id}" title="${escHtml(dt.name)}">` +
                `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${dt.icon}</svg>` +
              `</button>`
            ).join('')}
          </div>
          <button type="button" class="size-pill${active.autoShape !== false ? ' selected' : ''}" data-action="toggle-autoshape" title="Tự động nắn hình khi giữ chuột 0.4s ở cuối nét">Tự nắn</button>
          <button type="button" class="dock-math-btn" data-action="add-point-label" title="Thêm hộp Text tọa độ điểm (Ctrl + T hoặc Nhấp đúp lên hình)">
            <svg class="dock-svg" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 7 4 4 20 4 20 7"/><line x1="9" y1="20" x2="15" y2="20"/><line x1="12" y1="4" x2="12" y2="20"/></svg>
            <span>+Điểm</span>
          </button>
          <button type="button" class="dock-cs-btn${showDrawGuide ? ' active' : ''}" data-action="toggle-draw-guide" title="Hướng dẫn phím tắt vẽ hình học"><span>Phím tắt</span></button>
          <div class="dock-divider"></div>
          <div class="dock-palette" title="Chọn màu cọ">
            ${BRUSH_COLORS.map(c =>
              `<button type="button" class="brush-dot${(active.brushColor || '#dc2626') === c.hex && !active.isHighlighter && active.drawTool !== 'eraser' ? ' selected' : ''}" data-brush-color="${c.hex}" style="background-color:${c.hex}" title="${c.name}"></button>`
            ).join('')}
          </div>
          <div class="dock-divider"></div>
          <div class="dock-sizes">
            ${BRUSH_SIZES.map((b, i) =>
              `<button type="button" class="size-pill${(active.brushSize || 4) === b.val && !!active.isHighlighter === !!b.isHigh ? ' selected' : ''}" data-brush-size-idx="${i}" title="${b.label}">${b.label}</button>`
            ).join('')}
          </div>
          <div class="dock-divider"></div>
          <div class="dock-actions">
            <button type="button" class="dock-action-btn" data-action="undo" title="Hoàn tác (Ctrl + Z)">
              <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7v6h6"/><path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13"/></svg>
              <span>Lùi</span>
            </button>
            <button type="button" class="dock-action-btn" data-action="redo" title="Làm lại (Ctrl + Y)">
              <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 7v6h-6"/><path d="M3 17a9 9 0 0 1 9-9 9 9 0 0 1 6 2.3l3 2.7"/></svg>
              <span>Tiến</span>
            </button>
            <button type="button" class="dock-action-btn btn-danger" data-action="clear" title="Xóa toàn bộ hình vẽ">
              <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
              <span>Xóa</span>
            </button>
          </div>
        </div>
      ` : ''

      toolbarHtml = `
        <div class="dock-toolbar">
          <div class="dock-mode-group">
            <button type="button" class="dock-mode-btn${mode === 'text' ? ' active' : ''}" data-mode="text" title="Đánh máy văn bản (Times New Roman)">
              <svg class="dock-svg" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>
              <span>Viết chữ</span>
            </button>
            <button type="button" class="dock-mode-btn${mode === 'draw' ? ' active' : ''}" data-mode="draw" title="Vẽ tay & Hình học thông minh">
              <svg class="dock-svg" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 22s5-1 7-3l11-11a2.828 2.828 0 0 0-4-4L5 15c-2 2-3 7-3 7z"/><path d="m15 5 4 4"/></svg>
              <span>Vẽ hình</span>
            </button>
          </div>
          ${textGroup}
          ${drawGroup}
        </div>
      `
    }

    const eyeIcon = isVisible
      ? '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>'
      : '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" y1="2" x2="22" y2="22"/></svg>'

    dockPanelEl.innerHTML = toolbarHtml + `
      <div class="dock-fabs">
        ${hasNotes ? `
          <button type="button" class="fab-btn fab-toggle${!isVisible ? ' is-hidden' : ''}" data-action="toggle-visible" title="${isVisible ? 'Ẩn tạm thời các tờ note' : 'Hiện lại các tờ note'}">
            ${eyeIcon}
            <span class="fab-badge">${notes.length}</span>
          </button>
        ` : ''}
        <button type="button" class="fab-btn fab-add" data-action="add-note" title="Dán một tờ ghi chú mới vào vị trí này">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15.5 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8.5L15.5 3Z"/><path d="M15 3v6h6"/><line x1="12" y1="11" x2="12" y2="17"/><line x1="9" y1="14" x2="15" y2="14"/></svg>
          <span class="fab-text">Dán Note</span>
        </button>
      </div>
    `

    bindDockEvents()
  }

  function bindDockEvents() {
    if (!dockPanelEl) return
    const active = getActiveNote()

    dockPanelEl.querySelectorAll('[data-fmt]').forEach(btn => {
      btn.addEventListener('mousedown', (e) => {
        e.preventDefault()
        triggerFormat(btn.dataset.fmt)
      })
    })

    dockPanelEl.querySelectorAll('[data-mode]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!active) return
        const m = btn.dataset.mode
        active.mode = m
        if (m === 'draw') { showMathPanel = false; showColorPopover = false } else { showDrawGuide = false }
        saveNotes()
        const ctrl = cardInstances.get(active.id)
        if (ctrl) ctrl.syncMode(m)
        renderDock()
        renderPopovers()
      })
    })

    dockPanelEl.querySelectorAll('[data-theme]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!active) return
        active.colorTheme = btn.dataset.theme
        saveNotes()
        const ctrl = cardInstances.get(active.id)
        if (ctrl) ctrl.refreshVisuals()
        renderDock()
      })
    })

    dockPanelEl.querySelectorAll('[data-draw-tool]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!active) return
        active.drawTool = btn.dataset.drawTool
        saveNotes()
        renderDock()
      })
    })

    dockPanelEl.querySelectorAll('[data-brush-color]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!active) return
        active.brushColor = btn.dataset.brushColor
        active.isHighlighter = false
        if (active.drawTool === 'eraser') active.drawTool = 'freehand'
        saveNotes()
        renderDock()
      })
    })

    dockPanelEl.querySelectorAll('[data-brush-size-idx]').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!active) return
        const obj = BRUSH_SIZES[Number(btn.dataset.brushSizeIdx)]
        if (!obj) return
        active.brushSize = obj.val
        active.isHighlighter = !!obj.isHigh
        saveNotes()
        renderDock()
      })
    })

    const fontSel = dockPanelEl.querySelector('[data-action="font-size"]')
    if (fontSel) {
      fontSel.addEventListener('change', () => {
        if (!active) return
        active.fontSize = Number(fontSel.value) || 18
        saveNotes()
        const ctrl = cardInstances.get(active.id)
        if (ctrl) ctrl.refreshVisuals()
      })
    }

    const bindAction = (act, fn, useMouseDown) => {
      const el = dockPanelEl.querySelector(`[data-action="${act}"]`)
      if (!el) return
      if (useMouseDown) el.addEventListener('mousedown', (e) => { e.preventDefault(); fn() })
      else el.addEventListener('click', fn)
    }

    bindAction('add-note', addNote)
    bindAction('toggle-visible', () => {
      isVisible = !isVisible
      if (!isVisible) { showMathPanel = false; showColorPopover = false; showDrawGuide = false }
      updateLayerVisibility()
      renderDock()
      renderPopovers()
    })
    bindAction('toggle-color', () => {
      showMathPanel = false; showDrawGuide = false; showColorPopover = !showColorPopover
      renderDock(); renderPopovers()
    }, true)
    bindAction('toggle-math', () => {
      if (active && active.mode === 'draw') { active.mode = 'text'; saveNotes(); const c = cardInstances.get(active.id); if (c) c.syncMode('text') }
      showColorPopover = false; showDrawGuide = false; showMathPanel = !showMathPanel
      renderDock(); renderPopovers()
    }, true)
    bindAction('open-cheatsheet', () => {
      if (active && active.mode === 'draw') { active.mode = 'text'; saveNotes(); const c = cardInstances.get(active.id); if (c) c.syncMode('text') }
      showColorPopover = false; showDrawGuide = false; showMathPanel = true; activeMathCat = 'cheatsheet'
      renderDock(); renderPopovers()
    }, true)
    bindAction('toggle-autoshape', () => {
      if (!active) return
      active.autoShape = !(active.autoShape !== false)
      saveNotes(); renderDock()
    })
    bindAction('add-point-label', () => {
      const ctrl = active && cardInstances.get(active.id)
      if (ctrl) ctrl.addPointLabelBox()
    }, true)
    bindAction('toggle-draw-guide', () => {
      showMathPanel = false; showColorPopover = false; showDrawGuide = !showDrawGuide
      renderDock(); renderPopovers()
    })
    bindAction('undo', () => { const ctrl = active && cardInstances.get(active.id); if (ctrl) ctrl.undoCanvas() })
    bindAction('redo', () => { const ctrl = active && cardInstances.get(active.id); if (ctrl) ctrl.redoCanvas() })
    bindAction('clear', () => { const ctrl = active && cardInstances.get(active.id); if (ctrl) ctrl.clearCanvas() })
  }

  function getFilteredMathSymbols() {
    const q = mathSearchQuery.trim().toLowerCase()
    return MathSym.MATH_SYMBOLS.filter(item => {
      const matchCat = activeMathCat === 'all' || activeMathCat === 'cheatsheet' || item.category === activeMathCat
      if (!matchCat) return false
      if (!q) return true
      return item.symbol.toLowerCase().includes(q) ||
        item.cmd.toLowerCase().includes(q) ||
        item.label.toLowerCase().includes(q) ||
        (item.aliases || []).some(a => a.toLowerCase().includes(q))
    })
  }

  function renderPopovers() {
    if (!popoverContainerEl) return
    const active = getActiveNote()
    if (!notes.length || !active || !isVisible) {
      popoverContainerEl.innerHTML = ''
      return
    }

    if (showDrawGuide) {
      popoverContainerEl.innerHTML = `
        <div class="draw-guide-popover">
          <div class="tsp-header">
            <div class="math-pop-title">
              <svg class="math-pop-svg" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="9"/><polygon points="12 7 16.5 15 7.5 15"/></svg>
              <span>Trợ Lý Vẽ Hình Học &amp; Phím Tắt Nhanh</span>
            </div>
            <button type="button" class="math-close-btn" data-close-pop="1"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
          </div>
          <div class="dg-body">
            <div class="dg-highlight-box">
              <strong>Cách 1 (Không cần bấm phím):</strong>
              <div>Khi ở chế độ <strong>Bút tự do</strong>, vẽ đường thẳng, vòng tròn, hình vuông, chữ nhật hoặc tam giác rồi <strong>giữ yên chuột 0.4 giây cuối nét</strong> — nét vẽ tự động biến thành hình chuẩn xác!</div>
            </div>
            <div class="dg-subtitle">Cách 2: Nhấn giữ phím tắt trong lúc kéo chuột vẽ</div>
            <div class="dg-hotkey-list">
              <div class="dg-row"><kbd>Shift</kbd> + Kéo chuột <span>→ Đoạn thẳng chuẩn (khóa góc 15°)</span></div>
              <div class="dg-row"><kbd>C</kbd> <span>→ Hình tròn hoàn hảo</span></div>
              <div class="dg-row"><kbd>V</kbd> <span>→ Hình vuông hoàn hảo</span></div>
              <div class="dg-row"><kbd>R</kbd> <span>→ Hình chữ nhật chuẩn</span></div>
              <div class="dg-row"><kbd>T</kbd> <span>→ Hình tam giác cân / Gối tựa</span></div>
              <div class="dg-row"><kbd>A</kbd> / <kbd>Alt</kbd> <span>→ Mũi tên Vectơ lực (F⃗, P⃗, N⃗, v⃗)</span></div>
              <div class="dg-row"><kbd>Ctrl + T</kbd> / <strong>Nhấp đúp</strong> <span>→ Thêm hộp Text tọa độ điểm (A, B, O...)</span></div>
              <div class="dg-row"><kbd>Ctrl + Z</kbd> / <kbd>Ctrl + Y</kbd> <span>→ Hoàn tác / Làm lại nét vẽ</span></div>
            </div>
          </div>
        </div>
      `
      popoverContainerEl.querySelector('[data-close-pop]').addEventListener('click', () => {
        showDrawGuide = false; renderDock(); renderPopovers()
      })
      return
    }

    if (showColorPopover) {
      popoverContainerEl.innerHTML = `
        <div class="text-style-popover">
          <div class="tsp-header">
            <span>Màu chữ &amp; Tô nền văn bản</span>
            <button type="button" class="math-close-btn" data-close-pop="1"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
          </div>
          <div class="tsp-section">
            <div class="tsp-label">Màu chữ (Bôi đen hoặc chọn để gõ tiếp):</div>
            <div class="tsp-swatches">
              ${TEXT_COLORS.map(tc => `<button type="button" class="tsp-color-dot${activeTextColor === tc.hex ? ' active' : ''}" data-tc="${tc.hex}" style="background-color:${tc.hex}" title="${tc.name}"></button>`).join('')}
              <label class="tsp-custom-color" title="Chọn màu chữ tùy chỉnh">
                <input type="color" value="${activeTextColor}" data-custom-color="1" />
                <span>Tùy chọn</span>
              </label>
            </div>
          </div>
          <div class="tsp-section">
            <div class="tsp-label">Tô dạ quang nền chữ (Highlight):</div>
            <div class="tsp-swatches">
              ${TEXT_HIGHLIGHTS.map(hl =>
                `<button type="button" class="tsp-hl-pill" data-hl="${hl.hex}" style="background-color:${hl.hex === 'transparent' ? '#f8fafc' : hl.hex}" title="${hl.name}">${hl.hex === 'transparent' ? 'Không tô' : 'A'}</button>`
              ).join('')}
            </div>
          </div>
          <div class="tsp-section tsp-row-between">
            <div class="tsp-label">Căn lề &amp; Danh sách:</div>
            <div class="tsp-align-btns">
              <button type="button" class="fmt-btn" data-pfmt="justifyLeft" title="Căn trái"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="15" y2="12"/><line x1="3" y1="18" x2="18" y2="18"/></svg></button>
              <button type="button" class="fmt-btn" data-pfmt="justifyCenter" title="Căn giữa"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="6" y1="12" x2="18" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/></svg></button>
              <button type="button" class="fmt-btn" data-pfmt="insertUnorderedList" title="Danh sách chấm tròn"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="9" y1="6" x2="20" y2="6"/><line x1="9" y1="12" x2="20" y2="12"/><line x1="9" y1="18" x2="20" y2="18"/><circle cx="4.5" cy="6" r="1.2" fill="currentColor"/><circle cx="4.5" cy="12" r="1.2" fill="currentColor"/><circle cx="4.5" cy="18" r="1.2" fill="currentColor"/></svg></button>
              <button type="button" class="fmt-btn" data-pfmt="removeFormat" title="Xóa định dạng"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 7V4h16v3"/><path d="M9 20h6"/><path d="M13 4 8 20"/><line x1="3" y1="3" x2="21" y2="21"/></svg></button>
            </div>
          </div>
        </div>
      `
      const pop = popoverContainerEl.querySelector('.text-style-popover')
      pop.addEventListener('mousedown', (e) => { if (e.target.tagName !== 'INPUT') e.preventDefault() })
      pop.querySelector('[data-close-pop]').addEventListener('click', () => { showColorPopover = false; renderDock(); renderPopovers() })
      pop.querySelectorAll('[data-tc]').forEach(btn => btn.addEventListener('mousedown', (e) => { e.preventDefault(); applyTextColor(btn.dataset.tc); renderPopovers() }))
      const cInp = pop.querySelector('[data-custom-color]')
      if (cInp) cInp.addEventListener('input', () => applyTextColor(cInp.value))
      pop.querySelectorAll('[data-hl]').forEach(btn => btn.addEventListener('mousedown', (e) => { e.preventDefault(); triggerFormat('hiliteColor', btn.dataset.hl) }))
      pop.querySelectorAll('[data-pfmt]').forEach(btn => btn.addEventListener('mousedown', (e) => { e.preventDefault(); triggerFormat(btn.dataset.pfmt) }))
      return
    }

    if (showMathPanel) {
      const filtered = getFilteredMathSymbols()
      const bodyHtml = activeMathCat === 'cheatsheet' ? `
        <div class="cheatsheet-container">
          <div class="cheatsheet-banner">
            <span><strong>Cách gõ lệnh trực tiếp trong tờ Note:</strong> Gõ <code>/tên_lệnh</code> hoặc <code>\\tên_lệnh</code> rồi nhấn <strong>Space</strong>, <strong>Tab</strong> hoặc <strong>Enter</strong>.</span>
          </div>
          ${!mathSearchQuery ? `
            <div class="cheatsheet-groups">
              ${MathSym.CHEATSHEET_RULES.map(grp => `
                <div class="cs-group-card">
                  <div class="cs-group-title">${escHtml(grp.group)}</div>
                  <div class="cs-rule-list">
                    ${grp.items.map(r => `
                      <div class="cs-rule-row">
                        <code class="cs-syntax">${escHtml(r.syntax)}</code>
                        <span class="cs-arrow">→</span>
                        <span class="cs-result">${escHtml(r.result)}</span>
                        <span class="cs-desc">${escHtml(r.desc)}</span>
                      </div>
                    `).join('')}
                  </div>
                </div>
              `).join('')}
            </div>
          ` : ''}
          <div class="cs-table-section">
            <div class="cs-group-title">Danh mục đầy đủ Lệnh Gõ Nhanh (${filtered.length} lệnh — Nhấp để chèn)</div>
            <div class="cs-cmd-table">
              ${filtered.map(item => `
                <button type="button" class="cs-cmd-row" data-insert-sym="${escHtml(item.symbol)}" title="Nhấp để chèn ${escHtml(item.symbol)}">
                  <span class="cs-row-sym">${escHtml(item.symbol)}</span>
                  <div class="cs-row-codes">
                    <code class="cs-row-main-cmd">${escHtml(item.cmd)}</code>
                    ${(item.aliases || []).slice(0, 2).map(al => `<code class="cs-row-alias">${escHtml(al)}</code>`).join('')}
                  </div>
                  <span class="cs-row-label">${escHtml(item.label)}</span>
                </button>
              `).join('')}
            </div>
          </div>
        </div>
      ` : `
        <div class="math-symbol-grid">
          ${filtered.length ? filtered.map(item => `
            <button type="button" class="math-sym-card" data-insert-sym="${escHtml(item.symbol)}" title="${escHtml(item.label)} — Gõ ${escHtml(item.cmd)} + Space hoặc nhấp để chèn">
              <span class="sym-char">${escHtml(item.symbol)}</span>
              <code class="sym-cmd">${escHtml(item.cmd)}</code>
            </button>
          `).join('') : `<div class="math-empty-state">Không tìm thấy ký hiệu phù hợp với "${escHtml(mathSearchQuery)}".</div>`}
        </div>
      `

      popoverContainerEl.innerHTML = `
        <div class="math-cheatsheet-popover">
          <div class="math-pop-header">
            <div class="math-pop-title">
              <svg class="math-pop-svg" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 4H6l6 8-6 8h12"/></svg>
              <span>Ký Hiệu Toán - Cơ Học &amp; Bảng Lệnh Nhanh</span>
            </div>
            <div class="math-pop-actions">
              <button type="button" class="math-quick-tab-btn${activeMathCat === 'cheatsheet' ? ' active' : ''}" data-toggle-cs="1">
                <span>${activeMathCat === 'cheatsheet' ? 'Bảng Ký Hiệu' : 'Cheatsheet Lệnh'}</span>
              </button>
              <button type="button" class="math-close-btn" data-close-pop="1"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
            </div>
          </div>
          <div class="math-pop-controls">
            <div class="math-search-box">
              <svg class="search-svg" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
              <input type="text" class="math-search-input" value="${escHtml(mathSearchQuery)}" placeholder="Tìm ký hiệu hoặc lệnh (vd: alpha, omega, vec, đạo hàm, ^2, <=)..." />
              ${mathSearchQuery ? '<button type="button" class="search-clear-btn" data-clear-q="1">✕</button>' : ''}
            </div>
            <div class="math-cat-tabs">
              ${MathSym.MATH_CATEGORIES.map(cat =>
                `<button type="button" class="math-cat-pill${activeMathCat === cat.id ? ' active' : ''}" data-cat="${cat.id}">${escHtml(cat.name)}</button>`
              ).join('')}
            </div>
          </div>
          <div class="math-pop-body">${bodyHtml}</div>
          <div class="math-pop-footer">
            <span>Mẹo: Gõ <code>/alpha</code>, <code>/omega</code>, <code>/sum</code>, <code>/vF</code>, <code>/vec(F)</code>, <code>/dx</code>, <code>x^2</code>, <code>v_x</code> + <strong>Space</strong> trong tờ note.</span>
          </div>
        </div>
      `

      const pop = popoverContainerEl.querySelector('.math-cheatsheet-popover')
      pop.querySelector('[data-close-pop]').addEventListener('click', () => { showMathPanel = false; renderDock(); renderPopovers() })
      pop.querySelector('[data-toggle-cs]').addEventListener('click', () => {
        activeMathCat = activeMathCat === 'cheatsheet' ? 'all' : 'cheatsheet'
        renderDock(); renderPopovers()
      })
      pop.querySelectorAll('[data-cat]').forEach(btn => {
        btn.addEventListener('click', () => { activeMathCat = btn.dataset.cat; renderDock(); renderPopovers() })
      })
      const qInp = pop.querySelector('.math-search-input')
      if (qInp) {
        qInp.addEventListener('input', () => {
          const pos = qInp.selectionStart
          mathSearchQuery = qInp.value
          renderPopovers()
          const nextInp = popoverContainerEl.querySelector('.math-search-input')
          if (nextInp) { nextInp.focus(); nextInp.setSelectionRange(pos, pos) }
        })
      }
      const clr = pop.querySelector('[data-clear-q]')
      if (clr) clr.addEventListener('click', () => { mathSearchQuery = ''; renderPopovers() })
      pop.querySelectorAll('[data-insert-sym]').forEach(btn => {
        btn.addEventListener('mousedown', (e) => {
          e.preventDefault()
          insertSymbolToActiveNote(btn.dataset.insertSym)
        })
      })
      return
    }

    popoverContainerEl.innerHTML = ''
  }

  function init() {
    if (rootEl) return
    rootEl = document.createElement('div')
    rootEl.className = 'sticky-notes-system'

    layerEl = document.createElement('div')
    layerEl.className = 'notes-canvas-layer'

    popoverContainerEl = document.createElement('div')
    popoverContainerEl.className = 'sticky-popovers-host'

    dockPanelEl = document.createElement('div')
    dockPanelEl.className = 'sticky-dock-panel'

    rootEl.append(layerEl, popoverContainerEl, dockPanelEl)
    document.body.appendChild(rootEl)

    window.addEventListener('resize', () => {
      for (const ctrl of cardInstances.values()) ctrl.reclampPosition()
    })

    loadNotes()
  }

  function setRoute(routePath) {
    currentRoute = routePath || '/'
    showMathPanel = false
    showColorPopover = false
    showDrawGuide = false
    if (!rootEl) init()
    else loadNotes()
  }

  global.EbookStickyNotes = {
    init,
    setRoute,
    addNote
  }
})(window)

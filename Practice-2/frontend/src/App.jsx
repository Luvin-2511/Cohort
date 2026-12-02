import { useState, useCallback, useRef, useEffect } from 'react'
import { Routes, Route, useNavigate, Navigate } from 'react-router-dom'
import axios from 'axios'
import Editor, { loader } from '@monaco-editor/react'
import { gsap } from 'gsap'

loader.config({ paths: { vs: 'https://cdn.jsdelivr.net/npm/monaco-editor@0.45.0/min/vs' } })

import { api, agentApi } from './api'
import FileExplorer from './components/FileExplorer'
import ChatPanel from './components/ChatPanel'
import Terminal from './components/Terminal'
import SettingsPanel from './components/SettingsPanel'
import PublicLanding from './components/PublicLanding'
import StaggerButton from './components/StaggerButton'
import {
  Code2, MonitorPlay, Play, RotateCw, Settings, Search, GitBranch,
  FolderDot, PanelBottom, X, Slash, ChevronLeft, ChevronRight,
  PlaySquare, Blocks, User, Plus, Terminal as TerminalIcon, ExternalLink,
  Monitor, Tablet, Smartphone
} from 'lucide-react'
import './App.css'

/* ── Default settings ── */
const DEFAULT_SETTINGS = {
  theme: 'vscode-dark-plus',
  fontFamily: 'JetBrains Mono',
  fontSize: 13,
  tabSize: 2,
  minimap: true,
  wordWrap: false,
  lineNumbers: true,
  smoothScrolling: true,
  cursorBlinking: true,
  bracketMatching: true,
}

function getLanguage(filename) {
  if (!filename) return 'plaintext'
  const ext = filename.split('.').pop()?.toLowerCase()
  switch (ext) {
    case 'js': case 'jsx': return 'javascript'
    case 'ts': case 'tsx': return 'typescript'
    case 'css': return 'css'
    case 'html': return 'html'
    case 'json': return 'json'
    case 'md': return 'markdown'
    case 'yml': case 'yaml': return 'yaml'
    default: return 'plaintext'
  }
}

function fileIcon(name) {
  if (!name) return <Code2 size={12} />
  if (name.startsWith('.')) return '🔒'
  const ext = name.split('.').pop()?.toLowerCase()
  switch (ext) {
    case 'js': return 'JS'
    case 'jsx': return '⚛'
    case 'ts': return 'TS'
    case 'tsx': return '⚛'
    case 'css': return '🎨'
    case 'html': return '🌐'
    case 'json': return '{}'
    case 'md': return '📝'
    default: return <Code2 size={12} />
  }
}

/* ── Monaco theme definitions ── */
const MONACO_THEMES = {
  'vscode-dark-plus': {
    base: 'vs-dark', inherit: true,
    rules: [
      { token: 'comment', foreground: '6a9955', fontStyle: 'italic' },
      { token: 'keyword', foreground: 'c586c0' },
      { token: 'string', foreground: 'ce9178' },
      { token: 'number', foreground: 'b5cea8' },
      { token: 'type', foreground: '4ec9b0' },
      { token: 'variable', foreground: '9cdcfe' },
      { token: 'function', foreground: 'dcdcaa' },
    ],
    colors: { 'editor.background': '#1e1e1e', 'editor.foreground': '#cccccc' }
  },
  'github-dark': {
    base: 'vs-dark', inherit: true,
    rules: [
      { token: 'keyword', foreground: 'ff7b72' },
      { token: 'string', foreground: 'a5d6ff' },
      { token: 'number', foreground: '79c0ff' },
      { token: 'comment', foreground: '8b949e', fontStyle: 'italic' },
      { token: 'function', foreground: 'd2a8ff' },
    ],
    colors: { 'editor.background': '#0d1117', 'editor.foreground': '#c9d1d9' }
  },
  'one-dark-pro': {
    base: 'vs-dark', inherit: true,
    rules: [
      { token: 'keyword', foreground: 'c678dd' },
      { token: 'string', foreground: '98c379' },
      { token: 'number', foreground: 'd19a66' },
      { token: 'comment', foreground: '5c6370', fontStyle: 'italic' },
      { token: 'function', foreground: '61afef' },
      { token: 'variable', foreground: 'e06c75' },
    ],
    colors: { 'editor.background': '#282c34', 'editor.foreground': '#abb2bf' }
  },
  'monokai': {
    base: 'vs-dark', inherit: true,
    rules: [
      { token: 'keyword', foreground: 'f92672' },
      { token: 'string', foreground: 'e6db74' },
      { token: 'number', foreground: 'ae81ff' },
      { token: 'comment', foreground: '75715e', fontStyle: 'italic' },
      { token: 'function', foreground: 'a6e22e' },
    ],
    colors: { 'editor.background': '#272822', 'editor.foreground': '#f8f8f2' }
  },
  'dracula': {
    base: 'vs-dark', inherit: true,
    rules: [
      { token: 'keyword', foreground: 'ff79c6' },
      { token: 'string', foreground: 'f1fa8c' },
      { token: 'number', foreground: 'bd93f9' },
      { token: 'comment', foreground: '6272a4', fontStyle: 'italic' },
      { token: 'function', foreground: '50fa7b' },
    ],
    colors: { 'editor.background': '#282a36', 'editor.foreground': '#f8f8f2' }
  },
  'vs-light': {
    base: 'vs', inherit: true, rules: [], colors: {}
  },
  'github-light': {
    base: 'vs', inherit: true,
    rules: [
      { token: 'keyword', foreground: 'cf222e' },
      { token: 'string', foreground: '0a3069' },
      { token: 'comment', foreground: '6e7781', fontStyle: 'italic' },
      { token: 'function', foreground: '8250df' },
    ],
    colors: { 'editor.background': '#f6f8fa', 'editor.foreground': '#24292f' }
  },
}

/* ═══════════════════════════════════
   EMBER LANDING (authenticated)
═══════════════════════════════════ */
function Landing({ onStart, user }) {
  const [loading, setLoading] = useState(false)
  const [loadingId, setLoadingId] = useState(null)
  const [error, setError] = useState(null)
  const [projects, setProjects] = useState([])
  const [newProjectTitle, setNewProjectTitle] = useState('')
  const [creating, setCreating] = useState(false)
  const [showCreate, setShowCreate] = useState(false)
  const cursorRef = useRef(null)

  useEffect(() => { fetchProjects() }, [])

  useEffect(() => {
    // Magnetic Cursor Logic for Dashboard
    const cursor = cursorRef.current;
    if (!cursor) return;

    let hasMouse = false;
    const xTo = gsap.quickTo(cursor, "left", { duration: 0.15, ease: "power3" });
    const yTo = gsap.quickTo(cursor, "top", { duration: 0.15, ease: "power3" });

    const onMouseMoveOnce = () => {
      if (!hasMouse) {
        hasMouse = true;
        cursor.classList.add("visible");
        document.body.style.cursor = "none";
      }
    };

    const onMouseMove = (e) => {
      xTo(e.clientX);
      yTo(e.clientY);
      
      const target = e.target;
      if (
        target.closest('a') || 
        target.closest('button') || 
        target.closest('.db-nav-item') || 
        target.closest('.db-project-card') ||
        target.closest('.db-launch-btn')
      ) {
        cursor.classList.add('big');
      } else {
        cursor.classList.remove('big');
      }
    };

    window.addEventListener("mousemove", onMouseMoveOnce, { once: false });
    document.addEventListener("mousemove", onMouseMove);

    const attachHover = () => {
      const interactiveElements = document.querySelectorAll("a, button, .db-nav-item, .db-project-card, .db-launch-btn");
      const handleMouseEnter = () => cursor.classList.add("big");
      const handleMouseLeave = () => cursor.classList.remove("big");
      interactiveElements.forEach((el) => {
        el.addEventListener("mouseenter", handleMouseEnter);
        el.addEventListener("mouseleave", handleMouseLeave);
      });
      return { interactiveElements, handleMouseEnter, handleMouseLeave };
    };
    
    // SVG Based Dashboard Reveal (No Y translates)
    const tl = gsap.timeline();
    tl.fromTo('.db-header-title', { opacity: 0, filter: 'blur(10px)' }, { opacity: 1, filter: 'blur(0px)', duration: 0.1 }, 0)
    tl.fromTo('#db-chromatic-blur', { attr: { stdDeviation: '80 0' } }, { attr: { stdDeviation: '0 0' }, duration: 1.5, ease: 'power4.out' }, 0)
    
    tl.fromTo('.db-header-sub', { opacity: 0 }, { opacity: 1, duration: 0.8 }, 0.2)
    tl.fromTo('#db-smear-blur', { attr: { stdDeviation: '50 0' } }, { attr: { stdDeviation: '0 0' }, duration: 1.5, ease: 'power4.out' }, 0.2)
    
    tl.fromTo('.db-stat-card, .db-project-card', 
      { opacity: 0, filter: 'blur(20px)', rotationX: -15 }, 
      { opacity: 1, filter: 'blur(0px)', rotationX: 0, transformPerspective: 1000, duration: 1.2, stagger: 0.1, ease: 'power4.out' }, 
      0.4
    );

    return () => {
      window.removeEventListener("mousemove", onMouseMoveOnce);
      document.removeEventListener("mousemove", onMouseMove);
      document.body.style.cursor = 'auto';
    };
  }, []);

  const fetchProjects = async () => {
    try {
      const { data } = await api.get('/api/sandbox/projects')
      setProjects(data.projects || [])
    } catch (e) {
      console.error('Failed to fetch projects', e)
    }
  }

  const handleCreateProject = async (e) => {
    e.preventDefault()
    if (!newProjectTitle.trim()) return
    setCreating(true)
    setError(null)
    try {
      const { data } = await api.post('/api/sandbox/project', { title: newProjectTitle })
      setProjects(prev => [...prev, data.project])
      setNewProjectTitle('')
      setShowCreate(false)
    } catch (e) {
      setError(e.response?.data?.message ?? e.message)
    } finally {
      setCreating(false)
    }
  }

  const startSandbox = async (projectId, projectTitle) => {
    setLoadingId(projectId)
    setLoading(true)
    setError(null)
    try {
      const { data } = await api.post('/api/sandbox/start', { projectId })
      onStart({ sandboxId: data.sandboxId, previewUrl: data.previewURL || data.previewUrl, projectName: projectTitle || 'Project' })
    } catch (e) {
      setError(e.response?.data?.message ?? e.message)
      setLoading(false)
      setLoadingId(null)
    }
  }

  const handleLogout = async () => {
    try {
      await api.post('/api/auth/logout')
    } catch (e) {}
    window.location.href = '/'
  }

  const firstName = user?.name?.split(' ')[0] || 'Developer'

  return (
    <div className='db-root'>
      {/* ── SVG FILTERS for Cursor & Reveals ── */}
      <svg style={{ position: 'absolute', width: 0, height: 0, pointerEvents: 'none' }} aria-hidden="true">
        <defs>
          <filter id="goo-db">
            <feGaussianBlur in="SourceGraphic" stdDeviation="8" result="blur" />
            <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -10" result="goo" />
            <feComposite in="SourceGraphic" in2="goo" operator="atop" />
          </filter>

          {/* Chromatic Aberration Burst */}
          <filter id="db-chromatic">
            <feGaussianBlur id="db-chromatic-blur" in="SourceGraphic" stdDeviation="0" result="blurred" />
            <feOffset dx="6" dy="0" in="blurred" result="red-shift" />
            <feOffset dx="-6" dy="0" in="blurred" result="blue-shift" />
            <feOffset dx="0" dy="0" in="blurred" result="green-shift" />
            <feColorMatrix type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" in="red-shift" result="red" />
            <feColorMatrix type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" in="green-shift" result="green" />
            <feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" in="blue-shift" result="blue" />
            <feBlend mode="screen" in="red" in2="green" result="rg" />
            <feBlend mode="screen" in="rg" in2="blue" />
          </filter>

          {/* Horizontal Smear Reveal */}
          <filter id="db-smear">
            <feGaussianBlur id="db-smear-blur" in="SourceGraphic" stdDeviation="0" result="blur" />
            <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -5" />
          </filter>
        </defs>
      </svg>
      
      {/* Custom Cursor */}
      <div className="pl-cursor" ref={cursorRef} style={{ filter: 'url(#goo-db)' }}></div>

      {/* Ambient glow (disabled in CSS, but kept for structure) */}
      <div className='db-glow-1' />
      <div className='db-glow-2' />

      {/* ── Sidebar ── */}
      <aside className='db-sidebar'>
        <div className='db-sidebar-brand'>
          <span className='db-brand-icon'>🔥</span>
          <span className='db-brand-name'>Ember</span>
        </div>
        <nav className='db-sidebar-nav'>
          <div className='db-nav-item db-nav-active'><span>📁</span> Your Projects</div>
          <div className='db-nav-item' onClick={() => setShowCreate(true)}><span>⚡</span> Deploy Sandbox</div>
          <div className='db-nav-item' onClick={handleLogout}><span>🚪</span> Log Out</div>
        </nav>
        <div className='db-sidebar-footer'>
          <img 
            className='db-user-avatar' 
            src={user?.avatar || "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24' fill='none' stroke='rgba(255,255,255,0.6)' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2'%3E%3C/path%3E%3Ccircle cx='12' cy='7' r='4'%3E%3C/circle%3E%3C/svg%3E"} 
            alt={user?.name || "User"} 
            onError={(e) => { e.target.onerror = null; e.target.src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24' fill='none' stroke='rgba(255,255,255,0.6)' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2'%3E%3C/path%3E%3Ccircle cx='12' cy='7' r='4'%3E%3C/circle%3E%3C/svg%3E"; }} 
          />
          <div className='db-user-info'>
            <div className='db-user-name'>{user?.name || 'Developer'}</div>
            <div className='db-user-email'>{user?.email}</div>
          </div>
        </div>
      </aside>

      {/* ── Main content ── */}
      <main className='db-main'>
        {/* Header */}
        <div className='db-header'>
          <div>
            <h1 className='db-header-title' style={{ filter: 'url(#db-chromatic)' }}>Good to see you, {firstName} 👋</h1>
            <p className='db-header-sub' style={{ filter: 'url(#db-smear)' }}>Your cloud sandboxes are ready. Pick up where you left off.</p>
          </div>
          <StaggerButton className='db-btn-new' onClick={() => setShowCreate(true)}>
            + New Project
          </StaggerButton>
        </div>

        {/* Stats strip */}
        <div className='db-stats'>
          <div className='db-stat-card'>
            <div className='db-stat-num'>{projects.length}</div>
            <div className='db-stat-label'>Total Projects</div>
          </div>
          <div className='db-stat-card'>
            <div className='db-stat-num' style={{ color: '#4ade80' }}>Active</div>
            <div className='db-stat-label'>Sandbox Status</div>
          </div>
          <div className='db-stat-card'>
            <div className='db-stat-num'>AI</div>
            <div className='db-stat-label'>Ready to chat</div>
          </div>
        </div>

        {error && <div className='db-error'><span>⚠</span> {error}</div>}

        {/* Projects */}
        <div className='db-section-header'>
          <h2 className='db-section-title'>Your Projects</h2>
          <span className='db-section-count'>{projects.length} project{projects.length !== 1 ? 's' : ''}</span>
        </div>

        {projects.length === 0 ? (
          <div className='db-empty'>
            <div className='db-empty-icon'>🚀</div>
            <h3 className='db-empty-title'>No projects yet</h3>
            <p className='db-empty-sub'>Create your first project and Ember will spin up a live cloud sandbox in seconds.</p>
            <StaggerButton className='db-btn-new' onClick={() => setShowCreate(true)}>+ Create your first project</StaggerButton>
          </div>
        ) : (
          <div className='db-projects-grid'>
            {projects.map(p => (
              <div className='db-project-card' key={p._id}>
                <div className='db-project-icon'>💡</div>
                <div className='db-project-details'>
                  <div className='db-project-name'>{p.title}</div>
                  <div className='db-project-meta'>Cloud sandbox · Click to launch</div>
                </div>
                <div className='db-project-badge'>Ready</div>
                <StaggerButton
                  className='db-launch-btn'
                  onClick={() => startSandbox(p._id, p.title)}
                  disabled={loading}
                >
                  {loadingId === p._id ? 'Starting...' : '▶ Launch IDE'}
                </StaggerButton>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* ── Create modal ── */}
      {showCreate && (
        <div className='db-modal-overlay' onClick={() => setShowCreate(false)}>
          <div className='db-modal' onClick={e => e.stopPropagation()}>
            <h2 className='db-modal-title'>New Project</h2>
            <p className='db-modal-sub'>Name your project and Ember will provision a live sandbox.</p>
            <form onSubmit={handleCreateProject}>
              <input
                className='db-modal-input'
                type='text'
                placeholder='e.g. my-portfolio, todo-app...'
                value={newProjectTitle}
                onChange={e => setNewProjectTitle(e.target.value)}
                autoFocus
              />
              <div className='db-modal-actions'>
                <button type='button' className='db-modal-cancel' onClick={() => setShowCreate(false)}>Cancel</button>
                <StaggerButton type='submit' className='db-btn-new' disabled={creating || !newProjectTitle.trim()}>
                  {creating ? 'Creating...' : 'Create Project'}
                </StaggerButton>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

import SearchPanel from './components/SearchPanel'

/* ═══════════════════════════════════
   CENTER PANEL
═══════════════════════════════════ */
function CenterPanel({ sandboxId, previewUrl, openFiles, activeFile, onTabSelect, onTabClose, editorW, onEditorDragStart, settings, monacoRef, editorRef, onCursorChange, onSelectionChange, onWordCountChange }) {
  const codeCache = useRef({})
  const [code, setCode] = useState('')
  const [codeLoading, setCodeLoading] = useState(false)
  const [savingFiles, setSavingFiles] = useState({})
  const [refreshKey, setRefresh] = useState(0)
  const [iframeLoading, setIframeLoading] = useState(true)
  const [device, setDevice] = useState('desktop')
  const saveTimeouts = useRef({})

  useEffect(() => {
    if (!activeFile || !sandboxId) { setCode(''); return }
    if (codeCache.current[activeFile] !== undefined) {
      setCode(codeCache.current[activeFile]); return
    }
    setCodeLoading(true)
    const p = activeFile.replace(/\\/g, '/')
    agentApi.get(`http://${sandboxId}.agent.localhost/read-files`, { params: { files: p } })
      .then(({ data }) => {
        const arr = Array.isArray(data?.files) ? data.files : []
        const byPath = arr.reduce((acc, obj) => ({ ...acc, ...obj }), {})
        const firstKey = Object.keys(byPath)[0]
        const raw = byPath[`/${p}`] ?? byPath[p] ?? (firstKey ? byPath[firstKey] : null) ?? '// Empty File'
        const final = typeof raw === 'string' ? raw : JSON.stringify(raw, null, 2)
        codeCache.current[activeFile] = final
        setCode(final)
      })
      .catch(err => {
        const msg = `// Could not read ${activeFile}: ${err.message || err}`
        codeCache.current[activeFile] = msg; setCode(msg)
      })
      .finally(() => setCodeLoading(false))
  }, [activeFile, sandboxId])

  const handleEditorChange = value => {
    const val = value ?? ''
    setCode(val)
    if (onWordCountChange) {
      const words = val.trim().split(/\s+/).filter(Boolean).length
      onWordCountChange(words)
    }
    if (!activeFile) return
    codeCache.current[activeFile] = val
    if (!sandboxId) return
    if (saveTimeouts.current[activeFile]) clearTimeout(saveTimeouts.current[activeFile])
    setSavingFiles(s => ({ ...s, [activeFile]: true }))
    saveTimeouts.current[activeFile] = setTimeout(() => {
      const p = activeFile.replace(/\\/g, '/')
      agentApi.patch(`http://${sandboxId}.agent.localhost/update-files`, { updates: [{ file: p, content: val }] })
        .catch(err => console.error('Save failed:', err))
        .finally(() => setSavingFiles(s => ({ ...s, [activeFile]: false })))
    }, 750)
  }

  const handleEditorMount = (editor, monaco) => {
    monacoRef.current = monaco
    if (editorRef) editorRef.current = editor

    // Register all themes
    Object.entries(MONACO_THEMES).forEach(([id, def]) => {
      monaco.editor.defineTheme(id, def)
    })
    monaco.editor.setTheme(settings.theme)

    // Initial word count
    if (onWordCountChange) {
      const val = editor.getValue()
      const words = val.trim().split(/\s+/).filter(Boolean).length
      onWordCountChange(words)
    }

    // Cursor position listener
    editor.onDidChangeCursorPosition(e => {
      if (onCursorChange) {
        onCursorChange({ line: e.position.lineNumber, column: e.position.column })
      }
    })

    // Selection listener
    editor.onDidChangeCursorSelection(e => {
      const model = editor.getModel()
      if (!model) return
      const selection = editor.getSelection()
      if (selection) {
        const text = model.getValueInRange(selection)
        if (onSelectionChange) {
          onSelectionChange(text.length)
        }
      }
    })
  }

  // Keep theme in sync when settings change
  useEffect(() => {
    if (monacoRef.current) {
      monacoRef.current.editor.setTheme(settings.theme)
    }
  }, [settings.theme, monacoRef])

  return (
    <div className='center'>
      {/* Editor Column (Tabs + Code) */}
      <div
        className='editor-card'
        style={{
          flex: !activeFile ? 'none' : 'none',
          width: !activeFile ? 0 : editorW,
          display: !activeFile ? 'none' : 'flex'
        }}
      >
        {/* Tab Bar */}
        <div className='center-tabs'>
          {openFiles.length === 0 ? (
            <div className='center-tab active' style={{ color: 'var(--t2)', cursor: 'default' }}>No file open</div>
          ) : (
            openFiles.map(file => {
              const name = file.split('/').pop()
              return (
                <div key={file} className={`center-tab ${file === activeFile ? 'active' : ''}`} onClick={() => onTabSelect(file)} title={file}>
                  <span className='center-tab-lang'>{fileIcon(name)}</span>
                  <span className='center-tab-filename'>{name}</span>
                  {savingFiles[file] && <span className='center-tab-dot-saving' />}
                  <button className='center-tab-close' onClick={e => { e.stopPropagation(); onTabClose(file) }} title='Close'><X size={14} /></button>
                </div>
              )
            })
          )}
        </div>

        <div className='editor-pane' style={{ flex: 1 }}>
          {codeLoading ? (
            <div className='code-empty'>
              <div className='spin-sm' style={{ width: 24, height: 24, borderTopColor: 'var(--vsc-blue)' }} />
              <div className='code-empty-sub'>Loading {activeFile?.split('/').pop()}...</div>
            </div>
          ) : (
            <Editor
              height='100%'
              theme={settings.theme}
              language={getLanguage(activeFile)}
              value={code}
              onChange={handleEditorChange}
              onMount={handleEditorMount}
              options={{
                fontSize: settings.fontSize,
                fontFamily: `${settings.fontFamily}, monospace`,
                minimap: { enabled: settings.minimap },
                wordWrap: settings.wordWrap ? 'on' : 'off',
                lineNumbers: settings.lineNumbers ? 'on' : 'off',
                smoothScrolling: settings.smoothScrolling,
                cursorBlinking: settings.cursorBlinking ? 'blink' : 'solid',
                matchBrackets: settings.bracketMatching ? 'always' : 'never',
                tabSize: settings.tabSize,
                scrollBeyondLastLine: false,
                automaticLayout: true,
                renderLineHighlight: 'line',
              }}
            />
          )}
        </div>
      </div>

      {activeFile && <div className='resize-w' onMouseDown={onEditorDragStart} style={{ margin: '0 -4px', zIndex: 10 }} />}

      {/* Preview */}
      <div className={`preview-pane ${!activeFile ? 'no-editor' : ''}`}>
        <div className='preview-chrome'>
          <div className='chrome-dots'>
            <div className='chrome-dot r' /><div className='chrome-dot y' /><div className='chrome-dot g' />
          </div>
          <div className='chrome-url'>{previewUrl || 'about:blank'}</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
            {/* Responsive view switcher */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '2px', marginRight: '6px', borderRight: '1px solid var(--b0)', paddingRight: '6px' }}>
              <button
                onClick={() => setDevice('desktop')}
                style={{
                  background: device === 'desktop' ? 'var(--vsc-hover-bg)' : 'none',
                  border: 'none',
                  color: device === 'desktop' ? '#ffffff' : 'var(--t1)',
                  cursor: 'pointer',
                  padding: '4px',
                  borderRadius: '3px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
                title='Desktop Mode'
              >
                <Monitor size={13} />
              </button>
              <button
                onClick={() => setDevice('tablet')}
                style={{
                  background: device === 'tablet' ? 'var(--vsc-hover-bg)' : 'none',
                  border: 'none',
                  color: device === 'tablet' ? '#ffffff' : 'var(--t1)',
                  cursor: 'pointer',
                  padding: '4px',
                  borderRadius: '3px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
                title='Tablet Mode (768px)'
              >
                <Tablet size={13} />
              </button>
              <button
                onClick={() => setDevice('mobile')}
                style={{
                  background: device === 'mobile' ? 'var(--vsc-hover-bg)' : 'none',
                  border: 'none',
                  color: device === 'mobile' ? '#ffffff' : 'var(--t1)',
                  cursor: 'pointer',
                  padding: '4px',
                  borderRadius: '3px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
                title='Mobile Mode (375px)'
              >
                <Smartphone size={13} />
              </button>
            </div>

            <button
              className='chrome-reload'
              onClick={() => {
                if (previewUrl) window.open(previewUrl, '_blank')
              }}
              disabled={!previewUrl}
              title='Open in New Tab (External Preview)'
            >
              <ExternalLink size={13} style={{ display: 'flex', alignItems: 'center' }} />
            </button>
            <button className='chrome-reload' onClick={() => { setIframeLoading(true); setRefresh(k => k + 1) }} disabled={!previewUrl} title='Reload'><RotateCw size={14} /></button>
          </div>
        </div>

        <div
          className='preview-frame'
          style={{
            background: device === 'desktop' ? '#ffffff' : '#141414',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'auto',
            padding: device === 'desktop' ? 0 : '16px',
            height: '100%'
          }}
        >
          {!previewUrl ? (
            <div className='preview-no-url'>
              <div style={{ color: 'var(--b2)' }}><MonitorPlay size={48} strokeWidth={1} /></div>
              <div style={{ fontSize: 13, color: 'var(--t2)' }}>No preview URL</div>
              <div style={{ fontSize: 11, color: 'var(--t2)', marginTop: 4 }}>Start a sandbox to see the live preview</div>
            </div>
          ) : (
            <div
              style={{
                width: device === 'desktop' ? '100%' : device === 'tablet' ? '768px' : '375px',
                height: '100%',
                maxWidth: '100%',
                transition: 'width 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                position: 'relative',
                borderRadius: device === 'desktop' ? '0px' : '8px',
                boxShadow: device === 'desktop' ? 'none' : '0 12px 40px rgba(0,0,0,0.6)',
                border: device === 'desktop' ? 'none' : '6px solid #222222',
                background: '#ffffff',
                overflow: 'hidden'
              }}
            >
              {iframeLoading && <div className='preview-loader'><div className='preview-spin' /></div>}
              <iframe key={refreshKey} src={previewUrl} className='preview-iframe' title='Sandbox Preview' onLoad={() => setIframeLoading(false)} sandbox='allow-scripts allow-same-origin allow-forms allow-popups' />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

/* ═══════════════════════════════════
   IDE SHELL
═══════════════════════════════════ */
function IDE({ sandboxId, previewUrl, projectName, user }) {
  const [openFiles, setOpenFiles] = useState([])
  const [activeFile, setActiveFile] = useState(null)
  const [termH, setTermH] = useState(220)
  const [expW, setExpW] = useState(220)
  const [chatW, setChatW] = useState(300)
  const [editorW, setEditorW] = useState(500)
  const [termOpen, setTermOpen] = useState(true)
  const [chatOpen, setChatOpen] = useState(true)
  const [activeActivity, setActiveActivity] = useState('explorer')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [settings, setSettings] = useState(DEFAULT_SETTINGS)
  const [activeMenu, setActiveMenu] = useState(null)
  const [showAboutModal, setShowAboutModal] = useState(false)

  // Editor states for status bar
  const [cursorPos, setCursorPos] = useState({ line: 1, column: 1 })
  const [selectionLength, setSelectionLength] = useState(0)
  const [wordCount, setWordCount] = useState(0)

  const dragRef = useRef({ dragging: false, type: null, startPos: 0, startVal: 0 })
  const monacoRef = useRef(null)
  const editorRef = useRef(null)

  const handleFileSelect = useCallback(file => {
    setOpenFiles(prev => prev.includes(file) ? prev : [...prev, file])
    setActiveFile(file)
  }, [])

  const handleTabClose = useCallback(file => {
    setOpenFiles(prev => {
      const idx = prev.indexOf(file)
      const next = prev.filter(f => f !== file)
      if (file === activeFile) {
        setActiveFile(next[idx] ?? next[idx - 1] ?? null)
        // Reset editor stats when no file is active
        if (next.length === 0) {
          setCursorPos({ line: 1, column: 1 })
          setSelectionLength(0)
          setWordCount(0)
        }
      }
      return next
    })
  }, [activeFile])

  // Click outside to close menus
  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (!e.target.closest('.vsc-menu-item-wrap')) {
        setActiveMenu(null)
      }
    }
    window.addEventListener('click', handleOutsideClick)
    return () => window.removeEventListener('click', handleOutsideClick)
  }, [])

  // Keyboard shortcuts (e.g. Ctrl+Shift+F for search, Ctrl+Shift+E for explorer)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.ctrlKey && e.shiftKey) {
        if (e.key.toLowerCase() === 'f') {
          e.preventDefault()
          setActiveActivity('search')
        } else if (e.key.toLowerCase() === 'e') {
          e.preventDefault()
          setActiveActivity('explorer')
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  const handleNewFile = async () => {
    const filename = prompt('Enter new file path (e.g. src/utils.js):')
    if (!filename || !filename.trim()) return
    const path = filename.trim()
    try {
      await agentApi.patch(`http://${sandboxId}.agent.localhost/update-files`, {
        updates: [{ file: path, content: '' }]
      })
      // Trigger file explorer reload
      window.dispatchEvent(new CustomEvent('file-tree-refresh'))
      // Automatically open the new file
      handleFileSelect(path)
    } catch (err) {
      alert(`Error creating file: ${err.message || err}`)
    }
  }

  const handleSaveFile = async () => {
    if (editorRef.current && activeFile) {
      const val = editorRef.current.getValue()
      const p = activeFile.replace(/\\/g, '/')
      try {
        await agentApi.patch(`http://${sandboxId}.agent.localhost/update-files`, {
          updates: [{ file: p, content: val }]
        })
      } catch (err) {
        console.error('Manual save failed:', err)
      }
    }
  }

  const handleUndo = () => {
    if (editorRef.current) {
      editorRef.current.trigger('keyboard', 'undo', null)
    }
  }

  const handleRedo = () => {
    if (editorRef.current) {
      editorRef.current.trigger('keyboard', 'redo', null)
    }
  }

  const menus = {
    File: [
      { label: 'New File...', action: handleNewFile },
      { label: 'Save', action: handleSaveFile },
      { type: 'separator' },
      { label: 'Close Editor', action: () => handleTabClose(activeFile) }
    ],
    Edit: [
      { label: 'Undo', action: handleUndo, shortcut: 'Ctrl+Z' },
      { label: 'Redo', action: handleRedo, shortcut: 'Ctrl+Y' }
    ],
    View: [
      { label: 'Toggle Explorer', action: () => setActiveActivity(a => a === 'explorer' ? null : 'explorer') },
      { label: 'Toggle Search', action: () => setActiveActivity(a => a === 'search' ? null : 'search') },
      { label: 'Toggle Terminal', action: () => setTermOpen(t => !t) },
      { label: 'Toggle AI Chat', action: () => setChatOpen(c => !c) }
    ],
    Terminal: [
      { label: 'Clear Terminal', action: () => document.dispatchEvent(new CustomEvent('terminal-clear')) }
    ],
    Help: [
      { label: 'About Exmber', action: () => setShowAboutModal(true) }
    ]
  }

  useEffect(() => {
    const onMove = e => {
      if (!dragRef.current.dragging) return
      const { type, startPos, startVal } = dragRef.current
      if (type === 'term') setTermH(Math.max(80, Math.min(600, startVal + (startPos - e.clientY))))
      else if (type === 'exp') setExpW(Math.max(140, Math.min(600, startVal + (e.clientX - startPos))))
      else if (type === 'chat') setChatW(Math.max(200, Math.min(600, startVal + (startPos - e.clientX))))
      else if (type === 'editor') setEditorW(Math.max(100, Math.min(1200, startVal + (e.clientX - startPos))))
    }
    const onUp = () => { dragRef.current.dragging = false; document.body.style.cursor = 'default' }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
    return () => { window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp) }
  }, [])

  // Derive dynamic breadcrumbs from activeFile
  const breadcrumbs = activeFile ? activeFile.split('/') : []

  return (
    <div className='shell' style={{ animation: 'fadeIn .3s ease' }}>
      {/* Settings Overlay */}
      {settingsOpen && (
        <SettingsPanel settings={settings} onSettingsChange={setSettings} onClose={() => setSettingsOpen(false)} />
      )}

      {/* About Modal */}
      {showAboutModal && (
        <div className='settings-overlay' onClick={() => setShowAboutModal(false)}>
          <div className='settings-panel' style={{ width: '400px' }} onClick={e => e.stopPropagation()}>
            <div className='settings-header'>
              <span className='settings-title'>About Exmber</span>
              <button className='settings-close' onClick={() => setShowAboutModal(false)}><X size={16} /></button>
            </div>
            <div className='settings-body' style={{ textAlign: 'center', gap: '16px', padding: '24px' }}>
              <div style={{
                width: '64px', height: '64px', borderRadius: '12px',
                background: 'linear-gradient(135deg, var(--vsc-blue), #005999)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                margin: '0 auto', color: '#fff', boxShadow: '0 4px 20px rgba(0, 122, 204, 0.3)'
              }}>
                <Code2 size={32} />
              </div>
              <h2 style={{ color: '#fff', fontSize: '18px', fontWeight: 700, margin: '8px 0 2px 0' }}>Exmber</h2>
              <p style={{ fontSize: '12px', color: 'var(--t2)' }}>Version 1.0.0</p>
              <p style={{ fontSize: '13px', color: 'var(--t1)', lineHeight: '1.6' }}>
                A premium, AI-powered browser-based development environment. Fully integrated with file explorer, terminal shell, and live hot-reloading preview.
              </p>
              <div style={{ borderTop: '1px solid var(--b1)', paddingTop: '16px', marginTop: '8px' }}>
                <button className='tb-run-btn' style={{ width: '100%', justifyContent: 'center' }} onClick={() => setShowAboutModal(false)}>
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Topbar */}
      <div className='topbar'>
        <div className='vsc-menu-items' style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          {Object.keys(menus).map(menuKey => (
            <div
              key={menuKey}
              className='vsc-menu-item-wrap'
              style={{ position: 'relative' }}
              onMouseEnter={() => {
                if (activeMenu) setActiveMenu(menuKey)
              }}
            >
              <span
                onClick={(e) => {
                  e.stopPropagation()
                  setActiveMenu(activeMenu === menuKey ? null : menuKey)
                }}
                style={{
                  padding: '4px 8px',
                  borderRadius: '4px',
                  fontSize: '12px',
                  color: 'var(--t0)',
                  cursor: 'pointer',
                  background: activeMenu === menuKey ? 'var(--vsc-hover-bg)' : 'none',
                  display: 'inline-block'
                }}
              >
                {menuKey}
              </span>
              {activeMenu === menuKey && (
                <div
                  className='vsc-dropdown-menu'
                  style={{
                    position: 'absolute',
                    top: '100%',
                    left: 0,
                    background: '#252526',
                    border: '1px solid var(--b1)',
                    borderRadius: '4px',
                    boxShadow: '0 8px 16px rgba(0,0,0,0.4)',
                    padding: '4px 0',
                    zIndex: 1000,
                    minWidth: '160px',
                    display: 'flex',
                    flexDirection: 'column'
                  }}
                >
                  {menus[menuKey].map((item, idx) => (
                    item.type === 'separator' ? (
                      <div key={idx} style={{ height: '1px', background: 'var(--b1)', margin: '4px 0' }} />
                    ) : (
                      <button
                        key={idx}
                        onClick={(e) => {
                          e.stopPropagation()
                          setActiveMenu(null)
                          item.action()
                        }}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: 'var(--t0)',
                          fontSize: '12px',
                          padding: '6px 12px',
                          textAlign: 'left',
                          cursor: 'pointer',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          width: '100%'
                        }}
                        className='vsc-dropdown-item'
                      >
                        <span>{item.label}</span>
                        {item.shortcut && <span style={{ color: 'var(--t2)', fontSize: '10px', marginLeft: '12px' }}>{item.shortcut}</span>}
                      </button>
                    )
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
        <div className='vsc-nav-search'>
          <div className='nav-search-pill'><Search size={12} /><span>Exmber</span></div>
        </div>
        <div className='tb-actions'>
          {!termOpen && (
            <button className='tb-btn' onClick={() => setTermOpen(true)}><PanelBottom size={13} /> Terminal</button>
          )}
          <button className='tb-btn' onClick={() => document.dispatchEvent(new CustomEvent('terminal-clear'))}>
            <Slash size={13} /> Clear
          </button>
        </div>
      </div>

      {/* Body */}
      <div className='body'>
        {/* Activity Bar */}
        <div className='activity-bar'>
          <button className={`act-btn ${activeActivity === 'explorer' ? 'active' : ''}`} title='Explorer (Ctrl+Shift+E)' onClick={() => setActiveActivity(a => a === 'explorer' ? null : 'explorer')}>
            <FolderDot size={20} strokeWidth={1.8} />
          </button>
          <button className={`act-btn ${activeActivity === 'search' ? 'active' : ''}`} title='Search (Ctrl+Shift+F)' onClick={() => setActiveActivity(a => a === 'search' ? null : 'search')}>
            <Search size={20} strokeWidth={1.8} />
          </button>
          <div className='act-spacer' />
          {user && (
            <button className='act-btn' title={`${user.name} (${user.email})`} style={{ padding: 0 }}>
              <img 
                src={user.avatar || "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24' fill='none' stroke='rgba(255,255,255,0.6)' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2'%3E%3C/path%3E%3Ccircle cx='12' cy='7' r='4'%3E%3C/circle%3E%3C/svg%3E"} 
                alt="User avatar" 
                style={{ width: 24, height: 24, borderRadius: '50%', objectFit: 'cover' }} 
                onError={(e) => { e.target.onerror = null; e.target.src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='24' height='24' viewBox='0 0 24 24' fill='none' stroke='rgba(255,255,255,0.6)' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2'%3E%3C/path%3E%3Ccircle cx='12' cy='7' r='4'%3E%3C/circle%3E%3C/svg%3E"; }}
              />
            </button>
          )}
          <button className={`act-btn ${settingsOpen ? 'active' : ''}`} title='Settings' onClick={() => setSettingsOpen(s => !s)}>
            <Settings size={20} strokeWidth={1.8} />
          </button>
        </div>

        {/* Explorer sidebar */}
        {activeActivity === 'explorer' && (
          <>
            <FileExplorer sandboxId={sandboxId} activeFile={activeFile} onFileSelect={handleFileSelect} width={expW} onClose={() => setActiveActivity(null)} projectName={projectName} />
            <div className='resize-w' onMouseDown={e => { dragRef.current = { dragging: true, type: 'exp', startPos: e.clientX, startVal: expW }; document.body.style.cursor = 'col-resize'; e.preventDefault() }} />
          </>
        )}

        {/* Search sidebar */}
        {activeActivity === 'search' && (
          <>
            <SearchPanel sandboxId={sandboxId} onFileSelect={handleFileSelect} width={expW} />
            <div className='resize-w' onMouseDown={e => { dragRef.current = { dragging: true, type: 'exp', startPos: e.clientX, startVal: expW }; document.body.style.cursor = 'col-resize'; e.preventDefault() }} />
          </>
        )}

        {/* Center column */}
        <div className='center-column' style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          {/* Dynamic Breadcrumbs */}
          <div className='vsc-breadcrumbs'>
            {breadcrumbs.length === 0 ? (
              <span style={{ color: 'var(--t3)' }}>No file open</span>
            ) : (
              breadcrumbs.map((crumb, i) => (
                <span key={i} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  {i > 0 && <ChevronRight size={12} style={{ color: 'var(--t3)' }} />}
                  <span className={i === breadcrumbs.length - 1 ? 'active-crumb' : ''}>{crumb}</span>
                </span>
              ))
            )}
          </div>

          <CenterPanel
            sandboxId={sandboxId}
            previewUrl={previewUrl}
            openFiles={openFiles}
            activeFile={activeFile}
            onTabSelect={handleFileSelect}
            onTabClose={handleTabClose}
            editorW={editorW}
            onEditorDragStart={e => { dragRef.current = { dragging: true, type: 'editor', startPos: e.clientX, startVal: editorW }; document.body.style.cursor = 'col-resize'; e.preventDefault() }}
            settings={settings}
            monacoRef={monacoRef}
            editorRef={editorRef}
            onCursorChange={setCursorPos}
            onSelectionChange={setSelectionLength}
            onWordCountChange={setWordCount}
          />

          {/* Terminal */}
          {termOpen && (
            <>
              <div className='resize-h' onMouseDown={e => { dragRef.current = { dragging: true, type: 'term', startPos: e.clientY, startVal: termH }; document.body.style.cursor = 'row-resize'; e.preventDefault() }} style={{ margin: '-4px 0', zIndex: 10 }} />
              <div className='terminal-wrap' style={{ height: termH }}>
                <div className='terminal-head'>
                  <div className='term-head-tabs'>
                    <div className='term-tab active'>Terminal</div>
                  </div>
                  <div className='term-actions'>
                    <button className='term-act-btn' title='Clear' onClick={() => document.dispatchEvent(new CustomEvent('terminal-clear'))}><Slash size={14} /></button>
                    <button className='term-act-btn' title='Close' onClick={() => setTermOpen(false)}><X size={15} /></button>
                  </div>
                </div>
                <div className='terminal-split-body'>
                  <div className='terminal-main-pane'>
                    <Terminal sandboxId={sandboxId} />
                  </div>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Chat resize + panel */}
        {chatOpen && (
          <>
            <div className='resize-w' onMouseDown={e => { dragRef.current = { dragging: true, type: 'chat', startPos: e.clientX, startVal: chatW }; document.body.style.cursor = 'col-resize'; e.preventDefault() }} />
            <ChatPanel sandboxId={sandboxId} activeFile={activeFile} width={chatW} onClose={() => setChatOpen(false)} />
          </>
        )}
      </div>

      {/* Status Bar — all real data */}
      <div className='statusbar'>
        <div className='sb-left'>
          <div className='sb-item active-dot'>● Sandbox active</div>
          {activeFile && (
            <>
              <div className='sb-item'>Ln {cursorPos.line}, Col {cursorPos.column}</div>
              {selectionLength > 0 && <div className='sb-item'>({selectionLength} selected)</div>}
              <div className='sb-item'>{wordCount} words</div>
            </>
          )}
        </div>
        <div className='sb-right'>
          {activeFile && (
            <>
              <div className='sb-item'>Spaces: {settings.tabSize}</div>
              <div className='sb-item'>UTF-8</div>
              <div className='sb-item lang'>
                {getLanguage(activeFile)}
              </div>
            </>
          )}
          <div className='sb-item' style={{ fontFamily: 'var(--font-mono)', fontSize: 10 }}>
            {settings.fontFamily.split(' ')[0]}, {settings.fontSize}px
          </div>
        </div>
      </div>
    </div>
  )
}

/* ═══════════════════════════════════
   ROOT
═══════════════════════════════════ */
export default function App() {
  const [user, setUser] = useState(null)
  const [loadingUser, setLoadingUser] = useState(true)
  const [sandbox, setSandbox] = useState(null)
  const navigate = useNavigate()

  useEffect(() => {
    // Check authentication on mount
    axios.get('/api/auth/me')
      .then((res) => {
        setUser(res.data)
      })
      .catch(() => {
        setUser(null)
      })
      .finally(() => {
        setLoadingUser(false)
      })
  }, [])

  const onStart = useCallback(d => {
    setSandbox(d)
    navigate('/ide')
  }, [navigate])

  if (loadingUser) {
    return <div style={{ display: 'flex', height: '100vh', justifyContent: 'center', alignItems: 'center', background: '#070b14', color: '#fff' }}>Loading...</div>
  }

  return (
    <Routes>
      <Route path="/" element={
        user ? (
          <Landing onStart={onStart} user={user} />
        ) : (
          <PublicLanding />
        )
      } />
      <Route path="/ide" element={
        user && sandbox ? (
          <IDE sandboxId={sandbox.sandboxId} previewUrl={sandbox.previewUrl} projectName={sandbox.projectName} user={user} />
        ) : (
          <Navigate to="/" replace />
        )
      } />
    </Routes>
  )
}

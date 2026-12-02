import { X, Palette, Type, Code2, Layout, Monitor } from 'lucide-react'

const THEMES = [
  { id: 'vscode-dark-plus',   label: 'Dark+',           base: 'vs-dark',  preview: ['#1e1e1e', '#569cd6', '#ce9178'] },
  { id: 'github-dark',        label: 'GitHub Dark',     base: 'vs-dark',  preview: ['#0d1117', '#58a6ff', '#a5d6ff'] },
  { id: 'one-dark-pro',       label: 'One Dark Pro',    base: 'vs-dark',  preview: ['#282c34', '#61afef', '#e06c75'] },
  { id: 'monokai',            label: 'Monokai',         base: 'vs-dark',  preview: ['#272822', '#a6e22e', '#f92672'] },
  { id: 'dracula',            label: 'Dracula',         base: 'vs-dark',  preview: ['#282a36', '#bd93f9', '#ff79c6'] },
  { id: 'vs-light',           label: 'Light+',          base: 'vs',       preview: ['#ffffff', '#0000ff', '#a31515'] },
  { id: 'github-light',       label: 'GitHub Light',    base: 'vs',       preview: ['#f6f8fa', '#0550ae', '#953800'] },
]

const FONTS = [
  { id: 'JetBrains Mono',     label: 'JetBrains Mono'   },
  { id: 'Fira Code',          label: 'Fira Code'         },
  { id: 'Cascadia Code',      label: 'Cascadia Code'     },
  { id: 'Consolas',           label: 'Consolas'          },
  { id: 'Source Code Pro',    label: 'Source Code Pro'   },
  { id: 'Courier New',        label: 'Courier New'       },
  { id: 'monospace',          label: 'System Monospace'  },
]

const FONT_SIZES = [10, 11, 12, 13, 14, 15, 16, 18, 20]
const TAB_SIZES  = [2, 4, 8]

export default function SettingsPanel({ settings, onSettingsChange, onClose }) {
  const set = (key, val) => onSettingsChange({ ...settings, [key]: val })

  return (
    <div className='settings-overlay' onClick={e => { if (e.target === e.currentTarget) onClose() }}>
      <div className='settings-panel'>
        {/* Header */}
        <div className='settings-header'>
          <span className='settings-title'>Settings</span>
          <button className='settings-close' onClick={onClose}><X size={16} /></button>
        </div>

        <div className='settings-body'>
          {/* ── THEME ── */}
          <section className='settings-section'>
            <div className='settings-section-label'>
              <Palette size={13} />
              Editor Theme
            </div>
            <div className='settings-theme-grid'>
              {THEMES.map(t => (
                <button
                  key={t.id}
                  className={`settings-theme-card ${settings.theme === t.id ? 'active' : ''}`}
                  onClick={() => set('theme', t.id)}
                  title={t.label}
                >
                  <div className='theme-preview' style={{ background: t.preview[0] }}>
                    <div className='theme-preview-line' style={{ color: t.preview[1] }}>function</div>
                    <div className='theme-preview-line' style={{ color: t.preview[2] }}>"hello"</div>
                  </div>
                  <span className='theme-label'>{t.label}</span>
                  {settings.theme === t.id && <span className='theme-check'>✓</span>}
                </button>
              ))}
            </div>
          </section>

          {/* ── FONT FAMILY ── */}
          <section className='settings-section'>
            <div className='settings-section-label'>
              <Type size={13} />
              Font Family
            </div>
            <div className='settings-font-list'>
              {FONTS.map(f => (
                <button
                  key={f.id}
                  className={`settings-font-btn ${settings.fontFamily === f.id ? 'active' : ''}`}
                  onClick={() => set('fontFamily', f.id)}
                  style={{ fontFamily: f.id }}
                >
                  {f.label}
                  <span className='font-sample'>abc 123</span>
                </button>
              ))}
            </div>
          </section>

          {/* ── FONT SIZE ── */}
          <section className='settings-section'>
            <div className='settings-section-label'>
              <Code2 size={13} />
              Font Size
            </div>
            <div className='settings-row-group'>
              {FONT_SIZES.map(s => (
                <button
                  key={s}
                  className={`settings-size-btn ${settings.fontSize === s ? 'active' : ''}`}
                  onClick={() => set('fontSize', s)}
                >
                  {s}
                </button>
              ))}
            </div>
          </section>

          {/* ── TAB SIZE ── */}
          <section className='settings-section'>
            <div className='settings-section-label'>
              <Layout size={13} />
              Tab Size
            </div>
            <div className='settings-row-group'>
              {TAB_SIZES.map(s => (
                <button
                  key={s}
                  className={`settings-size-btn ${settings.tabSize === s ? 'active' : ''}`}
                  onClick={() => set('tabSize', s)}
                >
                  {s} spaces
                </button>
              ))}
            </div>
          </section>

          {/* ── EDITOR OPTIONS ── */}
          <section className='settings-section'>
            <div className='settings-section-label'>
              <Monitor size={13} />
              Editor Options
            </div>
            <div className='settings-toggle-list'>
              <label className='settings-toggle'>
                <span>Minimap</span>
                <div
                  className={`toggle-switch ${settings.minimap ? 'on' : ''}`}
                  onClick={() => set('minimap', !settings.minimap)}
                >
                  <div className='toggle-knob' />
                </div>
              </label>
              <label className='settings-toggle'>
                <span>Word Wrap</span>
                <div
                  className={`toggle-switch ${settings.wordWrap ? 'on' : ''}`}
                  onClick={() => set('wordWrap', !settings.wordWrap)}
                >
                  <div className='toggle-knob' />
                </div>
              </label>
              <label className='settings-toggle'>
                <span>Line Numbers</span>
                <div
                  className={`toggle-switch ${settings.lineNumbers ? 'on' : ''}`}
                  onClick={() => set('lineNumbers', !settings.lineNumbers)}
                >
                  <div className='toggle-knob' />
                </div>
              </label>
              <label className='settings-toggle'>
                <span>Smooth Scrolling</span>
                <div
                  className={`toggle-switch ${settings.smoothScrolling ? 'on' : ''}`}
                  onClick={() => set('smoothScrolling', !settings.smoothScrolling)}
                >
                  <div className='toggle-knob' />
                </div>
              </label>
              <label className='settings-toggle'>
                <span>Cursor Blinking</span>
                <div
                  className={`toggle-switch ${settings.cursorBlinking ? 'on' : ''}`}
                  onClick={() => set('cursorBlinking', !settings.cursorBlinking)}
                >
                  <div className='toggle-knob' />
                </div>
              </label>
              <label className='settings-toggle'>
                <span>Bracket Matching</span>
                <div
                  className={`toggle-switch ${settings.bracketMatching ? 'on' : ''}`}
                  onClick={() => set('bracketMatching', !settings.bracketMatching)}
                >
                  <div className='toggle-knob' />
                </div>
              </label>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}

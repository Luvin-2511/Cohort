import { useState, useEffect, useCallback } from 'react'
import { agentApi } from '../api'
import {
  FileCode, FileJson, FileText, FileImage, 
  Lock, Settings as SettingsIcon, FileBox, RefreshCw, Folder as FolderIcon,
  FolderOpen, ChevronRight, ChevronDown, File, MoreHorizontal, X
} from 'lucide-react'

const getIcon = name => {
  if (name.startsWith('.')) return <Lock size={13} style={{ color: '#858585' }} />
  const ext = name.split('.').pop()?.toLowerCase()
  switch (ext) {
    case 'js':
    case 'jsx':
    case 'ts':
    case 'tsx':
      return <FileCode size={13} style={{ color: '#dcdcaa' }} />
    case 'css':
    case 'scss':
      return <FileBox size={13} style={{ color: '#56b6c2' }} />
    case 'html':
      return <FileCode size={13} style={{ color: '#e06c75' }} />
    case 'json':
      return <FileJson size={13} style={{ color: '#d19a66' }} />
    case 'md':
      return <FileText size={13} style={{ color: '#61afef' }} />
    case 'svg':
    case 'png':
    case 'jpg':
    case 'gif':
      return <FileImage size={13} style={{ color: '#c678dd' }} />
    case 'sh':
    case 'yml':
    case 'yaml':
    case 'dockerfile':
      return <SettingsIcon size={13} style={{ color: '#858585' }} />
    default:
      return <File size={13} style={{ color: '#a0a0a0' }} />
  }
}

// Group files into folders recursively
function buildTree (files) {
  const folders = {}
  const roots = []
  files.forEach(f => {
    if (f.includes('/')) {
      const [dir, ...rest] = f.split('/')
      if (!folders[dir]) {
        folders[dir] = []
      }
      folders[dir].push(rest.join('/'))
    } else {
      roots.push(f)
    }
  })
  return { roots, folders }
}

export default function FileExplorer ({ sandboxId, onFileSelect, activeFile, width, onClose, projectName }) {
  const [files, setFiles] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [open, setOpen] = useState({})
  const [outlineOpen, setOutlineOpen] = useState(false)
  const [timelineOpen, setTimelineOpen] = useState(false)
  const [npmOpen, setNpmOpen] = useState(false)

  const fetchFiles = useCallback(async () => {
    if (!sandboxId) return
    setLoading(true)
    setError(null)
    try {
      const { data } = await agentApi.get(
        `http://${sandboxId}.agent.localhost/list-files`
      )
      setFiles(data.files ?? [])
      // Default open top-level folders
      const initialOpen = {}
      ;(data.files ?? []).forEach(f => {
        if (f.includes('/')) {
          initialOpen[f.split('/')[0]] = true
        }
      })
      setOpen(initialOpen)
    } catch (err) {
      setError(`Could not load files: ${err.message || err}`)
    } finally {
      setLoading(false)
    }
  }, [sandboxId])

  useEffect(() => {
    fetchFiles()
  }, [fetchFiles])

  useEffect(() => {
    const handleRefresh = () => fetchFiles()
    window.addEventListener('file-tree-refresh', handleRefresh)
    return () => window.removeEventListener('file-tree-refresh', handleRefresh)
  }, [fetchFiles])

  const toggleFolder = key => setOpen(p => ({ ...p, [key]: !p[key] }))

  const { roots, folders } = buildTree(files)

  return (
    <div className='explorer' style={{ width, minWidth: width, maxWidth: width }}>
      <div className='explorer-head'>
        <span className='explorer-title'>EXPLORER</span>
        <div className='explorer-actions'>
          <button className='explorer-refresh' onClick={fetchFiles} title='Refresh Explorer'>
            <RefreshCw size={12} />
          </button>
          <button className='explorer-refresh' title='More actions'>
            <MoreHorizontal size={12} />
          </button>
          {onClose && (
            <button className='explorer-refresh' onClick={onClose} title='Close Explorer'
              style={{ color: 'var(--t1)' }}>
              <X size={12} />
            </button>
          )}
        </div>
      </div>

      <div className='explorer-folder-header'>
        <ChevronDown size={14} className='folder-header-chevron' />
        <span className='folder-header-name'>{projectName || 'Project'}</span>
      </div>

      <div className='explorer-list'>
        {loading && (
          <div className='explorer-loading'>
            <div className='spin-sm' style={{ borderTopColor: 'var(--vsc-blue)' }} /> Loading project files...
          </div>
        )}
        {error && <div className='explorer-err'>⚠ {error}</div>}
        {!loading && !error && (
          <>
            {Object.entries(folders).map(([dir, children]) => (
              <div key={dir}>
                <div
                  className='folder-item'
                  onClick={() => toggleFolder(dir)}
                >
                  <span className='folder-chevron'>
                    {open[dir] ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                  </span>
                  <span className='folder-icon'>
                    {open[dir] ? <FolderOpen size={14} style={{ color: '#dcb67a' }} /> : <FolderIcon size={14} style={{ color: '#dcb67a' }} />}
                  </span>
                  <span className='folder-name-text'>{dir}</span>
                </div>
                {open[dir] &&
                  children.map(child => {
                    const full = `${dir}/${child}`
                    const isUntracked = child.includes('App') || child.endsWith('.js') || child.endsWith('.json')
                    return (
                      <div
                        key={full}
                        className={`file-item ${activeFile === full ? 'active' : ''}`}
                        style={{ paddingLeft: 28 }}
                        onClick={() => onFileSelect(full)}
                      >
                        <span className='file-icon'>{getIcon(child)}</span>
                        <span className='file-name'>{child}</span>
                        {isUntracked && <span className='git-status-tag untracked'>U</span>}
                      </div>
                    )
                  })}
              </div>
            ))}
            {roots.map(f => {
              const isUntracked = f.includes('package') || f.endsWith('.json') || f.endsWith('.md')
              return (
                <div
                  key={f}
                  className={`file-item ${activeFile === f ? 'active' : ''}`}
                  onClick={() => onFileSelect(f)}
                >
                  <span className='file-icon'>{getIcon(f)}</span>
                  <span className='file-name'>{f}</span>
                  {isUntracked && <span className='git-status-tag untracked'>U</span>}
                </div>
              )
            })}
            {files.length === 0 && !loading && (
              <div className='explorer-loading' style={{ color: 'var(--t2)' }}>
                No files found
              </div>
            )}
          </>
        )}
      </div>

      {/* VS Code Collapsible Accordions at Bottom of Explorer */}
      <div className='explorer-accordions'>
        <div className='accordion-header' onClick={() => setOutlineOpen(!outlineOpen)}>
          {outlineOpen ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
          <span>OUTLINE</span>
        </div>
        <div className='accordion-header' onClick={() => setTimelineOpen(!timelineOpen)}>
          {timelineOpen ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
          <span>TIMELINE</span>
        </div>
        <div className='accordion-header' onClick={() => setNpmOpen(!npmOpen)}>
          {npmOpen ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
          <span>NPM SCRIPTS</span>
        </div>
      </div>
    </div>
  )
}


import { useState, useEffect, useCallback } from 'react'
import { agentApi } from '../api'
import { Search, FileCode, Lock, Settings as SettingsIcon, FileBox, FileText, FileImage, File } from 'lucide-react'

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
      return <FileCode size={13} style={{ color: '#d19a66' }} />
    case 'md':
      return <FileText size={13} style={{ color: '#61afef' }} />
    case 'svg':
    case 'png':
    case 'jpg':
    case 'gif':
      return <FileImage size={13} style={{ color: '#c678dd' }} />
    default:
      return <File size={13} style={{ color: '#a0a0a0' }} />
  }
}

export default function SearchPanel({ sandboxId, onFileSelect, width }) {
  const [query, setQuery] = useState('')
  const [files, setFiles] = useState([])
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState([])

  const fetchFiles = useCallback(async () => {
    if (!sandboxId) return
    setLoading(true)
    try {
      const { data } = await agentApi.get(`http://${sandboxId}.agent.localhost/list-files`)
      setFiles(data.files ?? [])
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [sandboxId])

  useEffect(() => {
    fetchFiles()
  }, [fetchFiles])

  // Filter files based on query
  useEffect(() => {
    if (!query.trim()) {
      setResults([])
      return
    }
    const lower = query.toLowerCase()
    const filtered = files.filter(f => f.toLowerCase().includes(lower))
    setResults(filtered)
  }, [query, files])

  return (
    <div className='explorer' style={{ width, minWidth: width, maxWidth: width }}>
      <div className='explorer-head'>
        <span className='explorer-title'>SEARCH</span>
      </div>
      <div style={{ padding: '10px 14px' }}>
        <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
          <input
            type='text'
            placeholder='Search files by name...'
            value={query}
            onChange={e => setQuery(e.target.value)}
            style={{
              width: '100%',
              background: 'var(--vsc-input-bg)',
              border: '1px solid var(--vsc-input-border)',
              borderRadius: '3px',
              color: 'var(--t0)',
              fontSize: '12px',
              padding: '6px 26px 6px 8px',
              outline: 'none'
            }}
            autoFocus
          />
          <Search size={14} style={{ position: 'absolute', right: 8, color: 'var(--t2)' }} />
        </div>
      </div>
      <div className='explorer-list' style={{ padding: '0 8px' }}>
        {loading && (
          <div className='explorer-loading' style={{ padding: '8px 6px' }}>
            <div className='spin-sm' style={{ borderTopColor: 'var(--vsc-blue)' }} /> Scanning project...
          </div>
        )}
        {!loading && query.trim() && results.length === 0 && (
          <div style={{ padding: '10px 6px', fontSize: '12px', color: 'var(--t2)' }}>
            No results found.
          </div>
        )}
        {!loading && !query.trim() && (
          <div style={{ padding: '10px 6px', fontSize: '12px', color: 'var(--t2)', lineHeight: '1.4' }}>
            Type a filename above to find files in the project.
          </div>
        )}
        {results.map(f => {
          const name = f.split('/').pop()
          const dir = f.includes('/') ? f.substring(0, f.lastIndexOf('/')) : ''
          return (
            <div
              key={f}
              className='file-item'
              onClick={() => onFileSelect(f)}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-start',
                height: 'auto',
                padding: '6px 8px',
                borderRadius: '4px',
                marginBottom: '4px'
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', width: '100%' }}>
                <span style={{ display: 'flex', alignItems: 'center' }}>{getIcon(name)}</span>
                <span className='file-name' style={{ fontWeight: 600 }}>{name}</span>
              </div>
              {dir && (
                <div style={{ fontSize: '10px', color: 'var(--t2)', marginLeft: '19px', marginTop: '2px' }}>
                  {dir}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

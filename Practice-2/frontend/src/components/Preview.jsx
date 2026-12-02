import { useState, useRef } from 'react'

export default function Preview({ previewUrl }) {
  const [loading, setLoading]   = useState(true)
  const [refreshKey, setRefresh] = useState(0)

  const refresh = () => { setLoading(true); setRefresh(k => k + 1) }

  return (
    <div className="preview-area">
      <div className="preview-chrome">
        <div className="preview-chrome-dots">
          <div className="chrome-dot red" />
          <div className="chrome-dot yellow" />
          <div className="chrome-dot green" />
        </div>
        <div className="preview-chrome-url" title={previewUrl || ''}>
          {previewUrl || 'about:blank'}
        </div>
        <button className="preview-chrome-refresh" onClick={refresh} disabled={!previewUrl} title="Refresh">
          ↻
        </button>
      </div>

      <div className="preview-iframe-wrap">
        {!previewUrl ? (
          <div className="preview-empty">
            <div className="preview-empty-icon">⬡</div>
            <div className="preview-empty-text">No preview available</div>
            <div className="preview-empty-sub">Start a sandbox and chat with AI to generate a frontend</div>
          </div>
        ) : (
          <>
            {loading && (
              <div className="preview-loading-overlay">
                <div className="preview-loading-ring" />
              </div>
            )}
            <iframe
              key={refreshKey}
              src={previewUrl}
              className="preview-iframe"
              title="Sandbox Preview"
              onLoad={() => setLoading(false)}
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals"
            />
          </>
        )}
      </div>
    </div>
  )
}

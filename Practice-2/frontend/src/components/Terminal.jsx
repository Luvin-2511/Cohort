export default function Terminal({ sandboxId }) {
  const src = sandboxId
    ? `/terminal.html?sandboxId=${encodeURIComponent(sandboxId)}`
    : '/terminal.html'

  return (
    <iframe
      src={src}
      style={{
        width: '100%',
        height: '100%',
        border: 'none',
        display: 'block',
        background: '#070b14',
      }}
      title="Terminal"
      sandbox="allow-scripts allow-same-origin allow-forms"
    />
  )
}

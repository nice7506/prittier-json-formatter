import './App.css'
import { type ChangeEvent, useCallback, useRef, useState } from 'react'
import Editor, { DiffEditor } from '@monaco-editor/react'
import { formatText, sampleDiffLeft, sampleDiffRight, sampleInput } from './format'

type View = 'home' | 'format' | 'diff'

type HomeScreenProps = {
  onSelect: (view: Exclude<View, 'home'>) => void
}

type FormatterScreenProps = {
  onBack: () => void
}

type DiffScreenProps = {
  onBack: () => void
}

function FormatterScreen({ onBack }: FormatterScreenProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [input, setInput] = useState(sampleInput)
  const [output, setOutput] = useState('')
  const [mode, setMode] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isFormatting, setIsFormatting] = useState(false)

  const handleFormat = useCallback(async () => {
    setIsFormatting(true)
    setError(null)
    try {
      const result = await formatText(input)
      if (result.ok) {
        setOutput(result.formatted)
        setMode(result.mode)
      } else {
        setOutput('')
        setMode(null)
        setError(result.error)
      }
    } finally {
      setIsFormatting(false)
    }
  }, [input])

  const handleInputChange = useCallback((value: string | undefined) => {
    setInput(value ?? '')
  }, [])

  const handleUploadClick = useCallback(() => {
    fileInputRef.current?.click()
  }, [])

  const handleFileChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0]
      if (!file) return

      const reader = new FileReader()
      reader.onload = () => {
        const text = typeof reader.result === 'string' ? reader.result : ''
        setInput(text)
        setOutput('')
        setMode(null)
        setError(null)
      }
      reader.readAsText(file)

      event.target.value = ''
    },
    [],
  )

  const handleCopy = useCallback(async () => {
    if (!output) return
    try {
      await navigator.clipboard.writeText(output)
    } catch {
      // ignore clipboard errors
    }
  }, [output])

  const handleDownload = useCallback(() => {
    if (!output) return
    const blob = new Blob([output], {
      type: 'application/json;charset=utf-8',
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'formatted.json'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }, [output])

  return (
    <div className="app-root">
      <header className="app-header">
        <div>
          <h1 className="app-title">Prettier JSON & Object Formatter</h1>
          <p className="app-subtitle">
            Paste large JSON or object-like structures and format them with
            Prettier in an IDE-style editor.
          </p>
        </div>
        <div className="toolbar">
          <button
            type="button"
            onClick={onBack}
            className="secondary-button"
          >
            Home
          </button>
          <button
            type="button"
            onClick={handleUploadClick}
            className="secondary-button"
          >
            Upload file
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json,.txt,.js,.ts,.log,.config,.yml,.yaml"
            style={{ display: 'none' }}
            onChange={handleFileChange}
          />
          {mode && (
            <span className="mode-badge" aria-label="Detected format">
              {mode}
            </span>
          )}
          <button
            type="button"
            onClick={handleFormat}
            disabled={isFormatting}
            className="primary-button"
          >
            {isFormatting ? 'Formatting…' : 'Format'}
          </button>
          <button
            type="button"
            onClick={handleCopy}
            disabled={!output}
            className="secondary-button"
          >
            Copy output
          </button>
          <button
            type="button"
            onClick={handleDownload}
            disabled={!output}
            className="secondary-button"
          >
            Download output
          </button>
        </div>
      </header>

      <main className="editor-layout">
        <section className="editor-pane">
          <div className="pane-header">
            <h2>Input</h2>
            <span className="pane-description">
              Raw JSON or JS-style object
            </span>
          </div>
          <Editor
            height="100%"
            defaultLanguage="json"
            theme="vs-dark"
            value={input}
            onChange={handleInputChange}
            options={{
              minimap: { enabled: false },
              fontSize: 14,
              wordWrap: 'on',
              scrollBeyondLastLine: false,
              automaticLayout: true,
            }}
          />
        </section>

        <section className="editor-pane">
          <div className="pane-header">
            <h2>Formatted output</h2>
            <span className="pane-description">
              Prettier-formatted JSON / object
            </span>
          </div>
          <Editor
            height="100%"
            defaultLanguage="json"
            theme="vs-dark"
            value={output}
            options={{
              readOnly: true,
              minimap: { enabled: false },
              fontSize: 14,
              wordWrap: 'on',
              scrollBeyondLastLine: false,
              automaticLayout: true,
            }}
          />
        </section>
      </main>

      {error && (
        <div className="error-panel" role="alert">
          <strong>Could not fully format input.</strong>
          <div>{error}</div>
        </div>
      )}
    </div>
  )
}

function DiffScreen({ onBack }: DiffScreenProps) {
  const leftFileInputRef = useRef<HTMLInputElement | null>(null)
  const rightFileInputRef = useRef<HTMLInputElement | null>(null)
  const [left, setLeft] = useState(sampleDiffLeft)
  const [right, setRight] = useState(sampleDiffRight)
  const [leftFormatted, setLeftFormatted] = useState('')
  const [rightFormatted, setRightFormatted] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isComparing, setIsComparing] = useState(false)

  const handleCompare = useCallback(async () => {
    setIsComparing(true)
    setError(null)
    try {
      const [leftResult, rightResult] = await Promise.all([
        formatText(left),
        formatText(right),
      ])

      if (!leftResult.ok) {
        setLeftFormatted('')
        setRightFormatted('')
        setError(`Left: ${leftResult.error}`)
        return
      }
      if (!rightResult.ok) {
        setLeftFormatted('')
        setRightFormatted('')
        setError(`Right: ${rightResult.error}`)
        return
      }

      setLeftFormatted(leftResult.formatted)
      setRightFormatted(rightResult.formatted)
    } finally {
      setIsComparing(false)
    }
  }, [left, right])

  const handleLeftChange = useCallback((value: string | undefined) => {
    setLeft(value ?? '')
  }, [])

  const handleRightChange = useCallback((value: string | undefined) => {
    setRight(value ?? '')
  }, [])

  const handleUploadLeftClick = useCallback(() => {
    leftFileInputRef.current?.click()
  }, [])

  const handleUploadRightClick = useCallback(() => {
    rightFileInputRef.current?.click()
  }, [])

  const handleLeftFileChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0]
      if (!file) return

      const reader = new FileReader()
      reader.onload = () => {
        const text = typeof reader.result === 'string' ? reader.result : ''
        setLeft(text)
        setLeftFormatted('')
      }
      reader.readAsText(file)

      event.target.value = ''
    },
    [],
  )

  const handleRightFileChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0]
      if (!file) return

      const reader = new FileReader()
      reader.onload = () => {
        const text = typeof reader.result === 'string' ? reader.result : ''
        setRight(text)
        setRightFormatted('')
      }
      reader.readAsText(file)

      event.target.value = ''
    },
    [],
  )

  const handleDownloadLeft = useCallback(() => {
    const content = leftFormatted || left
    if (!content) return
    const blob = new Blob([content], {
      type: 'application/json;charset=utf-8',
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'left.json'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }, [left, leftFormatted])

  const handleDownloadRight = useCallback(() => {
    const content = rightFormatted || right
    if (!content) return
    const blob = new Blob([content], {
      type: 'application/json;charset=utf-8',
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'right.json'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }, [right, rightFormatted])

  const original = leftFormatted || left
  const modified = rightFormatted || right

  return (
    <div className="app-root">
      <header className="app-header">
        <div>
          <h1 className="app-title">JSON Diff</h1>
          <p className="app-subtitle">
            Paste two JSON or object-like values and inspect their differences.
          </p>
        </div>
        <div className="toolbar">
          <button
            type="button"
            onClick={onBack}
            className="secondary-button"
          >
            Home
          </button>
          <button
            type="button"
            onClick={handleCompare}
            disabled={isComparing}
            className="primary-button"
          >
            {isComparing ? 'Comparing…' : 'Format & Compare'}
          </button>
        </div>
      </header>

      <main className="diff-main">
        <div className="editor-layout">
          <section className="editor-pane">
            <div className="pane-header">
              <div>
                <h2>Left JSON</h2>
                <span className="pane-description">Original / before</span>
              </div>
              <div className="toolbar">
                <button
                  type="button"
                  onClick={handleUploadLeftClick}
                  className="secondary-button"
                >
                  Upload
                </button>
                <button
                  type="button"
                  onClick={handleDownloadLeft}
                  disabled={!left && !leftFormatted}
                  className="secondary-button"
                >
                  Download
                </button>
                <input
                  ref={leftFileInputRef}
                  type="file"
                  accept=".json,.txt,.js,.ts,.log,.config,.yml,.yaml"
                  style={{ display: 'none' }}
                  onChange={handleLeftFileChange}
                />
              </div>
            </div>
            <Editor
              height="100%"
              defaultLanguage="json"
              theme="vs-dark"
              value={left}
              onChange={handleLeftChange}
              options={{
                minimap: { enabled: false },
                fontSize: 14,
                wordWrap: 'on',
                scrollBeyondLastLine: false,
                automaticLayout: true,
              }}
            />
          </section>

          <section className="editor-pane">
            <div className="pane-header">
              <div>
                <h2>Right JSON</h2>
                <span className="pane-description">Changed / after</span>
              </div>
              <div className="toolbar">
                <button
                  type="button"
                  onClick={handleUploadRightClick}
                  className="secondary-button"
                >
                  Upload
                </button>
                <button
                  type="button"
                  onClick={handleDownloadRight}
                  disabled={!right && !rightFormatted}
                  className="secondary-button"
                >
                  Download
                </button>
                <input
                  ref={rightFileInputRef}
                  type="file"
                  accept=".json,.txt,.js,.ts,.log,.config,.yml,.yaml"
                  style={{ display: 'none' }}
                  onChange={handleRightFileChange}
                />
              </div>
            </div>
            <Editor
              height="100%"
              defaultLanguage="json"
              theme="vs-dark"
              value={right}
              onChange={handleRightChange}
              options={{
                minimap: { enabled: false },
                fontSize: 14,
                wordWrap: 'on',
                scrollBeyondLastLine: false,
                automaticLayout: true,
              }}
            />
          </section>
        </div>

        <section className="editor-pane diff-output-pane">
          <div className="pane-header">
            <h2>Diff</h2>
            <span className="pane-description">
              Differences between formatted values
            </span>
          </div>
          <DiffEditor
            height="100%"
            original={original}
            modified={modified}
            language="json"
            theme="vs-dark"
            options={{
              readOnly: true,
              minimap: { enabled: false },
              fontSize: 14,
              renderSideBySide: true,
              scrollBeyondLastLine: false,
              automaticLayout: true,
            }}
          />
        </section>
      </main>

      {error && (
        <div className="error-panel" role="alert">
          <strong>Could not compare inputs.</strong>
          <div>{error}</div>
        </div>
      )}
    </div>
  )
}

function HomeScreen({ onSelect }: HomeScreenProps) {
  return (
    <div className="app-root home-root">
      <div className="home-content">
        <h1 className="app-title">JSON Tools</h1>
        <p className="app-subtitle">
          Choose between formatting a single JSON/object or diffing two values.
        </p>
        <div className="home-actions">
          <button
            type="button"
            className="primary-button"
            onClick={() => onSelect('format')}
          >
            JSON / Object Formatter
          </button>
          <button
            type="button"
            className="secondary-button"
            onClick={() => onSelect('diff')}
          >
            JSON Diff
          </button>
        </div>
      </div>
    </div>
  )
}

function App() {
  const [view, setView] = useState<View>('home')

  if (view === 'home') {
    return <HomeScreen onSelect={setView} />
  }

  if (view === 'format') {
    return <FormatterScreen onBack={() => setView('home')} />
  }

  return <DiffScreen onBack={() => setView('home')} />
}

export default App

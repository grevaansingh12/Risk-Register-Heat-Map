import { Component, type ErrorInfo, type ReactNode } from 'react'

const KEY = 'harborline-risk-register-v1'

/**
 * Last line of defence: if anything in the register fails to render, show a
 * recovery screen instead of a blank page. The saved data is kept so it can be
 * downloaded and inspected before the register is reset.
 */
export class Guard extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Risk Register failed to render', error, info.componentStack)
  }

  private download = () => {
    let raw = ''
    try {
      raw = localStorage.getItem(KEY) ?? ''
    } catch {
      /* storage unavailable */
    }
    const url = URL.createObjectURL(new Blob([raw], { type: 'application/json' }))
    const a = Object.assign(document.createElement('a'), { href: url, download: 'risk-register-recovered.json' })
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  private reset = () => {
    try {
      localStorage.removeItem(KEY)
    } catch {
      /* storage unavailable */
    }
    window.location.reload()
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main className="recover" role="alert">
        <h1>The register couldn't be displayed.</h1>
        <p>Something in the saved data couldn't be read. Download a copy of it first, then reset to the sample register.</p>
        <p className="recover-actions">
          <button type="button" className="btn" onClick={this.download}>
            Download saved data
          </button>
          <button type="button" className="btn btn-primary" onClick={this.reset}>
            Reset to sample register
          </button>
        </p>
      </main>
    )
  }
}

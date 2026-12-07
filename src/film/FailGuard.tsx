import { Component, type ReactNode } from 'react'

/** Whether this browser can draw the 3D car at all. */
export function webgl() {
  try { return !!document.createElement('canvas').getContext('webgl2') } catch { return false }
}

/** Catches a failed stage chunk or a canvas that cannot start. */
export class FailGuard extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch() { this.props.onError() }
  render() { return this.state.failed ? null : this.props.children }
}

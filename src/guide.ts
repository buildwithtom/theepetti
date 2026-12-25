export type MicStatus = 'off' | 'pending' | 'on' | 'blocked' | 'unavailable'

// Derive the cue from the live microphone. Visits, refills and drawer state
// should never decide whether the user can discover the blow control.
export function micCue(status: MicStatus) {
  switch (status) {
    case 'off':
      return 'Tap mic to blow out the flame'
    case 'pending':
      return 'Allow microphone access'
    case 'blocked':
      return 'Mic blocked. Check site settings'
    case 'unavailable':
      return 'Mic unavailable'
    case 'on':
      return ''
  }
}

export function micStatus(
  supported: boolean,
  pending: boolean,
  listening: boolean,
  blocked: boolean,
): MicStatus {
  if (!supported) return 'unavailable'
  if (pending) return 'pending'
  if (listening) return 'on'
  return blocked ? 'blocked' : 'off'
}

const key = 'theepetti.mic-guide.v1'

// Remember only that the tip was seen. The user turns on the mic each session.
export class MicGuide {
  private seen = false
  private store: Pick<Storage, 'setItem'> | undefined
  constructor(storage: () => Pick<Storage, 'getItem' | 'setItem'> = () => window.localStorage) {
    try {
      const db = storage()
      this.seen = db.getItem(key) === 'seen'
      this.store = db
    } catch {
      // Private browsing can block storage. Keep the flag in memory instead.
    }
  }
  remember() {
    if (this.seen) return
    this.seen = true
    try {
      this.store?.setItem(key, 'seen')
    } catch {
      /* Session flag still applies. */
    }
  }
  shouldShow(open: boolean, available: boolean, enabled: boolean) {
    if (this.seen || !open || !available || enabled) return false
    this.remember()
    return true
  }
}

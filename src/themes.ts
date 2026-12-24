// Dimensions are relative to the original Tiger box. Scale the projection so
// the drawer, strike path and touch rays all follow the same transformation.
export const themes = {
  tiger: {
    name: 'Tiger',
    width: 1,
    depth: 1,
    height: 1,
    striker: 'mesh',
    paper: '#d9b881',
    grit: '#512818',
    ink: '#b27954',
    length: 410,
    thickness: 1,
    head: ['#ff7950', '#bf2c16', '#701409'],
    wood: ['#fff2ca', '#e9c796', '#c69a66', '#a67344', '#6a4025'],
    fire: {
      width: 1,
      height: 1,
      room: '255,123,31',
      halo: '#ff6000',
      core: '#ffae53',
      ember: '#ff6427',
      spark: '#ffe290',
      edge: [1, 0.23, 0.015],
      body: [1, 0.72, 0.09],
    },
  },
  heavy: {
    name: 'Heavy',
    width: 1.04,
    depth: 1.06,
    height: 1.22,
    striker: 'tread',
    paper: '#e6b75a',
    grit: '#211c1a',
    ink: '#a57149',
    length: 437,
    thickness: 1.28,
    head: ['#fff5a6', '#ffb012', '#ae4608'],
    wood: ['#ffd78f', '#e29450', '#bc6333', '#8c3f24', '#4d2016'],
    fire: {
      width: 1.38,
      height: 1.04,
      room: '255,79,8',
      halo: '#ff4000',
      core: '#ff9414',
      ember: '#ff4a0a',
      spark: '#ffce52',
      edge: [1, 0.08, 0.0],
      body: [1, 0.48, 0.015],
    },
  },
  minnal: {
    name: 'Minnal',
    width: 0.96,
    depth: 0.87,
    height: 0.76,
    striker: 'dots',
    paper: '#d8dbc8',
    grit: '#101a35',
    ink: '#83aec4',
    length: 384,
    thickness: 0.77,
    head: ['#ccfeff', '#05bcd3', '#073e83'],
    wood: ['#fffdf3', '#f8efd6', '#d4cbb9', '#a09689', '#54494c'],
    fire: {
      width: 0.84,
      height: 1.23,
      room: '35,141,255',
      halo: '#146dff',
      core: '#63efff',
      ember: '#7ffbff',
      spark: '#ccffff',
      edge: [0.06, 0.21, 1],
      body: [0.02, 0.88, 1],
    },
  },
} as const

export type ThemeId = keyof typeof themes
export type Theme = (typeof themes)[ThemeId]
export const themeIds = Object.keys(themes) as ThemeId[]
const key = 'theepetti.box.v1'
export function readTheme(storage = () => window.localStorage): ThemeId {
  try {
    const value = storage().getItem(key)
    return themeIds.find((id) => id === value) ?? 'tiger'
  } catch {
    return 'tiger'
  }
}
export function rememberTheme(id: ThemeId, storage = () => window.localStorage) {
  try {
    storage().setItem(key, id)
  } catch {
    /* Still usable for this visit. */
  }
}
export function charDistance(theme: Theme, burn: number) {
  return (burn * 430 * theme.length) / 510
}

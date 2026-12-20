export type Reading = { rms: number; crest: number; periodic: boolean }
export function measure(samples: Float32Array, rate: number): Reading

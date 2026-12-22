type Cue = {frame: number; sfx?: string; sfxFrame?: number};
type Range = {startFrame: number; endFrame: number};
export function shotTiming<K extends string>(
  sync: {totalFrames: number; cues: Record<K, Cue>},
  start: NoInfer<K> | number,
  end?: NoInfer<K> | number,
  parent?: Range,
): Range & {
  sequence: {from: number; durationInFrames: number};
  at: (name: K) => number;
  soundAt: (name: K) => number;
};

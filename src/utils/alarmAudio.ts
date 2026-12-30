let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedCtx) {
    sharedCtx = new AudioCtx();
  }
  return sharedCtx;
}

export async function unlockAlarmAudio(): Promise<boolean> {
  const ctx = getAudioContext();
  if (!ctx) return false;
  if (ctx.state === 'suspended') {
    try {
      await ctx.resume();
    } catch {
      return false;
    }
  }
  return ctx.state === 'running';
}

function playTone(
  ctx: AudioContext,
  frequency: number,
  startOffset: number,
  duration: number,
  volume: number,
  type: OscillatorType = 'sine'
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, ctx.currentTime + startOffset);

  gain.gain.setValueAtTime(0.0001, ctx.currentTime + startOffset);
  gain.gain.exponentialRampToValueAtTime(volume, ctx.currentTime + startOffset + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + startOffset + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime + startOffset);
  osc.stop(ctx.currentTime + startOffset + duration + 0.02);
}

export async function playAlarmSound(severity: 'critical' | 'warning' | 'info'): Promise<void> {
  const ctx = getAudioContext();
  if (!ctx) return;
  if (ctx.state === 'suspended') {
    try {
      await ctx.resume();
    } catch {
      return;
    }
  }

  if (severity === 'critical') {
    // Crisp dual-tone NOC alarm (two rapid pairs)
    playTone(ctx, 880, 0, 0.16, 0.16, 'triangle');
    playTone(ctx, 1174, 0.17, 0.18, 0.18, 'triangle');
    playTone(ctx, 880, 0.44, 0.16, 0.16, 'triangle');
    playTone(ctx, 1174, 0.61, 0.22, 0.18, 'triangle');
    return;
  }

  if (severity === 'warning') {
    playTone(ctx, 622, 0, 0.18, 0.11, 'sine');
    playTone(ctx, 494, 0.21, 0.24, 0.1, 'sine');
    return;
  }

  playTone(ctx, 523.25, 0, 0.16, 0.07, 'sine');
}

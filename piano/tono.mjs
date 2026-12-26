const NAMES = ["DO", "DO#", "RE", "RE#", "MI", "FA", "FA#", "SOL", "SOL#", "LA", "LA#", "SI"];

export function rms(samples) {
  let sum = 0;
  for (const sample of samples) sum += sample * sample;
  return Math.sqrt(sum / samples.length);
}

// YIN: difference function and cumulative mean normalisation.
export function detectPitch(samples, sampleRate, threshold = 0.008) {
  if (rms(samples) < threshold) return null;
  const minLag = Math.max(2, Math.floor(sampleRate / 1200));
  const maxLag = Math.min(Math.ceil(sampleRate / 80), Math.floor(samples.length / 2));
  if (maxLag <= minLag) return null;

  const differences = new Float64Array(maxLag + 1);
  const count = samples.length - maxLag;
  let cumulative = 0;
  for (let lag = 1; lag <= maxLag; lag++) {
    let difference = 0;
    for (let i = 0; i < count; i++) {
      const delta = samples[i] - samples[i + lag];
      difference += delta * delta;
    }
    cumulative += difference;
    differences[lag] = cumulative ? difference * lag / cumulative : 1;
  }

  for (let lag = minLag; lag < maxLag; lag++) {
    if (differences[lag] < 0.15) {
      while (lag + 1 <= maxLag && differences[lag + 1] < differences[lag]) lag++;
      const previous = differences[lag - 1];
      const current = differences[lag];
      const next = differences[Math.min(lag + 1, maxLag)];
      const denominator = 2 * (2 * current - next - previous);
      const offset = denominator ? (next - previous) / denominator : 0;
      return sampleRate / (lag + offset);
    }
  }
  return null;
}

export function describePitch(frequency) {
  const midi = Math.round(69 + 12 * Math.log2(frequency / 440));
  const cents = Math.round(1200 * Math.log2(frequency / (440 * 2 ** ((midi - 69) / 12))));
  return { midi, name: `${NAMES[((midi % 12) + 12) % 12]}${Math.floor(midi / 12) - 1}`, cents };
}

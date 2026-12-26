export class Cancion {
  constructor(notes) {
    this.notes = notes;
    this.reset();
  }

  reset(soundingMidi = null, level = 0, time = 0) {
    this.index = 0;
    this.block(soundingMidi, level, time);
  }

  get expected() {
    return this.notes[this.index] ?? null;
  }

  block(midi, level, time) {
    this.blockedMidi = midi;
    this.peak = level;
    this.low = level;
    this.blockedAt = time;
    this.quietFrames = 0;
  }

  advance(midi, level, time) {
    if (this.expected === null) return false;
    this.index++;
    this.block(midi, level, time);
    return true;
  }

  observe(midi, level, time, threshold) {
    if (this.expected === null) return false;

    if (this.blockedMidi !== null) {
      if (level < threshold) {
        this.quietFrames++;
      } else {
        this.quietFrames = 0;
      }

      if (this.quietFrames >= 2 || (midi !== null && midi !== this.blockedMidi)) {
        this.blockedMidi = null;
      } else {
        this.peak = Math.max(this.peak, level);
        this.low = Math.min(this.low, level);
        const newAttack = time - this.blockedAt >= 180 &&
          this.low < this.peak * 0.75 &&
          level > this.low * 1.6 &&
          level - this.low > 0.004;
        if (newAttack && midi === this.blockedMidi) this.blockedMidi = null;
      }
    }

    if (midi !== null && midi === this.expected && midi !== this.blockedMidi) {
      return this.advance(midi, level, time);
    }
    return false;
  }
}

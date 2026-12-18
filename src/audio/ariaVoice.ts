/**
 * Serial Web Speech API narrator wrapper for "Aria" (pt-BR).
 * Cancels cleanly on pause, skip, scene switch, or Modo Ensaio so lines never overlap or repeat.
 */

class AriaVoiceEngine {
  private enabled = true;
  private paused = false;
  private preferredVoice: SpeechSynthesisVoice | null = null;
  private initialized = false;
  private currentText = '';

  private initVoice() {
    if (this.initialized) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    this.initialized = true;

    const pick = () => {
      const voices = window.speechSynthesis.getVoices();
      if (!voices.length) return;
      const ptBr = voices.filter((v) => v.lang.toLowerCase().startsWith('pt-br'));
      const ptAny = voices.filter((v) => v.lang.toLowerCase().startsWith('pt'));
      const pool = ptBr.length ? ptBr : ptAny;
      const femaleHint = pool.find((v) =>
        /luciana|maria|francisca|thalita|vitória|vitoria|camila|fernanda|google português/i.test(v.name)
      );
      this.preferredVoice = femaleHint || pool[0] || voices[0] || null;
    };

    pick();
    if (window.speechSynthesis.onvoiceschanged !== undefined) {
      window.speechSynthesis.onvoiceschanged = pick;
    }
  }

  public setEnabled(on: boolean) {
    this.enabled = on;
    if (!on) this.cancel();
  }

  public speak(text: string, opts?: { rate?: number; pitch?: number }) {
    if (!this.enabled) return;
    const cleaned = text.trim();
    if (!cleaned) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    this.initVoice();
    try {
      // Cancel any previous line so narration stays strictly serial without overlaps
      window.speechSynthesis.cancel();
      this.paused = false;
      this.currentText = cleaned;

      const utter = new SpeechSynthesisUtterance(cleaned);
      utter.lang = 'pt-BR';
      if (this.preferredVoice) {
        utter.voice = this.preferredVoice;
      }
      utter.rate = opts?.rate ?? 1.02;
      utter.pitch = opts?.pitch ?? 1.08;
      utter.volume = 0.95;
      utter.onend = () => {
        if (this.currentText === cleaned) this.currentText = '';
      };
      utter.onerror = () => {
        if (this.currentText === cleaned) this.currentText = '';
      };
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore synthesis restrictions silently
    }
  }

  public pause() {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      if (window.speechSynthesis.speaking && !this.paused) {
        window.speechSynthesis.pause();
        this.paused = true;
      }
    } catch {
      // Ignore
    }
  }

  public resume() {
    if (!this.enabled) {
      this.cancel();
      return;
    }
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      if (this.paused) {
        window.speechSynthesis.resume();
        this.paused = false;
      }
    } catch {
      // Ignore
    }
  }

  public cancel() {
    this.currentText = '';
    this.paused = false;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore
    }
  }
}

export const ariaVoice = new AriaVoiceEngine();

import { useCallback, useEffect, useRef, useState } from 'react';
import { StationConfig, SubStageConfig } from '../data/stations';
import { ShotResult } from '../sim/physics';

export type SpeechStatus = 'idle' | 'playing' | 'paused';
export type SpeechTopic = 'station' | 'technique' | 'tips' | 'result';

export const SPEECH_RATES = [0.75, 0.9, 1.0, 1.15, 1.3] as const;

function sanitizeForSpeech(text: string): string {
  return text
    .replace(/→/g, ' ไปยัง ')
    .replace(/·/g, ' ')
    .replace(/&/g, ' และ ')
    .replace(/\(O\)/g, '')
    .replace(/\(⊗\)/g, '')
    .replace(/\(•\)/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function buildStationNarrationScript(
  station: StationConfig,
  activeStage: SubStageConfig,
): string {
  const objective = station.objectiveBullets.map(sanitizeForSpeech).join(' ');
  const technique = station.techniqueBullets.map(sanitizeForSpeech).join(' ');
  const stageText = `${sanitizeForSpeech(activeStage.title)} ${sanitizeForSpeech(activeStage.description)}`;
  const tips = station.tipsBlocks
    .map((b) => {
      const parts = [b.heading, b.pill, b.body]
        .filter(Boolean)
        .map((p) => sanitizeForSpeech(p!));
      return parts.join(' ');
    })
    .join(' ');

  return [
    `${sanitizeForSpeech(station.title)}.`,
    `เป้าหมายการฝึกซ้อม ${objective}`,
    `${sanitizeForSpeech(station.techniqueTitle)} ${technique}`,
    `รูปแบบที่กำลังฝึก ${stageText}`,
    `เคล็ดลับสำคัญ ${tips}`,
  ].join(' ');
}

export function buildTechniqueNarrationScript(station: StationConfig): string {
  const technique = station.techniqueBullets.map(sanitizeForSpeech).join(' ');
  return `${sanitizeForSpeech(station.techniqueTitle)}. ${technique}`;
}

export function buildTipsNarrationScript(station: StationConfig): string {
  const tips = station.tipsBlocks
    .map((b) =>
      [b.heading, b.pill, b.body]
        .filter(Boolean)
        .map((p) => sanitizeForSpeech(p!))
        .join(' '),
    )
    .join(' ');
  return `${sanitizeForSpeech(station.tipsTitle)}. ${tips}`;
}

export function buildResultNarrationScript(result: ShotResult): string {
  return [
    `ผลการทดลองตีลูก ${sanitizeForSpeech(result.outcomeLabel)}.`,
    `ระยะที่เลือก ${result.distanceMeters} เมตร.`,
    `แรงที่ใช้ ${result.powerPercent} เปอร์เซ็นต์ มุมปล่อย ${result.elevationDeg} องศา.`,
    `ระยะห่างจากเป้าหมาย ${Math.round(result.minDistanceToTarget * 100)} เซนติเมตร.`,
    `คะแนนจำลอง ${result.score} คะแนน.`,
    `คำแนะนำครั้งถัดไป ${sanitizeForSpeech(result.coachingTip)}`,
  ].join(' ');
}

function splitIntoSpeechChunks(text: string, maxLen = 175): string[] {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (!clean) return [];
  if (clean.length <= maxLen) return [clean];

  const sentences = clean
    .split(/(?<=[.!?。])\s+|\s+(?=เป้าหมาย|รูปแบบ|เคล็ดลับ|คำแนะนำ|ระยะที่|คะแนน|1\.|2\.|3\.)/)
    .map((s) => s.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  for (const sentence of sentences) {
    if (sentence.length <= maxLen) {
      chunks.push(sentence);
      continue;
    }
    const words = sentence.split(' ');
    let current = '';
    for (const word of words) {
      if ((current + ' ' + word).trim().length > maxLen && current) {
        chunks.push(current.trim());
        current = word;
      } else {
        current = current ? `${current} ${word}` : word;
      }
    }
    if (current.trim()) chunks.push(current.trim());
  }

  return chunks.length > 0 ? chunks : [clean];
}

export function isWebSpeechSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance !== 'undefined'
  );
}

export function pickBestThaiVoice(
  voices: SpeechSynthesisVoice[],
): SpeechSynthesisVoice | null {
  const thaiVoices = voices.filter((v) =>
    v.lang.toLowerCase().replace('_', '-').startsWith('th'),
  );
  if (thaiVoices.length === 0) return null;

  const preferredKeywords = ['premwadee', 'niwat', 'google', 'kanya', 'narisa', 'thai'];
  const scored = thaiVoices
    .map((voice) => {
      const lower = voice.name.toLowerCase();
      let score = 0;
      if (voice.lang.toLowerCase().replace('_', '-') === 'th-th') score += 20;
      if (voice.localService) score += 8;
      if (voice.default) score += 4;
      preferredKeywords.forEach((kw, idx) => {
        if (lower.includes(kw)) score += 30 - idx * 2;
      });
      return { voice, score };
    })
    .sort((a, b) => b.score - a.score);

  return scored[0]?.voice ?? thaiVoices[0];
}

function getThaiDeviceVoiceHelpMessage(): string {
  return 'ไม่พบเสียงภาษาไทย (th-TH) ในอุปกรณ์หรือเบราว์เซอร์นี้ กรุณาติดตั้งเสียงอ่านภาษาไทยในการตั้งค่าอุปกรณ์ (Windows/Edge: Settings > Time & language > Speech, Android: การตั้งค่า > การเข้าถึง > การอ่านออกเสียงข้อความ, iOS: การตั้งค่า > การช่วยการเข้าถึง > เสียงพูด > เสียง > ไทย)';
}

function mapSpeechErrorToThai(errorCode: string): string {
  switch (errorCode) {
    case 'not-allowed':
      return 'เบราว์เซอร์ยังไม่อนุญาตให้เล่นเสียงอัตโนมัติ กรุณากดปุ่ม "ฟังคำอธิบาย" ด้วยตนเองอีกครั้ง หรือตรวจสอบสิทธิ์เสียงของเว็บไซต์';
    case 'language-unavailable':
    case 'voice-unavailable':
      return getThaiDeviceVoiceHelpMessage();
    case 'synthesis-unavailable':
    case 'synthesis-failed':
      return 'ระบบสังเคราะห์เสียงของเบราว์เซอร์ไม่พร้อมใช้งานในขณะนี้ กรุณาลองรีเฟรชหน้าเว็บหรือเปลี่ยนไปใช้ Chrome / Edge';
    case 'audio-busy':
    case 'audio-hardware':
      return 'อุปกรณ์เสียงกำลังไม่ว่างหรือถูกใช้งานอยู่ กรุณาตรวจสอบลำโพงหรือปิดแท็บอื่นแล้วลองใหม่';
    case 'network':
      return 'ไม่สามารถเชื่อมต่อเสียงอ่านออนไลน์ของเบราว์เซอร์ได้ กรุณาตรวจสอบอินเทอร์เน็ตหรือเลือกใช้เสียงภาษาไทยแบบออฟไลน์ในอุปกรณ์';
    default:
      return `เกิดข้อผิดพลาดจากระบบเสียงของเบราว์เซอร์ (${errorCode || 'unknown'})`;
  }
}

export function useStationSpeech(
  station: StationConfig,
  activeStage: SubStageConfig,
) {
  const [status, setStatus] = useState<SpeechStatus>('idle');
  const [activeTopic, setActiveTopic] = useState<SpeechTopic | null>(null);
  const [rate, setRate] = useState<number>(1.0);
  const [error, setError] = useState<string | null>(null);
  const [availableThaiVoiceName, setAvailableThaiVoiceName] = useState<string | null>(null);
  const [hasCheckedVoices, setHasCheckedVoices] = useState(false);

  const sessionIdRef = useRef(0);
  const rateRef = useRef(rate);
  rateRef.current = rate;

  const chunksRef = useRef<string[]>([]);
  const chunkIndexRef = useRef(0);
  const currentTopicRef = useRef<SpeechTopic | null>(null);
  const voiceRef = useRef<SpeechSynthesisVoice | null>(null);

  const refreshVoices = useCallback((): {
    voices: SpeechSynthesisVoice[];
    thaiVoice: SpeechSynthesisVoice | null;
  } => {
    if (!isWebSpeechSupported()) {
      return { voices: [], thaiVoice: null };
    }
    const voices = window.speechSynthesis.getVoices();
    const thaiVoice = pickBestThaiVoice(voices);
    voiceRef.current = thaiVoice;
    if (voices.length > 0) {
      setHasCheckedVoices(true);
      setAvailableThaiVoiceName(thaiVoice?.name ?? null);
    }
    return { voices, thaiVoice };
  }, []);

  useEffect(() => {
    if (!isWebSpeechSupported()) return;
    refreshVoices();
    const handleVoicesChanged = () => {
      refreshVoices();
    };
    window.speechSynthesis.addEventListener?.('voiceschanged', handleVoicesChanged);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', handleVoicesChanged);
    };
  }, [refreshVoices]);

  const stop = useCallback(() => {
    sessionIdRef.current += 1;
    chunksRef.current = [];
    chunkIndexRef.current = 0;
    currentTopicRef.current = null;
    if (isWebSpeechSupported()) {
      try {
        window.speechSynthesis.cancel();
      } catch (err) {
        console.warn('[TTS] Failed to cancel speechSynthesis:', err);
      }
    }
    setStatus('idle');
    setActiveTopic(null);
  }, []);

  // Cancel speech cleanly on station/stage change or page exit
  useEffect(() => {
    stop();
    setError(null);
  }, [station.id, activeStage.id, stop]);

  useEffect(() => {
    const handlePageHide = () => {
      if (isWebSpeechSupported()) {
        window.speechSynthesis.cancel();
      }
    };
    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('beforeunload', handlePageHide);
    return () => {
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('beforeunload', handlePageHide);
      handlePageHide();
    };
  }, []);

  const rateChangedWhilePausedRef = useRef(false);

  const speakChunkAt = useCallback(
    (index: number, sessionId: number) => {
      if (sessionId !== sessionIdRef.current) return;
      if (!isWebSpeechSupported()) return;

      const chunks = chunksRef.current;
      if (index >= chunks.length) {
        chunksRef.current = [];
        chunkIndexRef.current = 0;
        currentTopicRef.current = null;
        rateChangedWhilePausedRef.current = false;
        setStatus('idle');
        setActiveTopic(null);
        return;
      }

      chunkIndexRef.current = index;
      const chunkText = chunks[index];
      const utterance = new window.SpeechSynthesisUtterance(chunkText);
      utterance.lang = 'th-TH';
      utterance.rate = rateRef.current;
      utterance.pitch = 1.0;
      utterance.volume = 1.0;

      if (voiceRef.current) {
        utterance.voice = voiceRef.current;
      }

      utterance.onstart = () => {
        if (sessionId !== sessionIdRef.current) return;
        setStatus('playing');
      };

      utterance.onend = () => {
        if (sessionId !== sessionIdRef.current) return;
        speakChunkAt(index + 1, sessionId);
      };

      utterance.onerror = (event: SpeechSynthesisErrorEvent) => {
        if (sessionId !== sessionIdRef.current) return;
        // Ignore expected cancellation/interruption events
        if (event.error === 'canceled' || event.error === 'interrupted') {
          return;
        }
        console.error('[TTS] SpeechSynthesisUtterance error:', {
          error: event.error,
          chunkIndex: index,
          lang: utterance.lang,
          voice: utterance.voice?.name ?? 'browser-default',
        });
        sessionIdRef.current += 1;
        setStatus('idle');
        setActiveTopic(null);
        setError(mapSpeechErrorToThai(event.error));
      };

      try {
        if (window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
        }
        window.speechSynthesis.speak(utterance);
      } catch (err) {
        console.error('[TTS] window.speechSynthesis.speak threw an error:', err);
        sessionIdRef.current += 1;
        setStatus('idle');
        setActiveTopic(null);
        setError('ไม่สามารถเริ่มเล่นเสียงบรรยายได้ กรุณาตรวจสอบการตั้งค่าเสียงของเบราว์เซอร์');
      }
    },
    [],
  );

  const waitForVoicesIfNeeded = useCallback(async () => {
    const initial = refreshVoices();
    if (initial.voices.length > 0) return initial;

    await new Promise<void>((resolve) => {
      let done = false;
      const finish = () => {
        if (done) return;
        done = true;
        window.speechSynthesis.removeEventListener?.('voiceschanged', finish);
        resolve();
      };
      window.speechSynthesis.addEventListener?.('voiceschanged', finish);
      window.setTimeout(finish, 300);
    });

    return refreshVoices();
  }, [refreshVoices]);

  const speak = useCallback(
    async (text: string, topic: SpeechTopic) => {
      setError(null);
      rateChangedWhilePausedRef.current = false;

      if (!isWebSpeechSupported()) {
        const msg =
          'เบราว์เซอร์นี้ไม่รองรับการอ่านออกเสียงผ่าน Web Speech API กรุณาใช้งานผ่าน Google Chrome, Microsoft Edge หรือ Safari รุ่นล่าสุด';
        console.error('[TTS] Web Speech API (window.speechSynthesis) is not supported.');
        setError(msg);
        return;
      }

      const trimmed = text.trim();
      if (!trimmed) {
        setError('ไม่พบข้อความสำหรับอ่านออกเสียง');
        return;
      }

      // Cancel any prior utterance to prevent overlapping speech
      const nextSessionId = ++sessionIdRef.current;
      try {
        window.speechSynthesis.cancel();
        if (window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
        }
      } catch (err) {
        console.warn('[TTS] cancel before speak warning:', err);
      }

      const { voices, thaiVoice } = await waitForVoicesIfNeeded();
      if (nextSessionId !== sessionIdRef.current) return;

      if (voices.length > 0 && !thaiVoice) {
        console.warn(
          '[TTS] No Thai voice (th-TH) detected. Available voices:',
          voices.map((v) => `${v.name} (${v.lang})`),
        );
        setError(getThaiDeviceVoiceHelpMessage());
        return;
      }

      console.info('[TTS] Starting Thai speech synthesis:', {
        topic,
        voice: thaiVoice ? `${thaiVoice.name} (${thaiVoice.lang})` : 'system-default th-TH',
        rate: rateRef.current,
      });

      const chunks = splitIntoSpeechChunks(trimmed);
      chunksRef.current = chunks;
      chunkIndexRef.current = 0;
      currentTopicRef.current = topic;
      setActiveTopic(topic);
      setStatus('playing');

      speakChunkAt(0, nextSessionId);
    },
    [speakChunkAt, waitForVoicesIfNeeded],
  );

  const pause = useCallback(() => {
    if (!isWebSpeechSupported() || status !== 'playing') return;
    try {
      window.speechSynthesis.pause();
      setStatus('paused');
    } catch (err) {
      console.error('[TTS] Failed to pause speechSynthesis:', err);
    }
  }, [status]);

  const resume = useCallback(() => {
    if (!isWebSpeechSupported() || status !== 'paused') return;
    if (rateChangedWhilePausedRef.current && chunksRef.current.length > 0) {
      rateChangedWhilePausedRef.current = false;
      const nextSessionId = ++sessionIdRef.current;
      window.speechSynthesis.cancel();
      if (window.speechSynthesis.paused) {
        window.speechSynthesis.resume();
      }
      setStatus('playing');
      speakChunkAt(chunkIndexRef.current, nextSessionId);
      return;
    }
    try {
      window.speechSynthesis.resume();
      setStatus('playing');
    } catch (err) {
      console.error('[TTS] Failed to resume speechSynthesis:', err);
      // Fallback: re-speak from current chunk if browser resume failed
      const nextSessionId = ++sessionIdRef.current;
      window.speechSynthesis.cancel();
      speakChunkAt(chunkIndexRef.current, nextSessionId);
    }
  }, [speakChunkAt, status]);

  const changeRate = useCallback(
    (nextRate: number) => {
      setRate(nextRate);
      rateRef.current = nextRate;
      if (status === 'paused') {
        rateChangedWhilePausedRef.current = true;
      }
      // If currently playing, apply new speed immediately from current chunk
      if (status === 'playing' && chunksRef.current.length > 0) {
        const nextSessionId = ++sessionIdRef.current;
        try {
          window.speechSynthesis.cancel();
        } catch {
          // ignore
        }
        speakChunkAt(chunkIndexRef.current, nextSessionId);
      }
    },
    [speakChunkAt, status],
  );

  const toggleStationPlay = useCallback(() => {
    if (status === 'playing' && activeTopic === 'station') {
      pause();
      return;
    }
    if (status === 'paused' && activeTopic === 'station') {
      resume();
      return;
    }
    const script = buildStationNarrationScript(station, activeStage);
    void speak(script, 'station');
  }, [activeStage, activeTopic, pause, resume, speak, station, status]);

  return {
    supported: isWebSpeechSupported(),
    status,
    activeTopic,
    rate,
    error,
    hasCheckedVoices,
    availableThaiVoiceName,
    speak,
    toggleStationPlay,
    pause,
    resume,
    stop,
    changeRate,
    clearError: () => setError(null),
  };
}

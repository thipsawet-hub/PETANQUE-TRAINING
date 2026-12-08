import { useCallback, useEffect, useRef, useState } from 'react';
import { StationConfig, SubStageConfig } from '../data/stations';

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
      const parts = [b.heading, b.pill, b.body].filter(Boolean).map((p) => sanitizeForSpeech(p!));
      return parts.join(' ');
    })
    .join(' ');

  return [
    `${sanitizeForSpeech(station.title)}.`,
    `เป้าหมายการฝึกซ้อม: ${objective}`,
    `${sanitizeForSpeech(station.techniqueTitle)}: ${technique}`,
    `รูปแบบที่กำลังฝึก: ${stageText}`,
    `เคล็ดลับสำคัญ: ${tips}`,
  ].join(' ');
}

export function useStationAudio(station: StationConfig, activeStage: SubStageConfig) {
  const [isLoading, setIsLoading] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const cacheRef = useRef<Map<string, string>>(new Map());
  const requestIdRef = useRef(0);

  const stop = useCallback(() => {
    requestIdRef.current += 1;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    setIsLoading(false);
    setIsPlaying(false);
  }, []);

  // Stop audio automatically when switching station or sub-stage
  useEffect(() => {
    stop();
    setError(null);
  }, [station.id, activeStage.id, stop]);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  const togglePlay = useCallback(async () => {
    if (isPlaying || isLoading) {
      stop();
      return;
    }

    setError(null);
    const cacheKey = `station-${station.id}-${activeStage.id}`;
    const currentReqId = ++requestIdRef.current;

    try {
      let base64Audio = cacheRef.current.get(cacheKey);

      if (!base64Audio) {
        setIsLoading(true);
        const text = buildStationNarrationScript(station, activeStage);
        const res = await fetch('/api/tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text, cacheKey }),
        });

        const payload = (await res.json().catch(() => ({}))) as {
          audioBase64?: string;
          error?: string;
        };

        if (currentReqId !== requestIdRef.current) return;

        if (!res.ok || !payload.audioBase64) {
          throw new Error(payload.error || 'ไม่สามารถสร้างเสียงอธิบายได้');
        }

        base64Audio = payload.audioBase64;
        cacheRef.current.set(cacheKey, base64Audio);
      }

      if (currentReqId !== requestIdRef.current) return;

      const audio = new Audio(`data:audio/wav;base64,${base64Audio}`);
      audioRef.current = audio;

      audio.onended = () => {
        if (audioRef.current === audio) {
          audioRef.current = null;
          setIsPlaying(false);
        }
      };

      audio.onerror = () => {
        if (audioRef.current === audio) {
          audioRef.current = null;
          setIsPlaying(false);
          setError('ไม่สามารถเล่นไฟล์เสียงได้');
        }
      };

      setIsLoading(false);
      setIsPlaying(true);
      await audio.play();
    } catch (err: unknown) {
      if (currentReqId !== requestIdRef.current) return;
      setIsLoading(false);
      setIsPlaying(false);
      setError(err instanceof Error ? err.message : 'เกิดข้อผิดพลาดในการเล่นเสียง');
    }
  }, [activeStage, isLoading, isPlaying, station, stop]);

  return {
    isLoading,
    isPlaying,
    error,
    togglePlay,
    stop,
    clearError: () => setError(null),
  };
}

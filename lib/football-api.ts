import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';

export const API_KEY_DEFAULT = '61f3daf8b3a146bfa374dc644a6bf8c5';
const API_DIRECT = 'https://api.football-data.org/v4';
const API_WEB = '/api-football';

export const LIGAS = [
  { code: 'WC',  label: 'Mundial',    emoji: '🏆' },
  { code: 'CL',  label: 'Champions',  emoji: '⭐' },
  { code: 'PL',  label: 'Premier',    emoji: '🏴󠁧󠁢󠁥󠁮󠁧󠁿' },
  { code: 'PD',  label: 'La Liga',    emoji: '🇪🇸' },
  { code: 'BL1', label: 'Bundesliga', emoji: '🇩🇪' },
  { code: 'SA',  label: 'Serie A',    emoji: '🇮🇹' },
  { code: 'FL1', label: 'Ligue 1',    emoji: '🇫🇷' },
] as const;

export const C = {
  BG: '#080C14',
  CARD: '#0F1623',
  CARD2: '#161E2E',
  BORDER: '#1E2D45',
  PRIMARY: '#3B82F6',
  ACCENT: '#10B981',
  YELLOW: '#F59E0B',
  RED: '#EF4444',
  LIVE: '#EF4444',
  PURPLE: '#8B5CF6',
  TEXT: '#F1F5F9',
  TEXT_SEC: '#64748B',
  TEXT_DIM: '#2D3F55',
  API_BLUE: '#2563EB',
};

export interface Partido {
  id: number;
  homeTeam: { name: string; shortName: string; tla: string; crest?: string };
  awayTeam: { name: string; shortName: string; tla: string; crest?: string };
  utcDate: string;
  status: string;
  minute?: number;
  score: {
    fullTime: { home: number | null; away: number | null };
    halfTime?: { home: number | null; away: number | null };
  };
  competition: { name: string; emblem?: string; code?: string };
  matchday?: number;
  venue?: string;
  group?: string;
  referees?: { name: string }[];
}

export interface StandingRow {
  position: number;
  team: { name: string; shortName: string; tla?: string; crest?: string };
  points: number;
  playedGames: number;
  won: number;
  draw: number;
  lost: number;
  goalDifference: number;
}

export interface StandingGroup {
  group: string;
  table: StandingRow[];
}

export interface Scorer {
  player: { name: string; nationality: string };
  team: { shortName: string; crest?: string; tla?: string };
  goals: number;
  assists: number | null;
  penalties: number | null;
}

let _throttleUntil = 0;

function apiBase() {
  return Platform.OS === 'web' ? API_WEB : API_DIRECT;
}

export async function apiFetch<T>(path: string, apiKey: string): Promise<T> {
  const now = Date.now();
  if (now < _throttleUntil) {
    const wait = Math.ceil((_throttleUntil - now) / 1000);
    throw new Error(`Límite alcanzado. Espera ${wait}s.`);
  }

  const res = await fetch(`${apiBase()}${path}`, {
    headers: { 'X-Auth-Token': apiKey },
  });

  const remaining = res.headers.get('X-Requests-Available-Minute');
  const reset = res.headers.get('X-RequestCounter-Reset');
  if (remaining !== null && parseInt(remaining, 10) <= 1 && reset) {
    _throttleUntil = Date.now() + parseInt(reset, 10) * 1000;
  }

  if (!res.ok) {
    if (res.status === 429) {
      _throttleUntil = Date.now() + 61000;
      throw new Error('Límite de peticiones. Reintenta en 1 min.');
    }
    if (res.status === 403) {
      throw new Error('Sin acceso a este recurso con tu API key.');
    }
    let msg = `Error ${res.status}`;
    try {
      const err = await res.json();
      if (err?.message) msg = err.message;
    } catch {
      /* ignore */
    }
    throw new Error(msg);
  }

  return res.json();
}

export function useFetch<T>(path: string, apiKey: string) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const run = useCallback(async () => {
    if (!apiKey.trim()) {
      setError('Configura tu API key en Ajustes.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const json = await apiFetch<T>(path, apiKey);
      setData(json);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error de red');
    } finally {
      setLoading(false);
    }
  }, [path, apiKey]);

  useEffect(() => {
    run();
  }, [run]);

  return { data, loading, error, refetch: run };
}

export function fmtDateApi(iso: string) {
  const d = new Date(iso);
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  const hours = String(d.getHours()).padStart(2, '0');
  const mins = String(d.getMinutes()).padStart(2, '0');
  return { date: `${day}/${month}/${year}`, time: `${hours}h${mins}` };
}

export function statusApiLabel(status: string) {
  if (status === 'IN_PLAY') return 'IN_PLAY';
  if (status === 'PAUSED') return 'PAUSED';
  if (status === 'FINISHED') return 'FINISHED';
  if (status === 'TIMED' || status === 'SCHEDULED') return 'TIMED';
  return status;
}

export function statusDisplay(partido: Partido) {
  if (partido.status === 'IN_PLAY') return partido.minute ? `${partido.minute}'` : 'EN VIVO';
  if (partido.status === 'PAUSED') return 'DESCANSO';
  if (partido.status === 'FINISHED') return 'FINISHED';
  if (partido.status === 'TIMED' || partido.status === 'SCHEDULED') return 'TIMED';
  return partido.status;
}

export function scoreText(partido: Partido) {
  const { home, away } = partido.score.fullTime;
  if (home !== null && away !== null) return `${home}:${away}`;
  return '-:-';
}

export function parseStandings(data: { standings?: StandingGroup[] } | null): StandingGroup[] {
  if (!data?.standings?.length) return [];
  return data.standings.map((s) => ({
    group: s.group ?? 'General',
    table: s.table ?? [],
  }));
}

import { Image } from 'expo-image';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';

import {
  C,
  fmtDateApi,
  Partido,
  scoreText,
  statusApiLabel,
  statusDisplay,
} from '@/lib/football-api';
import type { WatchLayout } from '@/hooks/use-watch-layout';

type Props = {
  partido: Partido;
  layout: WatchLayout;
  onPress?: () => void;
  compact?: boolean;
};

function Crest({ uri, size }: { uri?: string; size: number }) {
  if (!uri) {
    return (
      <View style={[s.crest, { width: size, height: size, borderRadius: size / 2 }]}>
        <Text style={{ fontSize: size * 0.45 }}>⚽</Text>
      </View>
    );
  }
  return (
    <Image
      source={{ uri }}
      style={{ width: size, height: size, borderRadius: size / 2 }}
      contentFit="contain"
    />
  );
}

export function MatchRow({ partido, layout, onPress, compact }: Props) {
  const live = partido.status === 'IN_PLAY' || partido.status === 'PAUSED';
  const finished = partido.status === 'FINISHED';
  const timed = partido.status === 'TIMED' || partido.status === 'SCHEDULED';
  const { date, time } = fmtDateApi(partido.utcDate);
  const apiStatus = statusApiLabel(partido.status);
  const badgeColor = live ? C.LIVE : finished ? C.TEXT_SEC : C.API_BLUE;

  const content = (
    <View
      style={[
        s.card,
        {
          padding: layout.pad,
          borderRadius: layout.borderRadius,
          gap: layout.gap,
        },
        live && s.cardLive,
      ]}>
      <View style={s.topRow}>
        <View style={[s.badge, { backgroundColor: badgeColor + '33', borderColor: badgeColor }]}>
          {live && <View style={[s.liveDot, { backgroundColor: C.LIVE }]} />}
          <Text style={[s.badgeTxt, { fontSize: layout.font.xs, color: badgeColor }]}>
            {apiStatus}
          </Text>
        </View>
        {timed ? (
          <Text style={[s.dateTxt, { fontSize: layout.font.sm }]}>
            {date} · {time}
          </Text>
        ) : (
          <Text style={[s.dateTxt, { fontSize: layout.font.sm }]}>{statusDisplay(partido)}</Text>
        )}
      </View>

      <View style={s.teamsRow}>
        <View style={s.teamCol}>
          <Crest uri={partido.homeTeam.crest} size={layout.crest} />
          <Text style={[s.teamName, { fontSize: layout.font.sm }]} numberOfLines={1}>
            {compact ? partido.homeTeam.tla : partido.homeTeam.shortName}
          </Text>
        </View>

        <View style={s.centerCol}>
          <Text style={[s.vs, { fontSize: layout.font.xs }]}>vs.</Text>
          <Text
            style={[
              s.score,
              { fontSize: layout.font.score, color: live ? C.LIVE : C.TEXT },
            ]}>
            {scoreText(partido)}
          </Text>
        </View>

        <View style={[s.teamCol, s.teamColRight]}>
          <Crest uri={partido.awayTeam.crest} size={layout.crest} />
          <Text style={[s.teamName, { fontSize: layout.font.sm }]} numberOfLines={1}>
            {compact ? partido.awayTeam.tla : partido.awayTeam.shortName}
          </Text>
        </View>
      </View>

      {!compact && partido.competition?.name ? (
        <Text style={[s.league, { fontSize: layout.font.xs }]} numberOfLines={1}>
          {partido.competition.name}
          {partido.matchday ? ` · J${partido.matchday}` : ''}
        </Text>
      ) : null}
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity onPress={onPress} activeOpacity={0.75}>
        {content}
      </TouchableOpacity>
    );
  }
  return content;
}

const s = StyleSheet.create({
  card: {
    backgroundColor: C.CARD,
    borderWidth: 1,
    borderColor: C.BORDER,
  },
  cardLive: {
    borderColor: C.LIVE + '55',
    borderLeftWidth: 3,
    borderLeftColor: C.LIVE,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  badgeTxt: { fontWeight: '800', letterSpacing: 0.5 },
  liveDot: { width: 5, height: 5, borderRadius: 3 },
  dateTxt: { color: C.TEXT_SEC, flex: 1, textAlign: 'right' },
  teamsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  teamCol: { flex: 1, alignItems: 'center', gap: 4 },
  teamColRight: {},
  teamName: { color: C.TEXT, fontWeight: '700', textAlign: 'center', maxWidth: '100%' },
  centerCol: { alignItems: 'center', paddingHorizontal: 6, minWidth: 52 },
  vs: { color: C.TEXT_DIM, fontWeight: '600' },
  score: { fontWeight: '900', letterSpacing: 1 },
  league: { color: C.TEXT_SEC, textAlign: 'center', letterSpacing: 0.5 },
  crest: {
    backgroundColor: C.CARD2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: C.BORDER,
  },
});

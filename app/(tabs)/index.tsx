import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MatchRow } from '@/components/watch/MatchRow';
import { useWatchLayout } from '@/hooks/use-watch-layout';
import {
  API_KEY_DEFAULT,
  C,
  LIGAS,
  Partido,
  Scorer,
  StandingGroup,
  apiFetch,
  parseStandings,
  useFetch,
} from '@/lib/football-api';

type Pantalla = 'inicio' | 'partidos' | 'clasificacion' | 'goleadores' | 'detalle' | 'ajustes';

// ─── COMPONENTES COMPARTIDOS ──────────────────────────────────

function Cargando({
  loading,
  error,
  refetch,
  layout,
}: {
  loading: boolean;
  error: string | null;
  refetch: () => void;
  layout: ReturnType<typeof useWatchLayout>;
}) {
  if (loading) {
    return (
      <View style={g.center}>
        <ActivityIndicator size="small" color={C.PRIMARY} />
        <Text style={[g.muted, { fontSize: layout.font.sm, marginTop: layout.gap }]}>
          Cargando…
        </Text>
      </View>
    );
  }
  if (error) {
    return (
      <View style={g.center}>
        <Ionicons name="cloud-offline-outline" size={layout.iconLg} color={C.TEXT_SEC} />
        <Text style={[g.muted, { fontSize: layout.font.sm, marginTop: layout.gap, textAlign: 'center', paddingHorizontal: layout.pad }]}>
          {error}
        </Text>
        <TouchableOpacity style={[g.retryBtn, { marginTop: layout.pad }]} onPress={refetch}>
          <Ionicons name="refresh-outline" size={layout.icon} color={C.PRIMARY} />
          <Text style={{ color: C.PRIMARY, fontSize: layout.font.sm, fontWeight: '700' }}>Reintentar</Text>
        </TouchableOpacity>
      </View>
    );
  }
  return null;
}

function SelectorLiga({
  actual,
  onChange,
  layout,
}: {
  actual: string;
  onChange: (c: string) => void;
  layout: ReturnType<typeof useWatchLayout>;
}) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: layout.pad, paddingVertical: layout.padSm, gap: layout.gap }}>
      {LIGAS.map((l) => {
        const active = actual === l.code;
        return (
          <TouchableOpacity
            key={l.code}
            style={[
              g.chip,
              { paddingHorizontal: layout.pad, paddingVertical: layout.padSm },
              active && { backgroundColor: C.PRIMARY + '22', borderColor: C.PRIMARY },
            ]}
            onPress={() => onChange(l.code)}>
            <Text style={{ fontSize: layout.font.sm }}>{l.emoji}</Text>
            <Text style={{ fontSize: layout.font.xs, fontWeight: '800', color: active ? C.PRIMARY : C.TEXT_SEC }}>
              {l.code}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

// ─── PANTALLA INICIO ────────────────────────────────────────────

function Inicio({
  nav,
  apiKey,
  layout,
}: {
  nav: (p: Pantalla) => void;
  apiKey: string;
  layout: ReturnType<typeof useWatchLayout>;
}) {
  const [hora, setHora] = useState('');
  const [fecha, setFecha] = useState('');
  const pulse = useRef(new Animated.Value(1)).current;

  const { data, loading } = useFetch<{ matches?: Partido[] }>('/matches?limit=6', apiKey);
  const partidos = data?.matches ?? [];
  const vivos = partidos.filter((p) => p.status === 'IN_PLAY' || p.status === 'PAUSED');
  const destacados = vivos.length > 0 ? vivos.slice(0, 2) : partidos.slice(0, 3);

  useEffect(() => {
    const tick = () => {
      const n = new Date();
      setHora(n.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' }));
      setFecha(n.toLocaleDateString('es-MX', { weekday: 'short', day: 'numeric', month: 'short' }).toUpperCase());
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.5, duration: 700, easing: Easing.ease, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 700, easing: Easing.ease, useNativeDriver: true }),
      ]),
    ).start();
  }, [pulse]);

  const menuItems = [
    { icon: 'football', label: 'Partidos', p: 'partidos' as Pantalla, color: C.PRIMARY },
    { icon: 'podium', label: 'Tabla', p: 'clasificacion' as Pantalla, color: C.YELLOW },
    { icon: 'trophy', label: 'Goles', p: 'goleadores' as Pantalla, color: '#F97316' },
  ];

  return (
    <ScrollView
      contentContainerStyle={{ paddingBottom: layout.pad * 2 }}
      showsVerticalScrollIndicator={false}>
      <View style={{ paddingHorizontal: layout.pad, paddingTop: layout.pad }}>
        <View
          style={{
            width: '100%',
            minHeight: layout.clockBarH,
            borderRadius: layout.borderRadius,
            borderWidth: 1,
            borderColor: C.PRIMARY + '44',
            backgroundColor: C.CARD,
            paddingHorizontal: layout.pad,
            paddingVertical: layout.padSm,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: layout.font.clock, fontWeight: '900', color: C.TEXT }}>{hora}</Text>
            <Text style={{ fontSize: layout.font.xs, color: C.TEXT_SEC, letterSpacing: 1, marginTop: 2 }}>{fecha}</Text>
          </View>
          <View style={{ alignItems: 'flex-end', gap: 4 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Animated.View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: C.LIVE, transform: [{ scale: pulse }] }} />
              <Text style={{ fontSize: layout.font.xs, color: C.LIVE, fontWeight: '800' }}>
                {loading ? '···' : `${vivos.length} EN VIVO`}
              </Text>
            </View>
          </View>
        </View>
      </View>

      {destacados.length > 0 && (
        <View style={{ paddingHorizontal: layout.pad, gap: layout.gap }}>
          <Text style={[g.sectionTitle, { fontSize: layout.font.xs }]}>
            {vivos.length > 0 ? 'EN VIVO / HOY' : 'PARTIDOS RECIENTES'}
          </Text>
          {destacados.map((p) => (
            <MatchRow key={p.id} partido={p} layout={layout} compact onPress={() => nav('partidos')} />
          ))}
        </View>
      )}

      <View style={{ paddingHorizontal: layout.pad, marginTop: layout.pad, gap: layout.gap }}>
        <Text style={[g.sectionTitle, { fontSize: layout.font.xs }]}>ACCESOS</Text>
        <View style={{ flexDirection: 'row', gap: layout.gap }}>
          {menuItems.map((item) => (
            <TouchableOpacity
              key={item.p}
              style={[
                g.menuBtn,
                { flex: 1, paddingVertical: layout.pad, borderRadius: layout.borderRadius, borderColor: item.color + '33' },
              ]}
              onPress={() => nav(item.p)}>
              <Ionicons name={`${item.icon}-outline` as keyof typeof Ionicons.glyphMap} size={layout.iconLg} color={item.color} />
              <Text style={{ fontSize: layout.font.xs, color: item.color, fontWeight: '700', marginTop: 4 }}>{item.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

// ─── PANTALLA PARTIDOS ──────────────────────────────────────────

function Partidos({
  onDetalle,
  apiKey,
  layout,
}: {
  onDetalle: (p: Partido) => void;
  apiKey: string;
  layout: ReturnType<typeof useWatchLayout>;
}) {
  const [liga, setLiga] = useState('WC');
  const [filtro, setFiltro] = useState<'TODOS' | 'LIVE' | 'PROX' | 'FIN'>('TODOS');

  const url =
    liga === 'WC'
      ? '/matches?competitions=WC&limit=20'
      : `/competitions/${liga}/matches?limit=20`;

  const { data, loading, error, refetch } = useFetch<{ matches?: Partido[] }>(url, apiKey);
  const todos = data?.matches ?? [];

  const lista = todos.filter((p) => {
    if (filtro === 'LIVE') return p.status === 'IN_PLAY' || p.status === 'PAUSED';
    if (filtro === 'PROX') return p.status === 'TIMED' || p.status === 'SCHEDULED';
    if (filtro === 'FIN') return p.status === 'FINISHED';
    return true;
  });

  const tabs = [
    { k: 'TODOS', l: 'Todos' },
    { k: 'LIVE', l: 'Vivo' },
    { k: 'PROX', l: 'Próx.' },
    { k: 'FIN', l: 'Fin' },
  ] as const;

  return (
    <View style={{ flex: 1 }}>
      <SelectorLiga actual={liga} onChange={(l) => { setLiga(l); setFiltro('TODOS'); }} layout={layout} />
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: layout.pad, gap: layout.gap, paddingBottom: layout.padSm }}>
        {tabs.map((t) => (
          <TouchableOpacity
            key={t.k}
            style={[g.chip, filtro === t.k && { backgroundColor: C.PRIMARY + '22', borderColor: C.PRIMARY }]}
            onPress={() => setFiltro(t.k)}>
            <Text style={{ fontSize: layout.font.xs, color: filtro === t.k ? C.PRIMARY : C.TEXT_SEC, fontWeight: '600' }}>
              {t.l}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {loading || error ? (
        <Cargando loading={loading} error={error} refetch={refetch} layout={layout} />
      ) : (
        <ScrollView contentContainerStyle={{ padding: layout.pad, gap: layout.gap, paddingBottom: layout.pad * 3 }}>
          {lista.length === 0 && (
            <Text style={[g.muted, { fontSize: layout.font.sm, textAlign: 'center', paddingVertical: layout.pad * 2 }]}>
              Sin partidos en esta categoría
            </Text>
          )}
          {lista.map((p) => (
            <MatchRow key={p.id} partido={p} layout={layout} onPress={() => onDetalle(p)} />
          ))}
        </ScrollView>
      )}
    </View>
  );
}

// ─── PANTALLA CLASIFICACIÓN ────────────────────────────────────

function Clasificacion({ apiKey, layout }: { apiKey: string; layout: ReturnType<typeof useWatchLayout> }) {
  const [liga, setLiga] = useState('WC');
  const [grupoIdx, setGrupoIdx] = useState(0);

  const { data, loading, error, refetch } = useFetch<{ standings?: StandingGroup[] }>(
    `/competitions/${liga}/standings`,
    apiKey,
  );
  const grupos = parseStandings(data);
  const tabla = grupos[grupoIdx]?.table ?? [];
  const grupoNombre = grupos[grupoIdx]?.group ?? '';

  return (
    <View style={{ flex: 1 }}>
      <SelectorLiga actual={liga} onChange={(l) => { setLiga(l); setGrupoIdx(0); }} layout={layout} />

      {grupos.length > 1 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: layout.pad, gap: layout.gap, paddingBottom: layout.padSm }}>
          {grupos.map((grp, i) => (
            <TouchableOpacity
              key={grp.group}
              style={[g.chip, grupoIdx === i && { backgroundColor: C.YELLOW + '22', borderColor: C.YELLOW }]}
              onPress={() => setGrupoIdx(i)}>
              <Text style={{ fontSize: layout.font.xs, color: grupoIdx === i ? C.YELLOW : C.TEXT_SEC, fontWeight: '700' }}>
                {grp.group.replace('Group ', 'G')}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      {loading || error ? (
        <Cargando loading={loading} error={error} refetch={refetch} layout={layout} />
      ) : (
        <ScrollView contentContainerStyle={{ paddingBottom: layout.pad * 3 }}>
          {grupoNombre ? (
            <Text style={[g.sectionTitle, { fontSize: layout.font.xs, paddingHorizontal: layout.pad, marginBottom: layout.padSm }]}>
              {grupoNombre.toUpperCase()}
            </Text>
          ) : null}
          <View style={[g.tableHead, { paddingHorizontal: layout.pad, paddingVertical: layout.padSm }]}>
            <Text style={[g.th, { width: 22, fontSize: layout.font.xs }]}>#</Text>
            <Text style={[g.th, { flex: 1, fontSize: layout.font.xs }]}>Equipo</Text>
            <Text style={[g.th, { width: 22, fontSize: layout.font.xs, textAlign: 'center' }]}>PJ</Text>
            <Text style={[g.th, { width: 28, fontSize: layout.font.xs, textAlign: 'center', color: C.PRIMARY }]}>Pts</Text>
          </View>
          {tabla.map((row, i) => (
            <View
              key={row.team.name}
              style={[
                g.tableRow,
                { paddingHorizontal: layout.pad, paddingVertical: layout.padSm },
                i % 2 === 1 && { backgroundColor: C.CARD + 'AA' },
              ]}>
              <Text style={{ width: 22, fontSize: layout.font.sm, fontWeight: '900', color: row.position <= 2 ? C.PRIMARY : C.TEXT_SEC }}>
                {row.position}
              </Text>
              <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                {row.team.crest ? (
                  <Image source={{ uri: row.team.crest }} style={{ width: layout.crest, height: layout.crest }} contentFit="contain" />
                ) : null}
                <Text style={{ fontSize: layout.font.sm, color: C.TEXT, fontWeight: '600', flex: 1 }} numberOfLines={1}>
                  {row.team.tla ?? row.team.shortName}
                </Text>
              </View>
              <Text style={{ width: 22, fontSize: layout.font.sm, color: C.TEXT_SEC, textAlign: 'center' }}>{row.playedGames}</Text>
              <Text style={{ width: 28, fontSize: layout.font.sm, color: C.PRIMARY, fontWeight: '900', textAlign: 'center' }}>{row.points}</Text>
            </View>
          ))}
        </ScrollView>
      )}
    </View>
  );
}

// ─── PANTALLA GOLEADORES ────────────────────────────────────────

function Goleadores({ apiKey, layout }: { apiKey: string; layout: ReturnType<typeof useWatchLayout> }) {
  const [liga, setLiga] = useState('WC');
  const { data, loading, error, refetch } = useFetch<{ scorers?: Scorer[] }>(
    `/competitions/${liga}/scorers?limit=15`,
    apiKey,
  );
  const lista = data?.scorers ?? [];
  const maxGoles = lista[0]?.goals ?? 1;

  return (
    <View style={{ flex: 1 }}>
      <SelectorLiga actual={liga} onChange={setLiga} layout={layout} />
      {loading || error ? (
        <Cargando loading={loading} error={error} refetch={refetch} layout={layout} />
      ) : (
        <ScrollView contentContainerStyle={{ padding: layout.pad, gap: layout.gap, paddingBottom: layout.pad * 3 }}>
          {lista.length === 0 && (
            <Text style={[g.muted, { fontSize: layout.font.sm, textAlign: 'center' }]}>Sin datos de goleadores</Text>
          )}
          {lista.map((sc, i) => {
            const medal = i === 0 ? C.YELLOW : i === 1 ? '#C0C0C0' : i === 2 ? '#CD7F32' : C.TEXT_DIM;
            return (
              <View
                key={`${sc.player.name}-${i}`}
                style={[g.card, { padding: layout.pad, borderRadius: layout.borderRadius, gap: layout.gap }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: layout.gap }}>
                  <Text style={{ width: 18, fontSize: layout.font.md, fontWeight: '900', color: medal }}>{i + 1}</Text>
                  {sc.team.crest ? (
                    <Image source={{ uri: sc.team.crest }} style={{ width: layout.crest, height: layout.crest }} contentFit="contain" />
                  ) : null}
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: layout.font.sm, fontWeight: '800', color: C.TEXT }} numberOfLines={1}>
                      {sc.player.name}
                    </Text>
                    <Text style={{ fontSize: layout.font.xs, color: C.TEXT_SEC }} numberOfLines={1}>
                      {sc.team.tla ?? sc.team.shortName}
                    </Text>
                  </View>
                  <Text style={{ fontSize: layout.font.lg, fontWeight: '900', color: C.PRIMARY }}>{sc.goals}</Text>
                </View>
                <View style={{ height: 3, backgroundColor: C.BORDER, borderRadius: 2, overflow: 'hidden' }}>
                  <View
                    style={{
                      height: '100%',
                      width: `${(sc.goals / maxGoles) * 100}%`,
                      backgroundColor: i < 3 ? medal : C.PRIMARY,
                    }}
                  />
                </View>
              </View>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
}

// ─── PANTALLA DETALLE ──────────────────────────────────────────

function Detalle({
  partido,
  apiKey,
  layout,
}: {
  partido: Partido;
  apiKey: string;
  layout: ReturnType<typeof useWatchLayout>;
}) {
  const { data, loading, error } = useFetch<Partido>(`/matches/${partido.id}`, apiKey);

  return (
    <ScrollView contentContainerStyle={{ padding: layout.pad, gap: layout.gap, paddingBottom: layout.pad * 3 }}>
      <MatchRow partido={partido} layout={layout} />
      {loading && <ActivityIndicator color={C.PRIMARY} />}
      {error && <Text style={[g.muted, { fontSize: layout.font.sm }]}>{error}</Text>}
      {data?.venue && (
        <View style={[g.card, { padding: layout.pad, borderRadius: layout.borderRadius }]}>
          <Ionicons name="location-outline" size={layout.icon} color={C.PRIMARY} />
          <Text style={{ fontSize: layout.font.sm, color: C.TEXT_SEC, flex: 1 }}>{data.venue}</Text>
        </View>
      )}
      {data?.score?.halfTime && data.score.halfTime.home !== null && (
        <View style={[g.card, { padding: layout.pad, borderRadius: layout.borderRadius, alignItems: 'center' }]}>
          <Text style={[g.sectionTitle, { fontSize: layout.font.xs }]}>PRIMER TIEMPO</Text>
          <Text style={{ fontSize: layout.font.xl, fontWeight: '900', color: C.TEXT }}>
            {data.score.halfTime.home}–{data.score.halfTime.away}
          </Text>
        </View>
      )}
    </ScrollView>
  );
}

// ─── PANTALLA AJUSTES ─────────────────────────────────────────

function Ajustes({
  apiKey,
  onSave,
  layout,
}: {
  apiKey: string;
  onSave: (k: string) => void;
  layout: ReturnType<typeof useWatchLayout>;
}) {
  const [val, setVal] = useState(apiKey);
  const [saved, setSaved] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testOk, setTestOk] = useState<boolean | null>(null);

  const guardar = () => {
    onSave(val.trim());
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const probar = async () => {
    setTesting(true);
    setTestOk(null);
    try {
      await apiFetch('/matches?limit=1', val.trim());
      setTestOk(true);
    } catch {
      setTestOk(false);
    } finally {
      setTesting(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={{ padding: layout.pad, gap: layout.gap, paddingBottom: layout.pad * 3 }}>
      <View style={[g.card, { padding: layout.pad, borderRadius: layout.borderRadius, flexDirection: 'column', alignItems: 'stretch' }]}>
        <Text style={{ fontSize: layout.font.md, fontWeight: '800', color: C.PRIMARY, marginBottom: layout.padSm }}>API Key</Text>
        <Text style={{ fontSize: layout.font.xs, color: C.TEXT_SEC, marginBottom: layout.pad }}>
          Token de football-data.org (header X-Auth-Token)
        </Text>
        <TextInput
          style={[g.input, { fontSize: layout.font.sm, padding: layout.padSm }]}
          value={val}
          onChangeText={setVal}
          placeholder="X-Auth-Token"
          placeholderTextColor={C.TEXT_DIM}
          autoCapitalize="none"
          autoCorrect={false}
        />
        <View style={{ flexDirection: 'row', gap: layout.gap, marginTop: layout.padSm }}>
          <TouchableOpacity style={[g.btnPrimary, { flex: 1, paddingVertical: layout.padSm }]} onPress={guardar}>
            <Text style={{ color: '#000', fontWeight: '800', fontSize: layout.font.sm }}>{saved ? '¡Guardado!' : 'Guardar'}</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[g.btnOutline, { flex: 1, paddingVertical: layout.padSm }]} onPress={probar} disabled={testing}>
            <Text style={{ color: C.PRIMARY, fontWeight: '700', fontSize: layout.font.sm }}>
              {testing ? '…' : testOk === true ? '✓ OK' : testOk === false ? '✗ Error' : 'Probar'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
      <View style={[g.card, { padding: layout.pad, borderRadius: layout.borderRadius, flexDirection: 'column', alignItems: 'stretch' }]}>
        <Text style={{ fontSize: layout.font.md, fontWeight: '800', color: C.YELLOW }}>Ligas disponibles</Text>
        {LIGAS.map((l) => (
          <View key={l.code} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 4 }}>
            <Text style={{ fontSize: layout.font.sm }}>{l.emoji}</Text>
            <Text style={{ fontSize: layout.font.sm, color: C.TEXT, flex: 1 }}>{l.label}</Text>
            <Text style={{ fontSize: layout.font.xs, color: C.ACCENT, fontWeight: '800' }}>{l.code}</Text>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

// ─── SHELL PRINCIPAL ───────────────────────────────────────────

export default function Index() {
  const layout = useWatchLayout();
  const [pantalla, setPantalla] = useState<Pantalla>('inicio');
  const [apiKey, setApiKey] = useState(API_KEY_DEFAULT);
  const [partido, setPartido] = useState<Partido | null>(null);

  const titulos: Record<Pantalla, string> = {
    inicio: 'Football Watch',
    partidos: 'Partidos',
    clasificacion: 'Tabla',
    goleadores: 'Goleadores',
    detalle: 'Detalle',
    ajustes: 'Ajustes',
  };

  const tabs = [
    { icon: 'home', p: 'inicio' as Pantalla, label: 'Inicio' },
    { icon: 'football', p: 'partidos' as Pantalla, label: 'Partidos' },
    { icon: 'podium', p: 'clasificacion' as Pantalla, label: 'Tabla' },
    { icon: 'trophy', p: 'goleadores' as Pantalla, label: 'Goles' },
  ];

  return (
    <SafeAreaView style={[g.root, layout.isWatch ? g.rootWatch : g.rootPreview, { backgroundColor: C.BG }]}>
      <StatusBar barStyle="light-content" backgroundColor={C.BG} />

      <View
        style={[
          g.frame,
          {
            width: layout.isWatch ? '100%' : layout.frameWidth,
            flex: 1,
            borderRadius: layout.frameBorderRadius,
            overflow: 'hidden',
          },
        ]}>
        <View style={[g.topBar, { height: layout.headerH, paddingHorizontal: layout.pad }]}>
          {pantalla !== 'inicio' && pantalla !== 'detalle' ? (
            <TouchableOpacity onPress={() => setPantalla('inicio')} style={g.iconBtn}>
              <Ionicons name="arrow-back" size={layout.icon} color={C.PRIMARY} />
            </TouchableOpacity>
          ) : pantalla === 'detalle' ? (
            <TouchableOpacity onPress={() => setPantalla('partidos')} style={g.iconBtn}>
              <Ionicons name="arrow-back" size={layout.icon} color={C.PRIMARY} />
            </TouchableOpacity>
          ) : (
            <View style={{ width: 32 }} />
          )}
          <Text style={[g.topTitle, { fontSize: layout.font.md }]} numberOfLines={1}>
            {titulos[pantalla]}
          </Text>
          <TouchableOpacity onPress={() => setPantalla('ajustes')} style={g.iconBtn}>
            <Ionicons
              name="settings-outline"
              size={layout.icon}
              color={pantalla === 'ajustes' ? C.PRIMARY : C.TEXT_DIM}
            />
          </TouchableOpacity>
        </View>

        <View style={{ flex: 1 }}>
          {pantalla === 'inicio' && <Inicio nav={setPantalla} apiKey={apiKey} layout={layout} />}
          {pantalla === 'partidos' && (
            <Partidos onDetalle={(p) => { setPartido(p); setPantalla('detalle'); }} apiKey={apiKey} layout={layout} />
          )}
          {pantalla === 'clasificacion' && <Clasificacion apiKey={apiKey} layout={layout} />}
          {pantalla === 'goleadores' && <Goleadores apiKey={apiKey} layout={layout} />}
          {pantalla === 'detalle' && partido && <Detalle partido={partido} apiKey={apiKey} layout={layout} />}
          {pantalla === 'ajustes' && <Ajustes apiKey={apiKey} onSave={setApiKey} layout={layout} />}
        </View>

        {pantalla !== 'ajustes' && pantalla !== 'detalle' && (
          <View style={[g.tabBar, { height: layout.tabH, paddingBottom: layout.padSm }]}>
            {tabs.map((t) => {
              const active = pantalla === t.p;
              return (
                <TouchableOpacity key={t.p} style={g.tabItem} onPress={() => setPantalla(t.p)}>
                  <Ionicons
                    name={(active ? t.icon : `${t.icon}-outline`) as keyof typeof Ionicons.glyphMap}
                    size={layout.icon}
                    color={active ? C.PRIMARY : C.TEXT_DIM}
                  />
                  {layout.showTabLabels && active && (
                    <Text style={{ fontSize: layout.font.xs, color: C.PRIMARY, fontWeight: '700' }}>{t.label}</Text>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

const g = StyleSheet.create({
  root: { flex: 1 },
  rootWatch: { alignItems: 'stretch' },
  rootPreview: { alignItems: 'center', justifyContent: 'center' },
  frame: { backgroundColor: C.BG, borderWidth: 1, borderColor: C.BORDER },
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: C.BORDER, backgroundColor: C.CARD },
  topTitle: { flex: 1, textAlign: 'center', color: C.TEXT, fontWeight: '800' },
  iconBtn: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center', borderRadius: 8, backgroundColor: C.CARD2 },
  tabBar: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: C.BORDER, backgroundColor: C.CARD },
  tabItem: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 24 },
  muted: { color: C.TEXT_SEC },
  card: { backgroundColor: C.CARD, borderWidth: 1, borderColor: C.BORDER, flexDirection: 'row', alignItems: 'center' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: 14, borderWidth: 1, borderColor: C.BORDER, backgroundColor: C.CARD, paddingHorizontal: 10, paddingVertical: 5 },
  sectionTitle: { color: C.TEXT_SEC, fontWeight: '800', letterSpacing: 1.5 },
  menuBtn: { backgroundColor: C.CARD, borderWidth: 1, alignItems: 'center' },
  retryBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: C.PRIMARY, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 8 },
  tableHead: { flexDirection: 'row', alignItems: 'center', backgroundColor: C.CARD2 },
  tableRow: { flexDirection: 'row', alignItems: 'center' },
  th: { color: C.TEXT_SEC, fontWeight: '800' },
  input: { backgroundColor: C.BG, borderRadius: 8, color: C.TEXT, borderWidth: 1, borderColor: C.BORDER },
  btnPrimary: { backgroundColor: C.PRIMARY, borderRadius: 8, alignItems: 'center' },
  btnOutline: { borderWidth: 1, borderColor: C.PRIMARY, borderRadius: 8, alignItems: 'center' },
});

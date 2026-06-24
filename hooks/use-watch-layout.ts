import { useMemo } from 'react';
import { useWindowDimensions } from 'react-native';

export type WatchTier = 'tiny' | 'small' | 'medium' | 'large';

export function useWatchLayout() {
  const { width, height } = useWindowDimensions();

  return useMemo(() => {
    const size = Math.min(width, height);
    const scale = Math.max(0.65, Math.min(1.35, size / 220));
    const isWatch = size <= 360;

    const tier: WatchTier =
      size < 170 ? 'tiny' : size < 210 ? 'small' : size < 280 ? 'medium' : 'large';

    const frameWidth = isWatch ? width : Math.min(width, 420);
    const frameBorderRadius = isWatch ? Math.round(10 * scale) : 0;

    return {
      width,
      height,
      size,
      scale,
      tier,
      isWatch,
      frameWidth,
      frameBorderRadius,
      pad: Math.round(8 * scale),
      padSm: Math.round(5 * scale),
      gap: Math.round(6 * scale),
      crest: Math.round(16 * scale),
      icon: Math.round(18 * scale),
      iconLg: Math.round(22 * scale),
      clockBarH: Math.round(56 * scale),
      headerH: Math.round(36 * scale),
      tabH: Math.round(42 * scale),
      font: {
        xs: Math.max(7, Math.round(8 * scale)),
        sm: Math.max(9, Math.round(10 * scale)),
        md: Math.max(11, Math.round(12 * scale)),
        lg: Math.max(13, Math.round(15 * scale)),
        xl: Math.max(18, Math.round(22 * scale)),
        clock: Math.max(22, Math.round(32 * scale)),
        score: Math.max(14, Math.round(18 * scale)),
      },
      borderRadius: Math.round(10 * scale),
      showTabLabels: tier !== 'tiny',
    };
  }, [width, height]);
}

export type WatchLayout = ReturnType<typeof useWatchLayout>;

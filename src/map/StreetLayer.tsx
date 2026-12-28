import { useEffect, useState } from 'react';
import { TileLayer, useMap } from 'react-leaflet';
import { COUNTRIES, type CountryCode } from '../lib/countries';
import { STREET, STREET_FALLBACK } from './basemaps';

/**
 * The street basemap: OpenFreeMap vector tiles drawn by MapLibre inside a
 * Leaflet layer. MapLibre is large, so it loads in its own chunk — at the
 * nation-wide zoom the province view covers the tiles anyway.
 *
 * If it cannot start (no WebGL2, chunk or style unreachable) the map falls back
 * to stock OSM raster: its labels are in the local script, but that beats blank.
 */
export default function StreetLayer({ country }: { country: CountryCode }) {
  const map = useMap();
  const { mapLabelFields } = COUNTRIES[country];
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (failed) return;
    // Asked up front because MapLibre throws from inside Leaflet's addLayer(),
    // which would leave a half-added layer that cannot be removed.
    if (!document.createElement('canvas').getContext('webgl2')) {
      setFailed(true);
      return;
    }

    let cancelled = false;
    let remove: (() => void) | undefined;

    import('./streetGL')
      .then(({ addStreetLayer }) => {
        if (cancelled) return;
        remove = addStreetLayer(map, mapLabelFields, () => {
          if (!cancelled) setFailed(true);
        });
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
      remove?.();
    };
  }, [map, failed, mapLabelFields]);

  if (!failed) return null;
  return (
    <TileLayer
      url={STREET_FALLBACK.url}
      attribution={STREET_FALLBACK.attribution}
      maxZoom={STREET.maxZoom}
    />
  );
}

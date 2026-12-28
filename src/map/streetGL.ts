import type { Map as LeafletMap } from 'leaflet';
import { maplibreGL } from '@maplibre/maplibre-gl-leaflet';
import type { ExpressionSpecification } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { STREET } from './basemaps';

/**
 * The stock style prints each name in Latin *and* in Hangul/Chinese. Staff read
 * Vietnamese, so show one name: Vietnamese, else English, else romanised, and
 * the local script only when the data has nothing else.
 */
const LABEL: ExpressionSpecification = [
  'coalesce',
  ['get', 'name:vi'],
  ['get', 'name:en'],
  ['get', 'name_en'],
  ['get', 'name:latin'],
  ['get', 'name'],
];

/** Adds the vector street layer; returns its remover. Loaded on demand by
 *  StreetLayer so MapLibre stays out of the main bundle. */
export function addStreetLayer(map: LeafletMap, onFail: () => void): () => void {
  const layer = maplibreGL({
    style: STREET.styleUrl,
    attributionControl: { customAttribution: STREET.attribution },
  });
  layer.addTo(map);

  const gl = layer.getMaplibreMap();
  let styleReady = false;

  gl.on('style.load', () => {
    styleReady = true;
    for (const { id, type } of gl.getStyle().layers) {
      if (type !== 'symbol') continue;
      // Road shields print `ref`, not a name; leave those alone.
      const field = JSON.stringify(gl.getLayoutProperty(id, 'text-field') ?? '');
      if (field.includes('name')) gl.setLayoutProperty(id, 'text-field', LABEL);
    }
  });

  // After the style is in, errors are single missing tiles and not worth
  // dropping the whole basemap for.
  gl.on('error', () => {
    if (!styleReady) onFail();
  });

  return () => {
    layer.remove();
  };
}

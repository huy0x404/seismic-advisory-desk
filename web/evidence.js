// Archived, labelled captures of finalized receipts from the 18 December 2026
// Studio (Studionet) run. The USGS all-day feed only keeps the most recent day, so a
// live re-read of these IDs may fail after the events age out. The archived
// view is for walkthroughs only; it is not a substitute for on-chain state.
export const ARCHIVED = {
  'us7000u6yx': {
    event_id: 'us7000u6yx',
    source: 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_day.geojson',
    status: 'reviewed', event_type: 'earthquake', magnitude: 5.9,
    magnitude_type: 'mww', advisory_tier: 'moderate', depth_km: 104.467,
    tsunami_review: false, place: '76 km SSW of Ende, Indonesia',
    occurred_at: '2026-12-18T07:06:48.000Z',
    reviewed_at: '2026-12-18T09:52:28.000Z',
    reason: 'advisory', review_mag10: 45,
  },
  'aka2026yyyrak': {
    event_id: 'aka2026yyyrak',
    source: 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_day.geojson',
    status: 'reviewed', event_type: 'earthquake', magnitude: 4.1,
    magnitude_type: 'ml', advisory_tier: 'light', depth_km: 10,
    tsunami_review: false, place: '142 km NE of Chalkyitsik, Alaska',
    occurred_at: '2026-12-18T08:28:38.000Z',
    reviewed_at: '2026-12-18T09:00:26.000Z',
    reason: 'informational_below_threshold', review_mag10: 45,
  },
};

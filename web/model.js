export const STUDIO_ID = 61997n;
export const FEE_CEILING = 200000000000000000n;
export const EXPLORER = 'https://explorer-studio-dev.genlayer.com';
export const FEED = 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_day.geojson';
export const TIERS = ['minimal', 'light', 'moderate', 'strong', 'major'];
export const REASONS = ['advisory', 'informational_below_threshold'];

export function fields(contract, event) {
  if (!/^0x[0-9a-fA-F]{40}$/.test(contract) || /^0x0{40}$/.test(contract)) {
    throw Error('Enter a valid deployed contract address.');
  }
  if (!/^[a-z0-9]{8,20}$/.test(event)) {
    throw Error('Enter a USGS event ID such as us7000u6yx.');
  }
  return {address: contract, event};
}

export function parseReceipt(raw, event) {
  if (raw === '') return null;
  const p = JSON.parse(raw);
  if (p.event_id !== event || !REASONS.includes(p.reason) ||
      !TIERS.includes(p.advisory_tier) || (p.status !== 'reviewed' && p.status !== 'manual') ||
      p.event_type !== 'earthquake' || p.source !== FEED ||
      typeof p.magnitude !== 'number' || p.magnitude < -2 || p.magnitude > 10 ||
      !Number.isSafeInteger(p.review_mag10) || p.review_mag10 < 20 || p.review_mag10 > 90 ||
      typeof p.depth_km !== 'number' || p.depth_km < -100 || p.depth_km > 700 ||
      typeof p.tsunami_review !== 'boolean' ||
      typeof p.place !== 'string' || p.place.length < 1 || p.place.length > 160 ||
      typeof p.occurred_at !== 'string' || typeof p.reviewed_at !== 'string' ||
      typeof p.magnitude_type !== 'string') {
    throw Error('Unexpected receipt schema.');
  }
  const qualifies = Math.round(p.magnitude * 10) >= p.review_mag10;
  if ((p.reason === 'advisory') !== qualifies) throw Error('Receipt contradicts the policy.');
  return p;
}

export function maxFee(fees) {
  const value = BigInt(fees.feeValue);
  if (value < 0n || value > FEE_CEILING) {
    throw Error('Network estimate exceeds the 0.2 test GEN safety limit.');
  }
  return value;
}

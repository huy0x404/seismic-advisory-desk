import test from 'node:test';
import assert from 'node:assert/strict';
import {fields, parseReceipt, maxFee, FEE_CEILING} from '../web/model.js';

const GOOD = {
  event_id: 'us7000u6yx',
  source: 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_day.geojson',
  status: 'reviewed', event_type: 'earthquake', magnitude: 5.9,
  magnitude_type: 'mww', advisory_tier: 'moderate', depth_km: 104.467,
  tsunami_review: false, place: '76 km SSW of Ende, Indonesia',
  occurred_at: '2026-12-18T07:06:48.000Z', reviewed_at: '2026-12-18T09:52:28.000Z',
  reason: 'advisory', review_mag10: 45,
};

test('fields validates a deployed address and a USGS event ID', () => {
  assert.deepEqual(fields('0x' + 'a'.repeat(40), 'us7000u6yx'),
    {address: '0x' + 'a'.repeat(40), event: 'us7000u6yx'});
  assert.throws(() => fields('0x0' + '0'.repeat(39), 'us7000u6yx'));
  assert.throws(() => fields('0x' + 'a'.repeat(40), 'US7000U6YX'));
});

test('parseReceipt accepts a canonical receipt and rejects contradictions', () => {
  assert.equal(parseReceipt(JSON.stringify(GOOD), 'us7000u6yx').advisory_tier, 'moderate');
  assert.equal(parseReceipt('', 'us7000u6yx'), null);
  const bad = {...GOOD, reason: 'informational_below_threshold'};
  assert.throws(() => parseReceipt(JSON.stringify(bad), 'us7000u6yx'));
  assert.throws(() => parseReceipt(JSON.stringify({...GOOD, event_id: 'other0000'}), 'us7000u6yx'));
  assert.throws(() => parseReceipt('{broken', 'us7000u6yx'));
});

test('maxFee enforces the 0.2 test GEN ceiling', () => {
  assert.equal(maxFee({feeValue: '100000000000000000'}), 100000000000000000n);
  assert.throws(() => maxFee({feeValue: (FEE_CEILING + 1n).toString()}));
  assert.throws(() => maxFee({feeValue: '-1'}));
});

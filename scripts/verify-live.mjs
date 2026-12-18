// Read-only smoke check against a deployed Studio (Studionet, 61999) contract.
//   node scripts/verify-live.mjs [address]
import {createClient} from 'genlayer-js';
import {studionet} from 'genlayer-js/chains';

const address = process.argv[2] || '0x45AcB373F08f4C89c7006771E1fF641e36eCd0ac';
const client = createClient({chain: studionet});
const read = (functionName, args = []) => client.readContract({
  address, functionName, args, transactionHashVariant: 'latest-final',
});

console.log('address:', address);
console.log('policy:', await read('policy'));
for (const event of ['us7000u6yx', 'aka2026yyyrak', 'aka2026yzbjmi']) {
  console.log(event + ':', await read('advisory', [event]));
}

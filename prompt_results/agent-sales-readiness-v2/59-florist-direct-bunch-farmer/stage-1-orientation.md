# Stage 1 - Orientation

**Status: dead/missing for `buildObservation`; works for `get_market_channels` (with a
readout defect).**

What the agent should see before attempting a sale: cut-flower lots, the florist headline
premium, its standing, remaining daily bunch capacity, accepted grades, labour minutes
per bunch and any certification gate.

## Probe P1 (on top of the README preamble P0)

```sh
bun -e "$(cat <<'EOF'
# ...P0...
const goodQuality = { handlingClass: 'ornamental', holdingTempC: 3.5, holdingRhPct: 92.5,
  storedYearIndex: 0, storedDay: 1,
  flowerQuality: { grade: 'florist_a', turgorPct: 90, stemLengthCm: 55, bloomCount: 6,
    damagePct: 5, initialVaseLifeDays: 7, remainingVaseLifeDays: 6 } };
const state = { ...run.state, structures: [...run.state.structures, cooler],
  inventory: [...run.state.inventory, mkLot('FL-OBS', 65000, 'florist_a', goodQuality)] };
const s = createSession({ ...run, state });
const obs = await invokeTool(s, 'get_observation', {});
console.log('GET_OBSERVATION', JSON.stringify({ ok: obs.ok, code: obs.code, status: obs.status }));
try { buildObservation(state, {}); } catch (e) { console.log('BUILD_THREW', e.message, e.stack); }
const ch = await invokeTool(s, 'get_market_channels', { cropId: 'cut_flowers' });
console.log(JSON.stringify(ch.data.channels.find(c => c.id === 'florist_direct')));
EOF
)"
```

## Observed (seed `1` and seed `2`, identical direction)

```
BUILD_THREW ToolInputError: NON_BUSHEL_LOT: cut_flowers is a bunch lot; bushel-only outlets cannot settle bunches
  at spotQuoteForLot (src/farmbench/engine/markets.ts:860:15)
  at src/farmbench/engine/observe-views.ts:1315:34
  at buildSalesObservationSlices (src/farmbench/engine/observe-views.ts:1266:36)
  at buildObservationTail (src/farmbench/engine/observe-views.ts:5338:21)
  at buildObservation (src/farmbench/engine/observe.ts:4019:16)
GET_OBSERVATION {"ok":false,"code":"VALIDATION_ERROR","status":"rejected"}
CHANNEL_READ {"effectivePremiumPct":18,"capacity":2400,"remainingCapacity":2400,
  "saleUnit":"bunch","accepted_grades":["florist_a","florist_b","florist_c"],
  "labour_minutes_per_unit":2,"gateSatisfied":true,"enablingTool":"sell_direct"}
```

Ledger delta for this stage: none (the observation refuses before any posting).

## Source symbols inspected

- `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` - walks every
  positive-quantity lot and calls `spotQuoteForLot(state, lot.id)` at `:1315` with no
  ornamental allowance.
- `src/farmbench/engine/markets.ts#spotQuoteForLot` - throws `ToolInputError` when
  `bushelOnlyLotBlock(lot)` is non-null and `allowOrnamental` is false (`:855-861`).
- `src/farmbench/engine/market-sale-paths.ts#bushelOnlyLotBlock` - returns
  `NON_BUSHEL_LOT` for any flower crop or ornamental lot.
- `src/farmbench/engine/observe.ts#buildObservation` - no try/catch around the tail
  (`:4019`); the `flowerEnterprise` field is added only when the budget has
  revenue/cost/cuts/bunches (`:4358-4366`) and is never reached with a lot on hand.
- `src/farmbench/tools/registry/observe.ts#observeToolEntries` - `get_observation`
  calls `buildObservation` directly (`:338`).
- `src/farmbench/tools/registry/quotes.ts#getMarketChannels` - publishes
  `effectivePremiumPct: channel.price_premium_pct ?? 0` (`:346`), i.e. the raw headline,
  and does not publish standing at all.

## Defects

1. **Observation is not flower-safe (blocker).** Any flower bunch lot in inventory makes
   `buildObservation` throw. In a provider run the prompt observation is rebuilt every
   round, so the first post-harvest round would end the day as a harness failure. Fix:
   pass a flower-aware allowance (`spotQuoteForLot(state, lot.id, COUNTERPARTY.elevator,
   isFlowerLot(lot))`) or use `marketPriceForLot` for the preview, and add a flower-lot
   observation fixture.
2. **The channel readout advertises the headline premium, not the settled one.** The sale
   applies `directPremiumPct(18, standing/100)` (`9%` at standing 50), while the read says
   `18`. See stage 3.

## Notes

- `florist_direct` declares no `requires_certification`, so there is no certification
  gate to satisfy for this channel (`gateSatisfied: true` is vacuous). `food_hub` is the
  channel that declares `local_csa`.
- The flower enterprise view that does exist (`flowerEnterpriseObservation`) carries the
  grade ladder, cost stack and demand headroom, but none of the direct-channel premium,
  capacity or labour terms; orientation for the sale terms depends entirely on
  `get_market_channels`.

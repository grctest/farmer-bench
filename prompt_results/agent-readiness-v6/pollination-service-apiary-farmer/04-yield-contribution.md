# 04 — Yield contribution & booking fee

Stage question: do `pollinationFactor`/`pollinationSensitivity` read rented
colonies at bloom, and does the no-delivery share settle only as a booking fee?
**Yes, at both the flowering tick and harvest; bounded ±15%×sensitivity.**

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Sensitivity table | `CROP_POLLINATION` [hives/acre, sensitivity]: pumpkin [1,1], canola/sunflower [0.5,0.5], soybean [0.25,0.25], apple/almond/etc.; unknown ⇒ 0 (`bees.ts:622-654`) | source-verified |
| Factor formula | `1 + 0.15·sensitivity·(2·coverage·forage−1)`, clamped to `[1−0.15s, 1+0.15s]`; sensitivity 0 ⇒ exactly 1 (`bees.ts:687-712`) | source-verified |
| Canonical caller | `canonicalPollinationFactor` wraps factor + `forageWeatherFactor` (`agronomy-field-weather.ts:8-28`); comment states flowering tick and harvest completion share one path | source-verified |
| Flowering tick | Agronomy effective hives = on-farm (rented excluded) + `rentedHivesForField`; factor applied only when `stage==='flowering'` (`agronomy.ts:1184,1283-1302`) | source-verified |
| Harvest | Harvest completion recomputes canonical factor with `effectiveHives(state.apiary, harvestForagingIds) + rentedHivesForField(...)`; potato/sugar_beet capped at 1 (`crop-completion-harvest.ts:1182-1206`) | source-verified |
| Delivery proof | Night settlement counts a colony delivered only if it has a seam field with a non-failed, pollination-sensitive, *flowering* stand, bloom overlap > 0, and the colony is alive (`bees.ts:1570-1594`) | source-verified |
| Booking fee | `fulfilledColonies===0` ⇒ `settlementKind:'booking'`, `settlementCents = round(fee × contracted × 0.25)`; deposit already posted equals this, so Night payable = 0 (`bees.ts:1646-1672`) | source-verified |
| Invariant mirror | `assertApiaryContracts` recomputes settled amount from kind: booking ⇒ 25% of contracted; delivery ⇒ `fee × fulfilled × feeFactor` (`invariants-livestock.ts:570-594`) | source-verified |

## Trace

Accept stamps seams onto the contracted field → agronomy flowering tick adds
`rentedHivesForField` (health×placement weighted, `bees.ts:802-828`) → daily
quality product carries `pollinationFactor` (bounded [0.85,1.15] by invariant,
`phenology.ts:858-879`) → harvest recomputes the same factor from the same
rented set → Night settlement pays delivery vs booking from persisted seams,
stands and bloom overlap (never caller labels). Bloom-spray breach is derived
from persisted work orders via `contractBloomSpray` (`apiary-gates.ts`, per
lat.md/livestock.md:55), not a caller flag.

## Gaps

- Calendar-fallback contracts (no seam field) always land in the booking branch
  (F100-06): the 25% is real cash, but no yield contribution is possible and the
  offer does not say so.
- Maximum yield effect is +15% (sensitivity 1, full coverage/forage): source
  arithmetic bound, not a runtime measurement.

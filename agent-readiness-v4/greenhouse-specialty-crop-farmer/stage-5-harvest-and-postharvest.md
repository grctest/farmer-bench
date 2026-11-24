# Stage 5 — Harvest and postharvest (v4)

## Intended behavior

`lat.md/crop-operations.md#Specialty post-harvest and protected cultivation` and `prompts/07-greenhouse-specialty-crop-farmer.md` §3.5 require `harvest_field`, `build_postharvest_line`, `process_harvest_lot`, grade upgrade, capacity/loss/energy charges and a usable graded lot id.

## Current state

**Works (source-verified, runtime not re-probed).** `src/farmbench/engine/postharvest.ts#processHarvestLot` mints a distinct `*-GRADED` lot and returns `lotId`. `src/farmbench/tools/registry/crop-animal-expansion.ts:105-113` now includes `lotId: result.lotId` in the tool's success data — **G17 FIXED** (v3 tool omitted it). Specialist potato/beet lifters are accepted by the activation fallback gate (`src/farmbench/tools/registry-work-order-activation.ts`, G4 fixed). `get_postharvest_status` and structured postharvest observation views exist (`observe.ts:1003,1293`, G11 fixed).

**Broken/missing.** G18 (Low, still-open): one processed lot can exceed one direct channel's daily capacity (a 970 kg lot vs a 600 kg/day cap) — `CAPACITY_EXCEEDED` does not name an alternate `sell_spot`/`settle_elevator` path. G9 partial: the harvest work-order frost gate still ignores the structure buffer (stage 4). G14 (Low, still-open): `pestDegreeDayPressure`, `economicThresholdPressure`, `pestDailyGrowth` have no production callers (`src/farmbench/engine/pests.ts`) and protected invariant checks live in `src/farmbench/engine/state/invariants-extra.ts` rather than `invariants-advanced-systems.ts`.

## Fix

Surface remaining channel capacity in `get_postharvest_status`/`get_observation` and name alternate sale paths in `CAPACITY_EXCEEDED`; pass the frost buffer to the harvest gate; wire or mark the dead pest helpers provisional.

## Verdict

Postharvest mints and now reports a real sellable graded lot; sale-flow capacity and the harvest frost gate are the open tails.

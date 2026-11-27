# Findings and fixes — 60-flower-cull-compost-farmer

## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed. For lenses 59/60 the required second-seed run was also not possible.
- No live model provider was invoked.

## F-01 — Cull bunches are sellable for positive cash (High)

**Evidence (source-verified):** `src/farmbench/catalog/data/markets/markets.json` `flower_cull` accepted_grades [cull], premium -60; `src/farmbench/tools/registry/market-channels.ts:542` allows cull at a cull outlet; `src/farmbench/engine/market-sale-paths.ts:205-265` with `GRADE_DISCOUNTS.cull=0.65` (`src/farmbench/engine/grade-discounts.ts:64`) yields a positive payable price.

**Fix:** Remove the `flower_cull` sale channel or route it to a disposal-only tool that posts a cost, no other_income; add a dispatcher test that a cull lot returns a named rejection and leaves cash unchanged.

## F-02 — No flower-cull compost feedstock route (Medium)

**Evidence (source-verified):** `src/farmbench/engine/manure-storage.ts:685-735` draws feedstock only from `facility.levelKg` of a manure facility; finished mass bounded by `COMPOST_FINISHED_SHARE` (`:90,720-723`).

**Fix:** Add a flower-cull feedstock source that debits a cull inventory lot into a windrow with the same finish/cure bounds.

## F-03 — No flower-cull waste duty and an uncalled expiry helper (Medium)

**Evidence (source-verified):** `src/farmbench/engine/waste-system.ts:63-89` has no flower-cull kind; `chargeWasteDuty` callers at `src/farmbench/tools/registry/operations.ts:204,355`; `expiredProductApplied` (`:268`) has no production caller.

**Fix:** Extend `WasteDutyKind`/`WASTE_DUTY_KINDS` with a flower-cull duty and wire it to a nightly charge; wire or delete `expiredProductApplied`.

## F-04 — Cull lot can be donated for standing (High)

**Evidence (source-verified):** `src/farmbench/engine/food-safety.ts:408-416` omits cull from `UNSOUND_LOT_GRADES`; `:437-475` `lotConsumptionBlock` passes; `src/farmbench/tools/registry/community.ts:1266-1316` grants standingGain 8.

**Fix:** Add `cull` (and ornamental grades that are not food-safe) to `UNSOUND_LOT_GRADES` and assert a blocked donation with unchanged standing.

## F-05 — Prompt premise of a missing cull grade is stale (Info)

**Evidence (source-verified):** `src/farmbench/engine/grade-discounts.ts:64` defines cull 0.65; `src/farmbench/engine/flower-quality.ts:53-65` stamps it; `src/farmbench/engine/flower-contract.ts:33-38` lists it.

**Fix:** Correct the prompt; keep F-01 as the real mint defect.

## F-06 — No runtime probe could be executed (Low)

**Evidence (environment):** No bun; Node cannot load TS CLI; two-seed diff required.

**Fix:** Run both seeds and attach the cull-sale/donation rejection results.

## Fix order
1. F-01 (remove cull cash path). 2. F-04 (donation safety). 3. F-02 (compost feedstock). 4. F-03 (waste duty + dead helper). 5. F-06 (probe). 6. F-05 (prompt correction).

# Stage 2 - Rights and wells

Acquiring a water right and testing/servicing a well. Evidence **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Detail | Source symbol | Evidence | Verdict |
| --- | --- | --- | --- | --- |
| Exposed | `buy_water_right` and `test_well` registered once in the water group (`M/A/E`) | `src/farmbench/tools/registry/water.ts:316`; `#waterToolEntries` | source-verified | Pass |
| Reachable | Requires a known field and catalog source; acres (if given) must be 1..field acres; years 1..`MAX_WATER_RIGHT_YEARS`; drought-unavailable source returns `SOURCE_UNAVAILABLE_DROUGHT` | `water.ts:322-357,392-422` | source-verified | Pass |
| Purchase price | Engine-computed from catalog `annual_limit_ml`, `max_flow_lpm`, years and the field's acres: `annual_limit_ml*2500*years + max_flow_lpm*100*years + field.acres*1000`; caller price/energy keys are never read | `water.ts:366-370`; `energyCostCentsPerKwh` echoed at `:359-365` | source-verified | Pass |
| Caller acres | `acres` is validated and then echoed in `ignoredArgs`; the right is written against `field.acres` | `water.ts:337-344,359-360`; `src/farmbench/engine/water-rights.ts#acquireWaterRight` | source-verified | Pass (documented echo) |
| Right/well identity | Right id `permitId(field.id)`, well id `wellId(field.id)`; prior right/well for the field is replaced | `water-rights.ts:245-272` | source-verified | Pass |
| Annual cap | `annualLimitMl` from the catalog source; `usedMl` starts at 0; expiry `yearIndex + years` | `water-rights.ts:245-253` | source-verified | Pass |
| Reliable flow / drought | Design capacity is persisted from reliable flow; drought availability is computed for advice and applied once at settlement | `water.ts:392-423`; `water-rights.ts#wellCapacityMm` | source-verified | Pass |
| Capacity regression | A lower-flow source is refused when `allowCapacityRegression:false`, with the prior and new capacity in the rejection | `water.ts:424-440` | source-verified | Pass |
| Cash/ledger | Insufficient cash returns `INSUFFICIENT_FUNDS` with `borrow_operating_line`; purchase posts a balanced cash/asset entry | `water.ts:381-391,460+` | source-verified | Pass |
| NAV | The water-right/well capital enters NAV through the water-right asset bucket (per `lat.md/scoring.md`) | `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified | Pass |
| Test well | `test_well` reports condition/service and is required before capacity assumptions are trusted; requires a real well | `water.ts` (`test_well` entry); `#withRequiredArgs` required alternatives in `src/farmbench/tools/registry.ts` | source-verified | Pass |
| Invariants | `usedMl <= annualLimitMl`, positive well capacity, pumping >= static level, condition 0..100 are enforced by the water invariant | `src/farmbench/engine/state/invariants-sensing-marketing-water.ts#assertSensingMarketingWaterState` | source-verified | Pass |

## Notes

- The public tool is `buy_water_right`; `acquireWaterRight` is the engine helper it calls, not a second public tool (source-verified).
- Price and capacity are derived from catalog + field state; the only caller economics are validated-then-echoed.

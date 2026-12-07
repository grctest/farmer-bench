# Stage: zero-acre harvest

## Claim under test

"A zero-area harvest must not mint a negative or non-finite lot value."

## Evidence matrix

| Axis | Evidence |
| --- | --- |
| Tool/schema | Harvest/work-order tools accept area fields; numeric fragments are `{type:'number'}` (`src/farmbench/tools/input-schema-fallbacks.ts:1426`). |
| Registration/availability | Work-order registry (`src/farmbench/tools/registry-work-order-harvest.ts`). |
| Handler | Harvest handlers derive acres from field/coverage geometry. |
| Engine mutation | Area-weighted helpers guard zero: `fieldRollup` throws `RangeError('total zone acres must be positive')` (`src/farmbench/engine/spatial/layers.ts:221-232`); `soil-variable-rate.ts:246-249` returns 0 when `totalAcres <= 0`; `soil.ts:1580` returns 1; `field-zones.ts:188` returns 1, `269` returns null, `285` skips progress when `acres <= 0`. |
| Scheduler/Night caller | Machine capacity helpers clamp non-finite acres (`workforce.ts:74`). |
| Persisted state/invariants | `assertNonNegative` sweeps state for non-negative safe integers (`src/farmbench/engine/state/invariants.ts:124`). |
| Observation/alert | Typed rejection / RangeError rather than a negative lot. |
| Ledger/NAV | Lot value only enters NAV as an integer bucket. |
| Source symbol | `src/farmbench/engine/spatial/layers.ts#fieldRollup`; `src/farmbench/engine/soil-variable-rate.ts`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`. |
| Evidence class | source-verified |

## Verdict

Fully functional at the arithmetic level: zero-area weighted means either throw or return a
bounded neutral value, and state invariants reject non-negative violations. The schema
layer does not itself reject a fractional acre (see MED-1), but no non-finite lot value can
be minted because the hash and invariants refuse it.

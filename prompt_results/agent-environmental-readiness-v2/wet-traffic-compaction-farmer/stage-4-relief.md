# Stage 4 - Relief

Do tillage, freeze-thaw and rooting relieve the documented share of compaction, and does a deep ripping pass bind to a real work order?

## Verdict: Fully functional

## Evidence matrix

| Check | Result | Evidence | Class |
|---|---|---|---|
| Tillage relief | retention `0.7 - seedbedQuality*0.15 + (1-condition)*0.15`, scaled by policy | `src/farmbench/engine/crop-operations.ts:1779-1837` | source-verified |
| Deep-rip seam | `deep_till` effect lowers `deepCompaction` by up to 55% of `deepRelief` | `src/farmbench/engine/crop-operations.ts:1795-1832` | source-verified |
| Rooting-depth extension | `rootingDepthCm` raised by deep reach | `src/farmbench/engine/crop-operations.ts:1830-1832` | source-verified |
| Freeze-thaw / biology | Night pass multiplies by 0.999 when WFPS below denitrification onset | `src/farmbench/engine/agronomy.ts:1521-1531` | source-verified |
| Tillage policy | per-system `compactionFactor` scales relief | `src/farmbench/engine/tillage-policy.ts:18-58,148-166` | source-verified |
| Deep-carryover clamp | 90% persistence per crop year across day 365 | `src/farmbench/engine/soil-grading.ts:145-215` | source-verified |
| Carryover alert | persisted carryover surfaced with enabling tool | `src/farmbench/engine/observe-alerts.ts:2418-2426,2646` | source-verified |

## Per-stage trace

- **Tool / schema:** `till` work order (with optional `deep_till` settings `workingDepthCm`, `shankSpacingCm`) and `set_tillage_system`.
- **Registration / availability:** existing work-order verbs; deep-till settings validated at the boundary.
- **Handler:** `applyFieldOperationCompletion` till branch.
- **Engine mutation:** writes reduced `compaction`, reduced `deepCompaction`, raised `rootingDepthCm`, residue retention and seedbed stamps.
- **Scheduler / Night caller:** agronomy Night pass applies slow freeze-thaw/biological relief; the deep-carryover projection runs from the alert path at the year boundary.
- **Persisted state / invariants:** factors stay in [0,1]; carryover uses absolute ordinals so a Day 365 -> Day 1 crossing neither invents nor drops compaction (`soil-grading.ts:158-215`).
- **Observation / alert:** `deepCompactionCarryoverAlerts` discloses the carried factor and points to `get_soil_report`.
- **Ledger / NAV:** tillage fuel/wear posts normally; the relief itself reaches NAV through yield.

## Notes

Relief is real on all three documented legs: a till pass, a deep rip that binds to a validated work-order setting, and slow nightly freeze-thaw/biology. Rooting depth extends only after a deep pass.

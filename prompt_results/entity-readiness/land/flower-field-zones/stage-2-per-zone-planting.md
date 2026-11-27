# Stage 2 — Per-zone planting and identity

Verdict: **Not functional** for flowers. Zone-scoped planting is live, but no flower seed lot or crop identity can be planted, and no `cut_flowers` stand can be distinguished from oilseed `sunflower`.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail | No flower seed lot or crop argument |
| Reachable | Fail | No flower crop row |
| Executed | Fail | `plantZone:427` cannot plant a flower identity |
| Effective | Fail | No per-zone flower stand |
| Observable and recoverable | Fail | No wrong-crop rejection for flowers |
| Settled and durable | Fail | No flower planting state |
| Repeatable and economical | Fail | No second flower planting |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Zone planting is live | `src/farmbench/engine/crop-zones.ts#plantZone:427` | Creates zone crop stand for known crop ids | source-verified |
| Zone planting validation is live | `src/farmbench/engine/crop-zones.ts#validateZonePlant:294` | Checks seed lot/crop for known ids | source-verified |
| Plant fan-out is live | `src/farmbench/engine/zone-fanout.ts#planPlantFanout:141` | Plans per-zone planting orders | source-verified |
| Zone DE commit is live | `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit:166`, `#isZoneDEOp:51` | Persists per-zone direct-edit operations | source-verified |
| Strip-field builder is live | `src/farmbench/engine/crop-zones.ts#buildStripField:195` | Builds zoned field state | source-verified |
| Design intent requires identity | `lat.md/spatial-realism.md:11`, `lat.md/crops.md:17` | Zone lifecycle documented generically | committed-artifact |

## Full trace

1. **Public tool/action + schema.** Plant tools accept crop ids from `CROP_IDS:43`; no flower value.
2. **Registration / availability.** Generic registry only.
3. **Handler.** `plantZone:427` rejects or cannot resolve a flower crop.
4. **Engine mutation.** No flower zone stand.
5. **Scheduler / Night caller.** `planPlantFanout:141` has no flower crop.
6. **Persisted state + invariants.** No flower planting stamp.
7. **Observation / alert.** No flower zone stand view.
8. **Ledger / NAV settlement.** No flower seed expense.
9. **Exact symbols / evidence class.** Source rows **source-verified**, doc rows **committed-artifact**.

## Findings

FZONE-01 and FZONE-03 (Critical). Fix: add flower crop ids and seed lots, extend `validateZonePlant:294` to refuse a wrong flower/oilseed identity, and persist planting through `applyZoneDECommit:166`. See `findings-and-fixes.md`.

# Stage 7 — Nightly decay and shelf life — flower grading line

**Stage verdict:** PASS (source-verified)

Flower quality decays nightly from persisted holding conditions and flows into grade-adjusted settlement.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Night caller | `engine/agronomy.ts:1581` | source-verified | PASS — advanceStoredCropQuality live. |
| Flower decay | `engine/crop-quality.ts:1040-1049` | source-verified | PASS — advanceFlowerQuality. |
| Grade downgrade | `engine/flower-quality.ts:184` | source-verified | PASS — GRADE_ORDER step-down. |
| Price link | `engine/market-sale-paths.ts:128-141` | source-verified | PASS — settledLotPriceCents applies grade discount. |

## Complete trace

1. Public tool: none; decay is a Night system effect.
2. Scheduler/Night: `advanceStoredCropQuality` called from the night pass via `agronomy.ts:1581`.
3. Engine mutation: stored flower quality updated; grade may step down along the canonical order.
4. Observation: status discloses vase-life remaining, turgor and damage.
5. Sale: settled price reads the persisted grade through `settledLotPriceCents`.
6. Invariants: no caller grade label enters the decay or price path.

## Findings touching this stage

See `findings-and-fixes.md` for the ranked list. Stage-relevant IDs: none. Every material claim above is labelled `source-verified` (direct current-source read) or, where noted, `historical`. No runtime dispatcher probe was authorized, so no stage is marked `runtime-probed`.

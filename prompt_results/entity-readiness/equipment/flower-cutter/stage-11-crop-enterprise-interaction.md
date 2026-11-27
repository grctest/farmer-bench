# Stage 11 — Interaction with the crop and enterprise served

Verdict: **Not functional**. No crop-completion handler books a flower cut, no bloom-stage gate exists for `cut_flowers`/`sunflower_flowers`, and no grade-protected stem lot or cooler entry is produced.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail | No flower crop id and no cut operation |
| Reachable | Fail | No flower field or bloom window can be observed |
| Executed | Fail | `applyCropWorkOrderCompletion` has no flower effect branch |
| Effective | Fail | No grade, stem lot or cold-chain state changes |
| Observable and recoverable | Fail | `buildObservation:2280` cannot report a bloom window or per-cut labour |
| Settled and durable | Fail | No persisted flower cut result survives a tick |
| Repeatable and economical | Fail | No second cut on a regrown stand exists |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Crop completion is live | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion:2394` | Settles plant/spray/fertilize/harvest for known crop ids | source-verified |
| Field operations are live | `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion:1203` | Applies residue/till/cover effects; no stem cut | source-verified |
| Harvest lot minting is live | `src/farmbench/engine/harvest.ts#harvestToInventory:538` | Grain/produce lots, not bunches or florist grades | source-verified |
| Stored quality is live | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality:935` | Storability/forage bands; no cut-stem holding band | source-verified |
| Grade table lacks florist grades | `src/farmbench/engine/market-sale-paths.ts#GRADE_DISCOUNTS:46`, `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS:19` | No `florist_a/b/c`/`cull` rows | source-verified |
| Observation lacks bloom view | `src/farmbench/engine/observe.ts#buildObservation:2280` | No flower bloom/rain/per-cut block | source-verified |
| Design intent describes flowers | `lat.md/crops.md:17`, `lat.md/crop-operations.md:51` | Flowering stage and postharvest lines generic; no cut flowers | committed-artifact |

## Full trace

1. **Public tool/action + schema.** No flower-cut tool or argument exists.
2. **Registration / availability.** `TOOL_REGISTRY:578`; no flower prerequisite.
3. **Handler.** Work-order completion resolves effects by known operation/kind; no flower kind.
4. **Engine mutation.** `applyCropWorkOrderCompletion:2394` cannot book a cut or grade.
5. **Scheduler / Night caller.** No flower work order binds a cutter and crew.
6. **Persisted state + invariants.** No stem lot, cut counter or grade stamp.
7. **Observation / alert.** No bloom/rain/labour/cooler disclosure.
8. **Ledger / NAV settlement.** No grade-protected bunch sale reaches cash.
9. **Exact symbols / evidence class.** Source rows **source-verified**, doc rows **committed-artifact**.

## Findings

FCUT-02, FCUT-07 and FCUT-08 (Critical/High) apply. Fix the crop vocabulary, then add a flower-cut effect branch that stamps grade and stem lot through `applyCropWorkOrderCompletion:2394`. See `findings-and-fixes.md`.

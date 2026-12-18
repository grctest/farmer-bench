# Gate 7 — Recoverable at real cost (`cover_mix`)

Verdict: **Partially pass** [source-verified]. Late termination, grazing and re-seeding are reachable and persist a bounded recovery, but `terminate_intercrop` charges nothing, residue management has no action, and the grazing-then-terminate sequence stacks benefits instead of trading them off.

## Trace tuple

- **Public tool/action and schema**: `terminate_intercrop` (free), `terminate_crop` (work order: crew, fuel, wear), `graze_cover_crop` (labour cents), `plant_intercrop` / `plant_field` (re-seed, seed cost).
- **Registration/availability predicate**: as Gate 1; `graze_cover_crop` needs a herd.
- **Handler**: `terminateIntercrop`, `applyCoverTermination`, `grazeCoverCrop`, `plantIntercrop`.
- **Engine mutation**: termination stamps `terminatedYearIndex/Day`; re-seed replaces `intercrop` with a fresh record and `grazing: []`; grazing appends a record and lowers forage.
- **Scheduler/Night caller**: scheduler completion for the work-order route; direct tool invocation for the others.
- **Persisted state**: `intercrop`, `forageKgHa`, `fieldHistory`, soil N, `weedSeedbank`, `serviceCreditPostedYearIndex`.
- **Observation/alert**: `get_intercrop_status` `terminationEligible`; `cover_ready` alert.
- **Recovery action**: late termination, grazing, re-seed; mowing only as a forage cut (no cover-specific residue action).
- **Buyer/disposal gate**: none.
- **Ledger/NAV settlement**: termination posts N; work-order route may post the service credit; re-seed posts `seed`/`cash`.
- **Exact source symbols**: `terminateIntercrop`, `coverTerminationReady`, `applyCoverTermination`, `grazeCoverCrop`, `plantIntercrop`.
- **Evidence class**: source-verified.

## Assessment

| Recovery | Reachable | Cost | Bounded once | Residual damage |
|---|---|---|---|---|
| Late termination (tool) | yes, ≥30 days after planting [`intercropping.ts` 441-447] | **zero** — no cash, hours, fuel or machine; `costCents: 0` [470-474] | stand is stamped terminated; re-termination refused [438-440] | none; N credit is still full 43 kg/ha |
| Late termination (work order) | yes | crew/fuel/wear; can post service credit | stand cleared | weed seedbank only ×0.85 |
| Grazing | yes | `round(consumedKgHa × 0.4)` cents labour [`intercropping.ts` 340-343] | 8 records, 21-day rest | N credit still full on the tool route |
| Re-seed | yes | seed cost again (4,600¢/ac flat, or 93 lb/ac × 95¢/lb on `plant_field`) | 30-day age gate before the next termination | history/credit interplay |
| Residue management | **no caller** | n/a | n/a | N/mineralisation and weed-suppression effects cannot be traded |

## Failures

- **F-06 (Medium): residue removal is not a recoverable action.** `residueFate` is never supplied by a caller [source-verified: `crop-operations.ts` 1602, 1627; four call sites].
- **F-01/F-04 (Critical/High): recovery is profitable and stacking.** Graze mints feed reserve, then `terminate_intercrop` pays the full 43 kg/ha N at zero cost, and the post-graze service credit is still the full 5,000¢/ac on the work-order route [`intercropping.ts` 448-461; `crop-operations.ts` 1527-1572].
- **F-03 (High): no single authority for what a recovery banks**, because the four termination routes pay different N.

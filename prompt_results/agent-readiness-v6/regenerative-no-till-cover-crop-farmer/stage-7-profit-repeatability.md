# Stage 7 - Profit and repeatability

Reconciling cover seed, amendment, field-work, storage and sale costs; second cover cycle; year-boundary persistence; technical vs economic result. Evidence **source-verified**; no run executed.

## Evidence matrix

| Gate | Detail | Source symbol | Evidence | Verdict |
| --- | --- | --- | --- | --- |
| Cost capture | Cover seed (`seed` account), amendments (`fertilizer`/inventory), field work (work-order settlement), storage and sale each post to the ledger | `intercropping.ts#plantIntercrop`; `soil-amendments.ts:318-349`; `crop-operations.ts#applyFieldOperationCompletion`; `market-sale-paths.ts#sellSpotLot` | source-verified | Pass |
| Plan reconciliation | `get_field_budget` returns `cropPlanLedgerVariance`, but `realizedCostCents` sums only postings carrying `posting.fieldId`, and only two harvest repair postings are stamped with a field id | `src/farmbench/engine/crop-plan.ts#cropPlanLedgerVariance`, `#postingFieldId`; `src/farmbench/engine/crop-completion-harvest.ts:285,326`; `src/farmbench/tools/registry/field-work.ts:1930` | source-verified | F22-A (Medium) |
| NAV | Soil amendments, standing cover and harvested lots enter NAV through their persisted state; the scoring policy prices environmental quality (structure condition, soil N/P/K/compaction/stone, neighbour standing) with neutral defaults | `lat.md/scoring.md`; `src/farmbench/engine/scoring.ts#scoreFarmRun` | source-verified | Pass |
| Second cycle | Terminated companion can be replanted; amendment records are bounded and expire by clock; cover N credit is once per crop year | `intercropping.ts#plantIntercrop`, `#terminateIntercrop`; `soil-amendments.ts#isActiveAmendment`; `crop-operations.ts:1485-1495` | source-verified | Pass |
| Year-boundary persistence | Amendment `untilYearIndex` uses absolute ordinals so multi-year biochar persists across the year boundary; field history retains rotation memory | `soil-amendments.ts:301-317`; `field-history.ts` | source-verified | Pass |
| Guard paths | Insufficient funds, caps, windows, no-till conflicts and termination age all fail with specific codes and no state change | `soil-amendments.ts`; `intercropping.ts`; `registry-work-orders.ts:531` | source-verified | Pass |
| 365-day terminal run | No fixed-seed persona run was executed; no terminal state, profit or NAV is claimed | - | not re-probed | Not verifiable |

## Economic result

**Not verifiable.** The ledger identities are closed and every cover/amendment effect is consumed by a live agronomy path (source-verified), but no fixed-seed 365-day run was executed. Generic reference-year profitability is not evidence for this persona, and neither is one seed.

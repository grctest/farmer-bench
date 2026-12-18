# Gate 9 — Settled and durable (canola)

Verdict: **Pass** (source-derived; not re-probed).

Seed, N (no credit), hives, fuel, drying, inventory, receivables, liabilities and NAV post once through the ledger and survive replay/year rollover by persisted markers and state.

## Trace tuple

| Tuple field | Evidence |
|---|---|
| Public tool/action and schema | `plant_field`, `manage_bees`, `spray_field`, `harvest_field`, `store_grain`, `manage_storage`, `sell_spot`, `settle_elevator`, `settle_specialty_contract`, finance tools. |
| Registration and availability predicate | `TOOL_REGISTRY` / `availableToolsForState`. |
| Handler | domain handlers. |
| Engine mutation | `postLedgerEntry`; once-keyed posts (`postOnceKeyedLedgerEntry`) for seed, drying, apiary deposits and specialty settlement. |
| Scheduler/Night caller | scheduler completion `:2689`; market Night `market-system.ts:433`; finance Night. |
| Persisted state | ledger entries with `POST-` ids, work-order status/progress, lot quantities, stand cleared, contract `settledLotIds`, `seedSettled` stamp (`registry-work-order-planting.ts:226-241`). |
| Observation/alert | postings in `get_observation`; `session.harnessErrors` for a true fault. |
| Recovery action | re-run the idempotent action; a duplicate is a no-op or a typed refusal. |
| Buyer/disposal gate | Gate 8. |
| Ledger/NAV settlement | balanced double-entry; `computeNav` reads the same lots and liabilities. |
| Exact source symbol | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#postOnceKeyedLedgerEntry`; `scoring.ts#computeNav:1032`; `crop-completion-harvest.ts#applyHarvestCompletion:589`; `registry-work-order-planting.ts#markPlantingSeedSettled:226`. |
| Evidence class | source-verified. |

## Once-only and replay

| Effect | Guard | Evidence |
|---|---|---|
| Seed expense | `seedSettled` effect stamp; scheduler consumes seed once when the order binds | `registry-work-order-planting.ts:226-241`; `scheduler.md` "Work orders" |
| Harvest lot + cash | stand is cleared at completion; a second `applyHarvestCompletion` on the same order throws (`field.cropStand?.cropId !== crop.id`) instead of double-posting | `crop-completion-harvest.ts:601-607`, `:453` |
| Combine loss/dockage | `combineLossApplied` stamp and `hasCombineLossApplied` | `crop-operations.md` harvest losses |
| Drying fuel/fee | `dryerBatchOnceKey` | `drying.ts`; `crop-operations.md` hauling |
| Specialty premium | contract `settledLotIds` check returns `ALREADY_SETTLED` | `markets-specialty.ts:1032-1038` |
| Pollination booking deposit/refund | `pollinationDepositPostedCents` ledger marker + `pollinationDepositRefundOnceKey` | `bees.ts:1005-1030` |
| Legume N credit | only banked on the legume's own harvest settlement; canola banks zero | `crop-completion-harvest.ts:837-860` |
| Year rollover | state is carried, not re-initialised; `run_opening` is immutable for scoring | `clock.ts:100-131`; `persistence-formats.md` migration v8 |

## Notes

- `computeNav` is deterministic over state; a replay from the same state hash yields the same NAV.
- A duplicate completion after the stand is cleared fails closed with a `TypeError` (classified as `HARNESS_ERROR` by `classifyToolError`) rather than posting twice; the scheduler must not fire it twice. No probe was executed to demonstrate this.
- No dispatcher call was executed.

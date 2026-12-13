# Gate 9 — Settled and durable

Recovery cash, expense, indemnity and NAV post once and survive snapshots, replay and year rollover. Evidence class: **source-verified**; replay not re-probed.

| Settlement | Once mechanism | Evidence |
|---|---|---|
| Repair cash | `repairLedgerOnceKey` + ledger once-key check + pending guard | `machinery-repair.ts:126-135, 319-332` |
| Shop repair | job `complete` flag (`ALREADY_CONTAINED`) | `shop.ts#completeRepairJob` |
| Treatment | treatment id unique per herd/tick (+ phase suffix) | `livestock-health.ts#recordTreatment` |
| Sprayer clean/rinsate | per-machine record; rinsate id per machine/day | `sprayer-hygiene.ts#cleanSprayer`, `#rinsateRecordIdFor` |
| Drying | `dryerBatchOnceKey` + batch record | `drying.ts#recordFinishedDryingBatch` |
| Disposal | `refused-lot-disposal:<lotId>`, `contaminated-egg-disposal:<lotId>` | `food-safety.ts` |
| Custom work | `customWorkCompletionKey` / `isCustomWorkSettled` | `finance.ts:228-243` |
| Insurance | `preventedPlantingClaimKey` / `PaidKey` | `insurance-engine.ts:574-640` |
| Replant / harvest | order-id keyed completion | `crop-completion.ts`, `crop-completion-harvest.ts` |
| Ledger / snapshot | balanced postings, per-row hashes, content-hashed snapshots re-verified on read | `ledger.ts`, `snapshot-storage.ts#writeSnapshotImpl`, `#parseSnapshotRow` |

Replay of any recovery call in the same window returns an idempotent code or no-ops; the once key lives in the journal (or a persisted funds marker), so a dropped observation marker heals from the ledger instead of re-charging.

## Year rollover

Recovery records carry absolute ticks or year/day stamps; residual fields are ordinary state. `assertStateInvariants` re-validates on restore.

## Verdict

Gate 9 passes.

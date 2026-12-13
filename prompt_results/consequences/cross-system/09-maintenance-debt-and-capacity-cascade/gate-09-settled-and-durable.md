# Gate 9 — Settled and durable

Repair cash, accrued debt, liens and NAV post once and survive snapshots, replay and year rollover. Evidence class: **source-verified**; replay not re-probed.

| Settlement | Once mechanism | Evidence |
|---|---|---|
| Direct repair | `repairLedgerOnceKey(machineId, jobKey)` + `hasLedgerOnceKey` before any write + `REPAIR_ALREADY_PENDING` while `readyTick` is in the future | `machinery-repair.ts:319-332, 126-135` |
| Shop repair | job `complete` flag; `ALREADY_CONTAINED` on a second completion | `shop.ts#completeRepairJob` |
| Parts order | per-line arrival day; cash posted at order | `shop.ts#orderParts` |
| Scheduled maintenance | `maintenanceScheduled` cleared; notice ids include year/day/machine | `machinery-system.ts#runScheduledMaintenance` |
| Deferred upkeep | per (year, day, phase) tick key and per-year total key; posting through `applyEffects` | `finance-upkeep.ts` |
| Lay-up | price posted once per call; `layUpYearIndex` stamp | `machinery-system.ts#applyMachineLayUp` |
| Machine fire | once per fire event id (`settleMachineFireLoss`) | `machinery-system.ts:1786` |
| Auction | listing status + machine removal | `machinery-auction.ts:147-163, 310-325` |
| Processor/custom-work debt | `processorSlotLedgerKey`, `customWorkCompletionKey` | `livestock-processing.ts`, `finance.ts` |
| Ledger integrity | `postLedgerEntry` balanced entries; `assertLedgerBalanced`; snapshot hash re-verified on read | `ledger.ts`, `persistence/snapshot-storage.ts#parseSnapshotRow` |

Replay: a repeated repair call in the same job window hits the once key (`ALREADY_SETTLED`) or the pending guard; a repeated maintenance Night hits the funds marker; a repeated auction settle hits `AUCTION_CLOSED`.

## Year rollover

`readyTick` is an absolute tick, parts and jobs carry absolute year/day, and the upkeep total key is per year while the ledger posting persists. `capacityResourcesForState` and `autoResumeDecision` read the persisted machine fields, not a year-local cache, so a broken machine is still broken on day 1 of the new year.

## Verdict

Gate 9 passes.

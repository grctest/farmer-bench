# Stage 7 — Repair and parts

**Stage verdict: Fully functional**

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Result |
|---|---|---|---|
| `repair_machine` quotes through `repairQuoteCents` / `repairNetNavCents` | `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` (order 46/46.5); `src/farmbench/engine/machinery.ts#repairQuoteCents` (line 1042), `#repairNetNavCents` (line 1094) | source-verified | Pass |
| Downtime 2 or 4 days + parts delay 0/5/2, −1 express, −1 yard, floor 1 | `machinery.ts#repairDowntimeDays` (lines 1011–1039), `#repairPartsDelayDays` (lines 997–1003) | source-verified | Pass |
| Express costs 1.5× | `machinery.ts#REPAIR_EXPRESS_MULTIPLIER = 1.5` (line 994) and `repairQuoteCents` (lines 1051–1053) | source-verified | Pass |
| Yard repair = half cash quote + spare-parts lot + worker skill ≥0.5 for 4 crew-hours | `machinery-repair.ts` yard branch (lines 147–260, 355–392); `machinery.ts#machineRepairQuote` yard labour half (line 1159); `REPAIR_YARD_LABOUR_HOURS = 4` (line 39) | source-verified | Pass |
| `repair_structure` restores a building's condition/resale, storm damage capped at 40% | `machinery-repair.ts#repair_structure` (lines 502–646); `src/farmbench/engine/infrastructure-assets.ts#MAX_STORM_STRUCTURE_DAMAGE_PCT = 40` (line 123), `#applyStructureWeatherDamage` (line 1307) | source-verified | Pass |
| Failed bin/silo adds 0.25 spoilage each | `infrastructure-assets.ts#FAILED_BIN_SPOILAGE_STEP = 0.25`, `#failedStorageSpoilageFactor` (lines 1188–1226) | source-verified | Pass |
| Repair is distinguished from structure repair | two separate tool entries (orders 46 and 46.5); `repairStructureToolEntries` filter at line 742 | source-verified | Pass |

## Complete loop trace

- **Exposed.** `repair_machine` and `repair_structure` are separate provider-visible entries in `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries`. Schemas declare `machineId`, `vendor: dealer|yard`, `express`, `workerId`, `conditionGain`, with closed properties.
- **Reachable.** `repair_machine` refuses a gain of 0 when not out of service, a not-yet-ready machine (`readyTick > clock.ticks`), an invalid vendor, and yard repairs without a stocked spare-parts lot or an employed worker with `skill ≥ 0.5`. `repair_structure` requires a completed loader-bound `construct` order (`structure.lastConstructWorkOrderId`) and checks delivered/grounded/outOfService/laidUp plus catalog `construct` capability — resolving the prior struct-spread caveat.
- **Executed.** `machineRepairQuote` produces one record (`partsCents`, `labourCents`, `days`, `vendor`, `resumeWorkOrderIds`); `partsCents + labourCents` is exactly the repairs debit. The handler stamps `outOfService: true` and `readyTick`, records `repairResumeWorkOrderIds`, and restores condition via `repairMachine` → `withRecomputedResale`. `repair_structure` charges from the stable full-condition basis (`assetFullConditionValueCents`), applies `applyStructureConditionWrite` to restore condition and resale, reduces `stormDamagePct` proportionally, and clears linked storage failure at full condition (`clearLinkedStorageFailure`).
- **Effective.** Condition and resale rise, downtime is persisted, cash is debited once, inventory parts are credited for yard repairs, and paused operator-held work orders resume from the persisted list at completion. A structure repair also removes the `failed` mark on the linked `grain_bin`/`silo` asset, which drops the 0.25 spoilage step in the Night shrink path.
- **Observable and recoverable.** Codes include `NO_WORK_NEEDED`, `MACHINE_NOT_READY`, `INSUFFICIENT_PARTS` / `NO_SPARE_PARTS_LOT` (`buy`/`manage_shop`), `WORKER_SKILL_TOO_LOW`, `PRECONDITION_FAILED` with `start_work_order`/`activate_work_order`, `UNKNOWN_STRUCTURE`, `INSUFFICIENT_CASH`, `STRUCTURE_AT_FULL_CONDITION`. `publishedQuoteCents` (full-basis audit quote) and `repairQuote` (settlement authority) are both disclosed.
- **Settled and durable.** Repairs post balanced `repairs`/`cash`/`inventory` entries through `applyEffects`, once per `settlementKey`; `readyTick` and `repairResumeWorkOrderIds` persist; structure writes persist in `state.structures` and the registered-infrastructure NAV bucket. `postOnceKeyedLedgerEntry` / `repairLedgerOnceKey` prevent double posting.
- **Repeatable and economical.** Repeating a repair on a ready machine with no gain is refused; a second repair after further wear works. `repairNetNavCents` exposes the signed NAV effect so the agent can compare cash cost vs value gain. No runtime probe was performed.

**Bottom line:** Repair-as-time, parts/downtime math, yard/dealer split, express premium, and the loader→structure-repair coupling are all live, caller-proof and durable.

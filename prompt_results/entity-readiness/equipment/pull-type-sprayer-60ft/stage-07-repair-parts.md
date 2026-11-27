# Stage 7 — Repair and parts

**Stage verdict:** Fully functional. `repair_machine` is exposed with the advertised downtime (2 or 4 days + parts delay 0 in stock / 5 peak / 2 otherwise), express at 1.5× saving a day, yard repair at half cash with skill ≥0.5 and 4 crew-hours, a non-destructive rejection set, single ledger posting and a durable out-of-service/readyTick gate. (The same "wrong machine" caveat as stage 6 applies only if the sprayer itself was never worn; the repair mechanics themselves are intact.)

**Evidence class:** source-verified; no runtime probe.

## Evidence matrix

| # | Material claim | Class | Source symbol (file:line) | Gate | Result |
|---|---|---|---|---|---|
| 7.1 | `repair_machine` registered once, phase `M/A/E` | source-verified | `machinery-repair.ts#repairToolEntries:29-38` | Exposed | Pass |
| 7.2 | Parts delay 0 in stock / 5 peak / 2 otherwise | source-verified | `machinery.ts#repairPartsDelayDays:540-546`, `#isPeakRepairSeason:549-551` | Effective | Pass |
| 7.3 | Downtime base 2 (≤20 gain) or 4, express −1, yard −1, min 1 | source-verified | `machinery.ts#repairDowntimeDays:554-582` | Effective | Pass |
| 7.4 | Express 1.5×; yard half cash + skill ≥0.5 + 4 crew-hours | source-verified | `machinery.ts#REPAIR_EXPRESS_MULTIPLIER:537`, `#repairQuoteCents:585-597`; `machinery-repair.ts:24-25,108-114,193-216` | Effective | Pass |
| 7.5 | Rejected repair (unknown, invalid gain, full condition, bad vendor, no operator, exhausted, low skill, no parts, insufficient cash) debits nothing | source-verified | `machinery-repair.ts:45-71,73-79,98-114,123-139,197-199` | Observable+recoverable | Pass |
| 7.6 | Machine under repair is `outOfService` until `readyTick` | source-verified | `machinery-repair.ts:217-233`; `machinery-system.ts#completeReadyRepairs:493-533` | Effective | Pass |
| 7.7 | Quote and condition change post once through ledger | source-verified | `machinery-repair.ts:234-262` (`applyEffects` once); `machinery.ts#repairMachine:244-253`, `#withRecomputedResale:286` | Settled | Pass |
| 7.8 | `repairToolEntries` and `configureToolEntries` reachable from registry | source-verified | `registry/machinery.ts:634-636,679,841` | Reachable | Pass |

## Full end-to-end trace

**Public tool/action + exact schema.** `repair_machine` action `repair`, accepts `machineId`, `conditionGain` (default 20), `vendor` (`dealer|yard`), `express`, `workerId`; generated schema admits aliases (`machine_id`, `worker_id`). Shop alternative `manage_shop` via `shop.ts#shopToolEntries` (`lat.md/machinery-labor.md:65`).

**Registration / availability predicate.** `repairToolEntries` spread into `machineryToolEntries` (`registry/machinery.ts:635`); uniqueness at `registry.ts:432-441`; phase `M/A/E`.

**Handler.** `repair_machine.invoke` validates machine/gain/vendor/worker/parts/cash, computes `quotedCents = dealerRepairQuoteCents(...)`, yard halves it, sets `outOfService`, `readyTick = readyTickAfterDays(ticks, downtimeDays)`, `partsStatus`, `workshopJobId` (`machinery-repair.ts:39-233`), then posts one balanced effect (`:236-262`).

**Engine mutation.** `repairMachine` applies `withRecomputedResale(machine, condition + gain)` so condition, full-basis and resale move together (`machinery.ts:244-253,286-298`). Inventory spare-parts lot decremented for yard repairs (`machinery-repair.ts:117-157`).

**Scheduler/Night caller.** Night machinery pass calls `completeReadyRepairs` each tick and clears `outOfService` at/after `readyTick` with a `REPAIR_COMPLETED` notice (`machinery-system.ts:155,493-533`). Paused spray orders name `repair_machine` then `activate_work_order` as recovery (`lat.md/tools.md:24`).

**Persisted state + invariants.** `outOfService`, `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus`, `expressRequested`, `workshopJobId` on `MachineState`; invariants validate bounded/non-negative fields (`invariants-foundation.ts:302-305`).

**Observation/alert.** `get_machinery_status` reports outOfService, readyTick, repairTimeDays, partsStatus, vendor (`registry/machinery.ts:244-259`); repair completion notice emitted Nightly.

**Ledger/NAV settlement.** Single `applyEffects` posts `repairs` debit `costCents + partsValueCents`, `cash` credit `costCents`, `inventory` credit parts (`machinery-repair.ts:236-262`); condition gain raises machinery NAV via resale (`scoring.ts:461`).

**Exact source symbols.** `tools/registry/machinery-repair.ts#repairToolEntries:29`, `#repair_machine.invoke:39`; `engine/machinery.ts#repairPartsDelayDays:540`, `#repairDowntimeDays:554`, `#repairQuoteCents:585`, `#repairMachine:244`; `engine/machinery-system.ts#completeReadyRepairs:493`.

## Findings raised here
- None specific. SPS-60-01 explains why reaching a worn sprayer to repair may require explicit configuration first.

# Stage 7 — Repair and parts

This stage asks whether `repair_machine` on the second ID quotes through the engine helpers, charges true cost once, applies parts/downtime/vendor rules, and debits the correct machine.

## Evidence matrix

| Claim | Evidence class | Source symbol | Gate | Verdict |
|---|---|---|---|---|
| `repair_machine` resolves machine by `machineId`, validates `conditionGain`, `vendor` | source-verified | `tools/registry/machinery-repair.ts:39-80` | Exposed / Reachable | Pass |
| Quote via `repairQuoteCents`/`dealerRepairQuoteCents`; express 1.5×; yard half cash quote | source-verified | `machinery.ts:537`, `:585-597`, `:605-615`; `machinery-repair.ts:181-196` | Effective | Pass |
| `repairNetNavCents` = asset uplift − cash cost; NAV debits true cost once | source-verified | `machinery.ts:618-642`; `machinery-repair.ts:240-...` | Settled | Pass |
| Downtime = base 2 (gain ≤20) or 4, + parts delay (0 in stock / 5 peak / 2 otherwise), −1 express, −1 yard, floor 1 | source-verified | `machinery.ts:540-582`; `machinery-repair.ts:162-176` | Effective | Pass |
| Express costs 1.5×; peak days 110–150 and 270–310 | source-verified | `machinery.ts:536-537`, `:548-551` | Effective | Pass |
| Yard repair needs a `spare-parts` lot + worker skill ≥0.5 for 4 crew-hours (hired worker only; owner bypasses skill) | source-verified | `machinery-repair.ts:24-25`, `:84-116`, `:119-157`, `:200-216` | Effective | Partial |
| Repair sets `outOfService` and `readyTick` on that unit alone | source-verified | `machinery-repair.ts:217-235` | Effective | Pass |
| Recovery tool `repair_machine` named by breakdown alert | source-verified | `observe-alerts.ts:1499` | Observable | Pass |

## Full trace

**Public tool / action and exact schema.** `repair_machine` (`machinery`, `action: repair`, `phase: M/A/E`) at `tools/registry/machinery-repair.ts:29-...`; schema keys (`input-schema-fallbacks.json#tools.repair_machine`) include `machineId`/`machine_id`, `conditionGain`, `express`, `vendor`, `workerId`/`worker_id`/`operatorId`/`operator`.

**Registration / availability predicate.** One registration (`grep name: 'repair_machine'` → single hit); no availability predicate; dry-run wrapped.

**Handler.** `repair_machine.invoke` (`:39-...`): locate machine by id, validate conditionGain (>0 finite), compute `repairedCondition = min(100, condition + gain)` and `conditionGainApplied`; reject `MACHINE_AT_FULL_CONDITION` if no gain and not out of service; validate vendor `dealer`/`yard`; for yard, require a stocked `spare-parts` lot (`PARTS_UNAVAILABLE`) and a hired worker with skill ≥0.5 (`INSUFFICIENT_SKILL` — owner path skips this); compute `partsInStock`, `peakSeason`, `downtimeDays`; compute `publishedQuoteCents` (full basis, audit only) and `quotedCents` (dealer quote against current resale basis), yard cost = half; cash check; accrue 4 crew-hours for a hired worker through `updateWorkerDay`; write the repaired machine with `outOfService: true`, `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus`, `workshopJobId`; post ledger entries and return cost/gain/NAV data.

**Engine mutation.** Only `machines[index]` changes; other trucks untouched. `repairMachine` (`machinery.ts:244-253`) routes condition through `withRecomputedResale` so resale is recomputed from the stable `fullConditionValueCents` basis — no NAV compounding.

**Scheduler / Night caller.** `completeReadyRepairs` at `machinery-system.ts:155` clears `outOfService` when `readyTick` passes; scheduled maintenance is a separate Night path (stage 6).

**Persisted state + invariants.** `MachineState.condition`, `resaleValueCents`, `fullConditionValueCents`, `outOfService`, `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus`, `workshopJobId`; `invariants.ts:896-903` checks money bounds; unique bound machines at `:842`.

**Observation / alert.** `get_machinery_status` exposes `partsStatus`, `repairTimeDays`, `repairVendor`, `readyTick` (`machinery.ts:257-259`); breakdown alert names `repair_machine` (`observe-alerts.ts:1499`).

**Ledger / NAV settlement.** `applyEffects` posts the cash charge once (`machinery-repair.ts:236-...`); `repairNetNavCents` (`:634-642`) is returned for reporting; the asset uplift and cash charge are both reflected in scoring through condition/resale and ledger cash.

## Gate assessment

- **Exposed / Reachable / Executed — pass.** **Effective — partial:** all published quote/downtime/parts mechanics are live; the skill gate applies to hired workers but not the owner.
- **Observable and recoverable — pass.** Specific codes (`PARTS_UNAVAILABLE`, `INSUFFICIENT_SKILL`, `INSUFFICIENT_CASH`, `MACHINE_AT_FULL_CONDITION`) with recovery paths.
- **Settled and durable — pass.** Cash and condition persist once; no double charge found.
- **Repeatable and economical — pass (source-verified):** repeated repairs on the second unit work by construction; profitability is stage 12.

Evidence class: **source-verified**; runtime **not re-probed**.

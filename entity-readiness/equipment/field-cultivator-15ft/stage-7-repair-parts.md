# Stage 7 — Repair and parts

**Stage verdict: Partially functional.** Repair cash, downtime, parts delay, express and ledger/condition writes are real and non-destructive on rejection; the yard skill/crew gate is soft when `workerId` is omitted. Runtime not re-probed.

## Persona trace

The agent repairs a grounded/broken cultivator: dealer vs yard, express 1.5×, 2/4-day downtime plus parts delay (0 stocked / 5 peak / 2 otherwise), yard half cash with skill ≥0.5 and 4 crew-hours; a rejected repair debits nothing and a repair blocks tillage until ready.

### Evidence matrix

| Trace element | Exact source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| Public tool / action + schema | `repair_machine` (`tools/registry/machinery-repair.ts:29-296`) keys `machineId`, `conditionGain`, `vendor`, `express`, `workerId` (`input-schema-fallbacks.json:repair_machine`) | source-verified | Exposed | Pass |
| Registration / availability predicate | `repairToolEntries` spread once in `machineryToolEntries` (`machinery.ts:635`); phase M/A/E | source-verified | Exposed | Pass |
| Handler | `repair_machine.invoke` (`:39-294`) validates machine/gain/vendor, checks parts, computes quote/cost, `updateWorkerDay` for yard (`:203-216`), posts ledger, stamps `outOfService`, `readyTick`, `repairTimeDays` (`:217-262`) | source-verified | Executed | Pass |
| Engine mutation | `repairDowntimeDays` (`machinery.ts:554-582`): base 2 if gain≤20 else 4, +parts delay −express −yard, min 1; `repairPartsDelayDays` (`:540-546`) 0/5/2; `isPeakRepairSeason` days 110-150/270-310 (`:548-551`); `repairQuoteCents` (`:585-597`) ×1.5 express; `dealerRepairQuoteCents` (`:605-615`) uses current resale basis; `repairMachine` (`:243-253`) recomputes condition/resale | source-verified | Effective | Pass |
| Scheduler / Night caller | `completeReadyRepairs` (`machinery-system.ts:492-533`) clears `outOfService` at `readyTick`; `machineCapabilityVerdict` rejects grounded/out-of-service machines (`machine-capability.ts:74-92`) so repair blocks till | source-verified | Executed | Pass |
| Persisted state + invariants | `MachineState.readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus`, `expressRequested`, `workshopJobId` (`land-state.ts:52-65`); safe-integer/downtime guards (`machinery.ts:644-653`) | source-verified | Settled | Pass |
| Observation / alert | `get_machinery_status` shows `readyTick`, `partsStatus`, `repairTimeDays`, `repairVendor` (`machinery.ts:256-259`); breakdown alert names `repair_machine` then `activate_work_order` | source-verified | Observable | Pass |
| Ledger / NAV settlement | One `applyEffects` post `repairs`/`cash` (+`inventory` credit for consumed part) (`machinery-repair.ts:236-262`); `repairValueGainCents`/`repairNetNavCents` (`:276-281`) reported | source-verified | Settled | Pass |
| Exact soft gate | Yard `found.skill < 0.5` and `REPAIR_YARD_LABOUR_HOURS=4` apply only when `workerId` names a hired hand (`machinery-repair.ts:84-116,203-216`); omitting `workerId` defaults to `W-owner` with no skill/fatigue check | source-verified | Effective | Fail (FC-10) |

## Full trace

1. **Public tool/action + schema**: one repair tool with vendor/express/worker overrides; all documented keys are in the closed schema.
2. **Registration/availability**: exposed once; no duplicate repair registration.
3. **Handler → engine mutation**: repairs immediately restore condition (one write) but keep the machine out of service until `readyTick`; cash is checked before any mutation, so `INSUFFICIENT_CASH`, `PARTS_UNAVAILABLE`, `INSUFFICIENT_SKILL` are non-destructive.
4. **Scheduler/Night caller**: Night pass returns the machine to service; scheduler gate keeps grounded/broken machines off till orders.
5. **Persisted state/invariants**: downtime and parts status persist; idempotency via dispatcher callId/hash prevents duplicate click settlement.
6. **Observation/alert**: specific codes and recovery tool hints.
7. **Ledger/NAV**: one balanced posting; NAV uplift from condition recomputation.
8. **Evidence class**: `source-verified`.

## Gate assessment

Exposed/Reachable/Executed/Settled/Observable Pass; Effective **Fail** only for the yard soft gate (FC-10); Repeatable source-pass, runtime not re-probed. Quote/condition change posts once and there is no second cash leg.

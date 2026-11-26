# Stage 7 — Repair and parts

**Verdict: Partially functional.** Downtime, parts delay, express premium and single-post settlement are live. The yard-repair half-cash path bypasses the skill floor and crew-hour charge when the agent omits `workerId`.

## Evidence matrix

| Material claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| `repair_machine` exposed once, phase M/A/E | `tools/registry/machinery-repair.ts#repairToolEntries:29-39`; `machinery.ts:635` | source-verified | Exposed | Pass |
| 2 or 4 base days + 0/5/2 parts delay; express −1 d, yard −1 d | `machinery.ts#repairDowntimeDays:554-582`, `#repairPartsDelayDays:540-546`, `#isPeakRepairSeason:549-551` | source-verified | Executed | Pass |
| Express 1.5× price | `machinery.ts#REPAIR_EXPRESS_MULTIPLIER:537`, `#repairQuoteCents:585-597` | source-verified | Executed | Pass |
| Yard = half cash only with skill ≥0.5 and 4 crew-hours | `machinery-repair.ts:94-116,193-216` | source-verified | Effective | **Fail (CP12-007)** |
| Rejected repair debits nothing | `machinery-repair.ts:45-59,65-71,97-114,123-140,197-199` all return unchanged `state` | source-verified | Recoverable | Pass |
| Plow under repair cannot till | `machine.outOfService`/`readyTick` at `machinery-repair.ts:217-233`; gate `machine-capability.ts:74-92`, `scheduler/index.ts:567-586`; ready at `machinery-system.ts:493-533` | source-verified | Executed | Pass |
| Quote and condition post once through ledger | `machinery-repair.ts:236-262` (single `applyEffects`); `repairMachine` `machinery.ts:243-253`; `withRecomputedResale:286` | source-verified | Settled | Pass |
| Full-condition basis avoids NAV compounding | `machinery.ts#dealerRepairQuoteCents:605-615`, `#repairValueGainCents:618-631`, `#fullConditionValueCents:256-263` | source-verified | Settled | Pass |

## Full trace

- **Public tool/action + schema.** `repair_machine` (`domain: machinery`, `action: repair`, `phase: M/A/E`, `order: 46`) generated schema admits `machineId`, `conditionGain`, `vendor`, `express`, `workerId`/`worker_id` (`input-schema-fallbacks.json` key `repair_machine`). `get_machinery_status` reports `partsStatus`, `repairTimeDays`, `repairVendor`, `readyTick`.
- **Registration/availability predicate.** `repairToolEntries` spreads once at `machinery.ts:635`; no shadow repair registration; machinery domain and dry-run wrapping apply.
- **Dispatcher path.** Standard; no caller-controlled price — `quotedCents` is engine-derived from machine state; unknown `vendor` rejected.
- **Handler.** `repair_machine` validates machine and `conditionGain`, resolves yard/dealer, checks worker (skill gate only when a hired worker id is supplied), checks spare parts for yard, computes downtime and quote, checks cash, optionally charges 4 hired-hours, stamps `outOfService`/`readyTick`, posts one ledger entry, returns quote/valueGain/netNav data.
- **Engine mutation.** `repairMachine` (`machinery.ts:243-253`) writes condition and resale through `withRecomputedResale`; `readyTickAfterDays` (`:644-653`) sets `readyTick = ticks + days*4`.
- **Scheduler/Night caller.** `completeReadyRepairs` (`machinery-system.ts:493-533`) clears `outOfService` when `readyTick <= clock.ticks` and posts `REPAIR_COMPLETED`. Broken machines pause orders in `createMachinerySystem` (`machinery-system.ts:262-275`).
- **Persisted state + invariants.** `machine.condition`, `fullConditionValueCents`, `resaleValueCents`, `outOfService`, `readyTick`, `partsStatus`, `repairVendor`, `workshopJobId`, `expressRequested`, inventory lot decrement; ledger postings and cash recomputed from ledger.
- **Observation/alert.** `MACHINE_BREAKDOWN` alert names `repair_machine` (`observe-alerts.ts:1499`); `REPAIR_COMPLETED` notice at `machinery-system.ts:517-530`; `get_machinery_status` exposes all repair fields.
- **Ledger/NAV settlement.** One `applyEffects` post debits `repairs` and credits `cash` (plus inventory credit for consumed parts) — `machinery-repair.ts:236-262`; condition uplift updates NAV once via the condition single-writer.
- **Evidence class:** source-verified; runtime not re-probed.

## Gaps carried forward
CP12-007 (High). See `findings-and-fixes.md`.

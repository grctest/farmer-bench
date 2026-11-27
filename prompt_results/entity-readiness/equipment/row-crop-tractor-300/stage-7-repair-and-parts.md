# Stage 7 — Repair and parts

This stage covers `repair_machine`, `repairQuoteCents`/`dealerRepairQuoteCents`, `repairNetNavCents`, downtime (2/4 days), parts delay (0/5/2), express/yard modifiers, the spare-parts lot and skill gate, and one-time NAV debit. Verdict: **partially functional** — the economics/downtime are source-live and caller-proof; the yard skill gate is bypassable via the default owner (F12).

## Evidence matrix

| Claim | Evidence | Source symbol | Class | Gate | Result |
|---|---|---|---|---|---|
| Quotes engine-derived; no caller price | `dealerRepairQuoteCents` from machine resale basis | `tools/registry/machinery-repair.ts:181-190`; `engine/machinery.ts:585-642` | source-verified | Effective | Pass |
| Downtime: 2/4 base + parts 0/5/2 −1 express −1 yard, floor 1 | exact formula; peak days 110–150/270–310 | `engine/machinery.ts:539-582` | source-verified | Effective | Pass |
| Express costs 1.5×, yard half cash quote | `REPAIR_EXPRESS_MULTIPLIER`; handler cost branch | `engine/machinery.ts:537,585-597`; `machinery-repair.ts:193-196` | source-verified | Effective | Pass |
| Yard needs spare-parts lot + worker skill ≥0.5 + 4 crew-hours | parts check live; skill only for named worker | `machinery-repair.ts:84-116,117-157,200-216` | source-verified | Reachable | **Partial — F12** |
| NAV debits true cost once | balanced `repairs` debit / `cash` credit (+inventory credit) | `machinery-repair.ts:236-262`; `engine/effects.ts:136` | source-verified | Settled | Pass |
| `repairNetNavCents` reported; downtime persistence | handler returns net; stamps readyTick/vendor/days | `machinery-repair.ts:271-285`; `machinery-repair.ts:217-233` | source-verified | Observable | Pass |
| Recovery from breakdown actionable | rejection codes + observation alert | `observe-views.ts:2069-2107` | source-verified | Observable | Pass |

## Full trace

**Public tool/action and exact schema.** `repair_machine` (machinery/repair, `M/A/E`) closed keys `machineId`, `conditionGain`, `vendor` (`dealer|yard`), `express`, `workerId`/`worker_id` (`input-schema-fallbacks.json#repair_machine`; `tools/registry/machinery-repair.ts:29-39`). No price argument is accepted.

**Registration/availability predicate.** `repairToolEntries` imported once into `machineryToolEntries` (`registry/machinery.ts:635`); available in interactive phases, resolved by machine id.

**Handler and engine mutation.** Validates machine and positive `conditionGain`, rejects full condition, resolves vendor and worker, and for yard consumes one spare-parts lot (`:117-157`). `partsInStock` is true for yard or when a spare-parts lot exists (`:163-168`); `repairDowntimeDays` computes calendar days with peak-season and vendor modifiers (`:170-176`). Cash quote is `dealerRepairQuoteCents` (resale basis) for dealer, half that for yard (`:186-196`). `repairMachine` restores condition through the canonical `withRecomputedResale`; the handler stamps `outOfService: true`, `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus`, `workshopJobId`, `expressRequested` (`:217-233`). Labour hours accrue for a named worker (`:203-216`).

**Scheduler/Night caller.** `completeReadyRepairs` returns the machine to service at `readyTick` with a `REPAIR_COMPLETED` notice (`engine/machinery-system.ts:493-533`); paused orders must be resumed explicitly via `activate_work_order` (no auto-resume), and the observation alert names both tools (`observe-views.ts:2069-2107`). `scheduler/index.ts` re-checks machine availability each tick.

**Persisted state and invariants.** `MachineState.condition`, `fullConditionValueCents`, `resaleValueCents`, `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus`, `expressRequested` (`state/land-state.ts:43-64`); inventory lot quantity/value reduced for yard parts; worker fatigue/pay updated. Invariants check unique ids and non-negative quantities (`state/invariants.ts:789-844,854-980`).

**Observation/alert.** Response includes `costCents`, `publishedQuoteCents`, `valueGainCents`, `netNavCents`, `downtimeDays`, `partsInStock`, `vendor`, labour info (`machinery-repair.ts:271-293`) — specific and non-destructive on rejection (`INSUFFICIENT_CASH`, `PARTS_UNAVAILABLE`, `INSUFFICIENT_SKILL`, `NO_OPERATOR`). The machine's `partsStatus`/`repairTimeDays` are also in `get_machinery_status`.

**Ledger/NAV settlement.** `applyEffects` posts a balanced entry: `repairs` debit of `costCents + partsValueCents`, `cash` credit of `costCents`, `inventory` credit of `partsValueCents` when parts consumed (`machinery-repair.ts:236-262`). NAV rises by the condition gain via canonical resale recomputation and falls by the cash charge, captured in `repairNetNavCents` (`engine/machinery.ts:633-642`). No caller-supplied quote.

**Exact source symbols.** `engine/machinery.ts#repairDowntimeDays#repairPartsDelayDays#isPeakRepairSeason#repairQuoteCents#dealerRepairQuoteCents#repairValueGainCents#repairNetNavCents#REPAIR_EXPRESS_MULTIPLIER#repairMachine`; `tools/registry/machinery-repair.ts#repairToolEntries`; `engine/machinery-system.ts#completeReadyRepairs`.

**Evidence class.** All source-verified; no runtime probe.

## Stage verdict

**Partially functional.** Repair economics, parts delays, downtime, express/yard pricing and once-only NAV settlement are source-live. The yard skill gate is not enforced for the default owner (F12).

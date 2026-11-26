# Stage 8 — Repair and parts

**Stage verdict:** Functional. All evidence `source-verified`; runtime `not re-probed`.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| Parts pricing delays 0 stocked / 5 peak / 2 baseline | `engine/machinery.ts#repairPartsDelayDays:540-546`; `#isPeakRepairSeason:549-551` (days 110–150, 270–310); live via `repairDowntimeDays:554-582` called at `machinery-repair.ts:170-176` | `source-verified` | Effective | Pass — peak-season booking waits 5 days without stocked parts |
| Downtime 2 or 4 days, express −1, yard −1, floor 1 | `repairDowntimeDays:575-581` (`conditionGain ≤20 ? 2 : 4`, minus express/yard, `Math.max(1,…)`); `readyTickAfterDays:645-653` (×4 ticks/day) | `source-verified` | Executed | Pass — `readyTick` persisted; `completeReadyRepairs` (`machinery-system.ts:493-533`) returns the unit at Night |
| Express 1.5×, yard half cash with skill ≥0.5 and 4 crew-hours | `REPAIR_EXPRESS_MULTIPLIER 1.5` (`machinery.ts:537`), `repairQuoteCents:585-597`; yard `costCents = quotedCents/2` (`machinery-repair.ts:193-196`), skill gate `:108-114`, `REPAIR_YARD_LABOUR_HOURS = 4` (`:25`, applied `:203-215`) | `source-verified` | Effective | Pass — yard also consumes a `spare-parts` lot (`:119-157`) |
| `repairToolEntries` exposes full/express/yard with an exact schema | `tools/registry/machinery-repair.ts#repairToolEntries:29-296` (`repair_machine` `action repair`, `M/A/E`, generated closed schema keys `machineId`, `conditionGain`, `express`, `vendor`, `workerId`); spread at `machinery.ts:635` | `source-verified` | Exposed / Reachable | Pass — one registration, provider-visible, no state predicate |
| Rejected quote consumes nothing | all rejection branches return unchanged `state` (`machinery-repair.ts:45-71,72-79,99-114,123-156,197-199`); mutation occurs only after the cash check | `source-verified` | Recoverable | Pass — `UNKNOWN_MACHINE`, `VALIDATION_ERROR`, `MACHINE_AT_FULL_CONDITION`, `NO_OPERATOR`, `OPERATOR_EXHAUSTED`, `INSUFFICIENT_SKILL`, `PARTS_UNAVAILABLE`, `INSUFFICIENT_CASH` |
| Restored condition and hours match the quote | `repairMachine` (`machinery.ts:243-253`) → `withRecomputedResale`; handler stamps `repaired` and `repairTimeDays` (`machinery-repair.ts:217-235`); data echoes `costCents`, `publishedQuoteCents`, `valueGainCents`, `netNavCents` (`:271-292`) | `source-verified` | Effective / Settled | Pass — gain applied once at `machine.condition + conditionGainApplied`; no double charge |

## Full end-to-end trace

- **Public tool / action + exact schema:** `repair_machine` (`M/A/E`, `machineId`, `conditionGain` default 20, `express`, `vendor:'dealer'|'yard'`, `workerId`/`operatorId`/`operator`); `get_machinery_status` (read `readyTick`, `partsStatus`, `repairVendor`).
- **Registration / availability predicate:** `repairToolEntries` single `repair_machine` entry (`machinery-repair.ts:30-296`) spread at `tools/registry/machinery.ts:635`; provider-visible, no `available` predicate.
- **Handler:** `repair_machine` `machinery-repair.ts:39-294`; `repair_structure` `:297-395` (out of scope except shared ledger pattern).
- **Engine mutation:** `repairMachine`/`withRecomputedResale` (`machinery.ts:243-253,286-298`); `updateWorkerDay` (`:203-215`); `spare-parts` lot decrement (`:145-157`); `outOfService`, `readyTick`, `partsStatus`, `workshopJobId` (`:217-233`).
- **Scheduler / Night caller:** `completeReadyRepairs` (`machinery-system.ts:493-533`) clears `outOfService` when `readyTick ≤ clock.ticks`; `REPAIR_COMPLETED` notice; paused orders resume via `autoResumeDecision` (`scheduler/carry-over.ts`), not automatically.
- **Persisted state + invariants:** `machine.condition`, `fullConditionValueCents`, `resaleValueCents`, `readyTick`, `partsStatus`, `labour.workers[].payAccruedCents`, `inventory` parts lot; invariants `state/invariants.ts:896-902`, `state/invariants-extra.ts#assertConditions`.
- **Observation / alert:** status `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus` (`machinery.ts:256-259`); breakdown alert names `repair_machine` + `activate_work_order`; `get_machinery_status` is the enabling read.
- **Ledger / NAV settlement:** `repairs` debit / `cash` credit of `costCents + partsValueCents` (`machinery-repair.ts:236-262`); `inventory` credit for consumed part (`:251-259`); asset uplift `repairValueGainCents` (`machinery.ts:617-631`), NAV machinery bucket `scoring.ts:461-462`.
- **Exact source symbols / evidence class:** all `source-verified`; runtime `not re-probed`.
- **Callers / rollback / duplicates / economics:** `repairQuoteCents` has live callers in both `dealerRepairQuoteCents` and `runScheduledMaintenance`; `repairDowntimeDays` live in repair tool and `shop.ts#openRepairJob`; quoted price is engine-derived from persisted resale, never caller-supplied.

## Finding references

- none stage-local; cross-cutting `LCS-007` and `LCS-009` can distort the asset basis a repair restores, but the repair path itself settles correctly.

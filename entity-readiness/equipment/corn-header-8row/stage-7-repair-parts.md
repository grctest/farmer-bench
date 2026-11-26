# Stage 7 — Repair and parts

This stage asks whether repair restores condition and clears the grounded state for a real price and delay, whether the named repair path exists, and whether a second claim fails safely. Evidence is `source-verified`; runtime **not re-probed**.

## Seven gates

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `repair_machine` is a single registered tool with generated closed schema; `repair_structure` is a separate structure-only tool. |
| Reachable | Pass | `M/A/E`, machinery domain; `NO_OPERATOR/INSUFFICIENT_SKILL/PARTS_UNAVAILABLE` gates are specific. |
| Executed | Pass | Handler computes condition gain, cost, downtime, parts and labour, and posts one ledger entry. |
| Effective | Partial | `repairMachine` restores condition/resale and sets a readyTick; no guard blocks a second pending claim. |
| Observable + recoverable | Pass | Result carries `downtimeDays`, `costCents`, `readyTick`, `partsStatus`; `buildObservation` names `repair_machine` after breakdown. |
| Settled + durable | Pass | One `repairs`/`cash` post, parts inventory decremented, worker pay accrued; survives ticks. |
| Repeatable + economical | Not verifiable | No fixed-seed probe; repeat claim can re-post while pending. |

## Evidence matrix

| Claim | Public tool / exact schema | Registration / availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state + invariants | Observation / alert | Ledger / NAV | Source symbols (file:line) | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| Repair path exists | `repair_machine` (`machineId`, `conditionGain`, `vendor`, `express`, `workerId`) | `repairToolEntries`, one name | `registry/machinery-repair.ts:39-295` | `repairMachine` + `outOfService`, `readyTick` | `completeReadyRepairs` at Night | condition, resale, parts, worker pay | `MACHINE_BREAKDOWN → repair_machine` | one `repairs`/`cash`, optional `inventory` | `machinery-repair.ts:29,39-295`; `machinery-system.ts:155,1138-1150` | source-verified |
| Downtime from damage | `express`, `vendor` | same | `repairDowntimeDays` | `repairTimeDays`, `readyTick` | Night clears when due | `readyTick` | result `downtimeDays` | — | `machinery.ts#repairDowntimeDays:554-583`; `machinery-repair.ts:169-176` | source-verified |
| Parts/labour once | `vendor=yard`, `workerId` | same | consumes `spare-parts` lot, `updateWorkerDay` | inventory decrement, pay accrual | — | `inventory`, `labour` | `partsStatus` | `inventory` credit for parts | `machinery-repair.ts:117-157,200-216,236-262` | source-verified |
| Second claim | same call with distinct `callId` | same | no `readyTick` guard | re-posts and extends timer | — | `outOfService:true` persists | no `REPAIR_ALREADY_PENDING` | second charge | `machinery-repair.ts:60-71,217-262` | source-verified |
| Named symbol | `repairStructureToolEntries` | **does not exist** | — | — | — | — | — | — | `machinery-repair.ts:29,297-395` | source-verified |

## Full trace

1. **Public tool / schema.** `repair_machine` generated schema admits `machineId`, `conditionGain`, `vendor`, `express`, `workerId` (aliases `worker_id`/`operator`); `repair_structure` is registered separately.
2. **Registration / availability.** `repairToolEntries` spread into machinery tools (`registry/machinery.ts:635`); duplicate-name assertion passes; phase `M/A/E`; no placeholder.
3. **Dispatcher.** `invokeToolCore` validates args; idempotency by `callId` + content hash means a repeated identical call is cached, but a distinct callId creates a second charge.
4. **Handler.** `machinery-repair.ts#invoke` resolves the machine by `machineId` (works for a header fleet entry), computes `conditionGainApplied`, validates vendor/worker/parts, computes quote/downtime, and posts (`:39-294`).
5. **Engine mutation.** `repairMachine` restores condition via `withRecomputedResale`; the handler sets `outOfService:true` and `readyTick` (`:217-233`); Night `completeReadyRepairs` clears it.
6. **Scheduler / Night.** Repair auto-resume of paused orders is documented in `scheduler.md#Carry-over`; the machinery Night pass completes ready repairs (`machinery-system.ts:155`).
7. **Persisted state + invariants.** Condition, resale, `outOfService`, `readyTick`, `partsStatus`, inventory and labour pay survive ticks; invariants check money/bounds.
8. **Observation / alert.** Breakdown alert names `repair_machine`; observation exposes service due and flood/lay-up state (`observe-views.ts:1208-1215`).
9. **Ledger / NAV.** Balanced `repairs` debit and `cash` credit; parts credit; NAV asset uplift from restored condition is offset by the charge.
10. **Evidence class.** Source-verified; no runtime probe.

## Finding links

F-07a (named symbol absent), F-07b (repeat pending claim not rejected). See `findings-and-fixes.md`.

**Stage verdict: Mostly functional.**

# Stage 7 — Repair and parts

**Stage verdict: Partially functional.** Downtime (2/4 days), parts delay (0 in stock, 5 peak, 2 otherwise), express 1.5×, yard half-cash, ledger-once and "under repair cannot plant" are live. The advertised yard skill≥0.5 gate is bypassed for the owner default, and a rejected repair debits nothing (pass). All claims `source-verified`; runtime **not re-probed**.

## Evidence matrix

| Claim | Source symbol (`file:line`) | Evidence class | Gate |
|---|---|---|---|
| `repairDowntimeDays` base 2/4 by gain, parts delay added, express −1, yard −1, floor 1 | `src/farmbench/engine/machinery.ts:553-582`; `repairPartsDelayDays` 539-546; `isPeakRepairSeason` 548-551 | source-verified | Effective |
| Express multiplier 1.5 | `machinery.ts:536-537`, `585-597` `repairQuoteCents` | source-verified | Effective |
| Parts delay: 0 in stock / 5 peak / 2 otherwise | `machinery.ts:539-546` | source-verified | Effective |
| Yard repair half cash + 4 crew-hours + skill≥0.5 for a named hired worker | `tools/registry/machinery-repair.ts:24-25`, `94-115`, `191-196`, `203-216` | source-verified | Effective (F-08: owner bypass) |
| Owner default `W-owner` skips the skill gate entirely | `tools/registry/machinery-repair.ts:94-115` (`if (workerId.length>0 && workerId!=='W-owner')`) | source-verified | Reachable (F-08) |
| Rejected repair (unknown machine / bad gain / insufficient cash / no parts / skill) returns unmodified state | `machinery-repair.ts:42-71`, `97-115`, `119-130`, `197-199` | source-verified | Observable / Recoverable |
| Under-repair machine is `outOfService` until `readyTick`, and completion clears it | `machinery-repair.ts:217-233`; `engine/machinery-system.ts:493-533` `completeReadyRepairs` | source-verified | Effective |
| Quote and condition change post once through ledger | `machinery-repair.ts:236-262` (`applyEffects`, debit repairs / credit cash / credit inventory), `263-293` (data) | source-verified | Settled |
| Machine capability gate refuses out-of-service machines for any work order | `engine/scheduler/machine-capability.ts:74-91` | source-verified | Effective |

## End-to-end trace

1. **Public tool / action + exact schema.** `repair_machine` (`tools/registry/machinery-repair.ts:29-295`), domain `machinery`, action `repair`, phase `M/A/E`; declares `machineId`, `conditionGain` (default 20), `vendor` (dealer/yard), `express`, `workerId`; generated/closed schema per `tools/registry.ts:398-427`.
2. **Registration / availability predicate.** `repairToolEntries` spread into `machineryToolEntries` (`tools/registry/machinery.ts:77`, `635`) → `TOOL_REGISTRY`; dispatcher phase check `M/A/E`.
3. **Handler.** Resolve machine (41-51), clamp gain to 100 (52-71), resolve vendor/worker and skill gate (72-115), resolve parts lot for yard (117-157), compute downtime/quote (162-196), cash check (197-199), stamp `outOfService`/`readyTick` (217-233), post ledger (236-262).
4. **Engine mutation.** `repairMachine` restores condition via `withRecomputedResale` (`machinery.ts:243-253`); `readyTickAfterDays` (644-653) converts days to ticks; `completeReadyRepairs` clears the flag at the Night machinery pass.
5. **Scheduler / Night caller.** `completeReadyRepairs` runs each tick (`machinery-system.ts:155`); breakdown pauses orders (262-275); repair completion is observable via `REPAIR_COMPLETED` notice (517-531).
6. **Persisted state + invariants.** `outOfService`, `readyTick`, `partsStatus`, `repairTimeDays`, `vendor`, `workshopJobId` persist; machine value invariants apply.
7. **Observation / alert.** `get_machinery_status` exposes all repair fields; work-order pause alert names `repair_machine` then `activate_work_order`.
8. **Ledger / NAV settlement.** Single balanced posting; `repairValueGainCents`/`repairNetNavCents` reported; condition/resale recomputed once.
9. **Exact source symbols**: as listed. **Evidence class:** `source-verified`; no dispatcher probe.

## Seven gates

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | Single `repair_machine`; schema admits all actions/aliases. |
| Reachable | Pass | Cash/parts/skill gates are explicit; rejection codes specific. |
| Executed | Pass | Handler mutates machine and posts ledger; downtime is real. |
| Effective | **Partial** | Yard skill gate bypasses owner default (F-08); all other math live. |
| Observable + recoverable | Pass | Paused orders name the repair and activation tools. |
| Settled + durable | Pass | One posting; condition/resale recomputed canonically. |
| Repeatable + economical | Pass (technical) | A second repair needs a positive gain or an out-of-service machine. |

**Stage finding links:** F-08 (Medium).

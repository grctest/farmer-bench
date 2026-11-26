# Stage 7 — Repair and parts

Scope: repair quote, downtime, parts delay, express/yard variants, skill gate, rejected repairs, out-of-service gate. Seed/ruleset/horizon: fixed seed not executed; `standard`; 365 days. Runtime **not re-probed**.

## Verdict

- Overall stage verdict: **Partially functional** (source-verified).
- Technical support: quote, downtime and parts-delay math are live and the machine is grounded while `outOfService`; the yard skill/crew gate is bypassable when no hired `workerId` is supplied.
- Economic result: half-cash yard repair is reachable without skill evidence — an economic exploit (BALER-008).

## Evidence matrix

| Claim | Evidence class | Source / artifact | Result |
|---|---|---|---|
| `repairDowntimeDays` 2/4 days + parts 0 stock / 5 peak / 2 otherwise | source-verified | `machinery.ts:539-582`; `repairPartsDelayDays` `:540-546`; peak window `:548-551` | pass (express -1, yard -1, floor 1) |
| Express 1.5×; yard half cash with skill >=0.5 and 4 crew-hours | source-verified | `REPAIR_EXPRESS_MULTIPLIER` `machinery.ts:537`; `repairQuoteCents` `:585-597`; `tools/registry/machinery-repair.ts:193-216` | **partial**: yard half-cash works, but skill/crew check only runs when a named non-owner `workerId` is supplied (BALER-008) |
| Rejected repair debits nothing | source-verified | early returns at `machinery-repair.ts:45-71,73-79,97-115,123-139,151-163,197-199` precede `applyEffects` `:236-262` | pass |
| Baler under repair cannot bale | source-verified | `outOfService: true` set at `machinery-repair.ts:217-233`; activation refuses `MACHINE_OUT_OF_SERVICE` `tools/registry-work-order-activation.ts:113-116`; scheduler pauses `scheduler/index.ts:569-585` | pass |
| Quote and condition post once through ledger | source-verified | single `applyEffects` posting (`machinery-repair.ts:236-262`); `repairMachine` `machinery.ts:244-253` with `withRecomputedResale` | pass |

## Full trace

- **Public tool/action + exact schema** — `repair_machine` `tools/registry/machinery-repair.ts:33-296` (domain `machinery`, phase `M/A/E`, action `repair`); fallback schema keys include `machineId`, `conditionGain`, `vendor`, `express`, `workerId` (`tools/input-schema-fallbacks.json`) [source-verified].
- **Registration / availability predicate** — `repairToolEntries` order 46/46.5 assembled into `machineryToolEntries` (`tools/registry/machinery.ts:635`); no prerequisite predicate preventing repair of an active machine [source-verified].
- **Handler** — validates machine, positive `conditionGain`, `vendor`, worker availability/skill, spare-parts lot for yard, cash, downtime and quote; yard labour charges 4 hours at 1.5× overtime (`machinery-repair.ts:39-216`) [source-verified].
- **Engine mutation** — `repairMachine` restores condition and recomputes resale; stamps `outOfService`, `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus`, `workshopJobId` (`:217-235`) [source-verified].
- **Scheduler / Night caller** — `readyTick` releases service in Night machinery pass (`machinery-system.ts:490-511`); active/reserved orders on a broken machine are paused (`machinery-system.ts:262-275`) [source-verified].
- **Persisted state + invariants** — machine `outOfService`, `readyTick`, `repairTimeDays`, `partsStatus`; uniqueness/condition bounds `state/invariants.ts:795,892-902` [source-verified].
- **Observation / alert** — `get_machinery_status` reports `outOfService`, `readyTick`, `partsStatus`, `repairTimeDays`, `repairVendor` (`tools/registry/machinery.ts:244-260`); breakdown pause alert names `repair_machine` and `activate_work_order` (`lat.md/tools.md:24`) [source-verified].
- **Ledger / NAV settlement** — one balanced posting debits `repairs` (cost + parts value) and credits `cash` (cost) and `inventory` (parts) (`machinery-repair.ts:236-262`) [source-verified].
- **Exact source symbols** — `repairQuoteCents`, `repairDowntimeDays`, `repairPartsDelayDays`, `isPeakRepairSeason`, `readyTickAfterDays`, `repairMachine`, `dealerRepairQuoteCents`, `repairNetNavCents` (`machinery.ts:537-615,644-653,244-253`); `repairToolEntries` (`tools/registry/machinery-repair.ts:29-296`).
- **Evidence class** — [source-verified] code; [committed-artifact] intent; runtime **not re-probed**.

## Gates

| Gate | Status | Basis |
|---|---|---|
| Exposed | Pass | single `repair_machine` entry [source-verified] |
| Reachable | Pass | cash/parts/worker prerequisites expose specific codes |
| Executed | Pass | repair handler posts and grounds machine |
| Effective | Partially | condition restored; yard skill gate bypassable (BALER-008) |
| Observable + recoverable | Pass | `PARTS_UNAVAILABLE`, `INSUFFICIENT_SKILL`, `INSUFFICIENT_CASH`, `MACHINE_AT_FULL_CONDITION` specific [source-verified] |
| Settled + durable | Pass | one posting, downtime stamp persists [source-verified] |
| Repeatable + economical | Not verifiable | no fixed-seed run [source-verified] |

## Findings raised here

BALER-008 (High). See `findings-and-fixes.md`.

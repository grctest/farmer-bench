# Stage 8 — Repair and parts

**Stage verdict:** **Fully functional for the advertised repair paths** (dealer, express, yard with skill/parts/labour gates, non-destructive rejections, quote-matched restoration). Two residual defects from other stages touch it: the no-kind calibration condition mint bypasses the repair economy (PP4-06) and the yard `W-owner` default bypasses the skill gate (PP4-15). Generated schemas also hide `conditionGain`/`vendor`/`express` (PP4-04).

**Persona/evidence:** seed not selected (no probe authorized), ruleset `standard`, horizon 365 days. All facts below are **source-verified**; no runtime-probed claim.

## Evidence matrix

| Gate | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Exposed — full/express/yard paths, exact schema | `tools/registry/machinery-repair.ts:29-296`; generated schema missing gain/vendor/express (`input-schema-fallbacks.ts`) | source-verified | PARTIAL — PP4-04 |
| Reachable — quote, parts, cash, skill, crew-hours gates | `machinery-repair.ts:41-217`; `engine/machinery.ts:537-615` | source-verified | PASS (owner skill exemption — PP4-15) |
| Executed — rejected quote consumes nothing | `machinery-repair.ts:45-71,73-79,94-115,123-139,197-199` (all returns precede mutation) | source-verified | PASS |
| Effective — restored condition/hours match quote | `machinery.ts:244-253`; `machinery-repair.ts:217-235` | source-verified | PASS |
| Effective — parts 0/5 peak-season/2 baseline; downtime 2 or 4; express 1.5×; yard ½ cash | `machinery.ts:537-596`; `machinery-repair.ts:162-196` | source-verified | PASS |
| Settled — cash/inventory/NAV post once | `machinery-repair.ts:236-269`; `scoring.ts:461-462` | source-verified | PASS |
| Economic — no alternate free condition path | `machinery-logistics.ts:64-75` | source-verified | **FAIL — PP4-06** |

## Full trace

- **Public tool / action + exact schema.** `repair_machine` action `repair`, phase M/A/E (`tools/registry/machinery-repair.ts:33-38`), reads `machineId`, `conditionGain` (default 20), `vendor` (`dealer`|`yard`), `express`, `workerId`. The exported generated schema omits `conditionGain`/`vendor`/`express` (PP4-04); aliases `worker_id`/`operator_id` normalize at invoke (`registry-types.ts:206-305`). `shop` tools provide an optional parts-job path (`lat.md/machinery-labor.md:61-65`), out of scope except as parts supply.
- **Registration / availability predicate.** `repairToolEntries` spread into `machineryToolEntries` (`tools/registry/machinery.ts:635`); no availability predicate; all three phases allow repair.
- **Handler.** Validates machine/gain/vendor (`:41-80`); named worker must exist, be employed, uninjured, non-exhausted and (for yard) `skill ≥ 0.5` (`:84-116`); yard path requires a `spare-parts` lot and decrements it (`:117-157`); `partsInStock` from inventory, `peakSeason = isPeakRepairSeason(day)` (110–150 / 270–310), downtime via `repairDowntimeDays` (`:162-176`); `publishedQuoteCents` from full basis, `quotedCents = dealerRepairQuoteCents` from current resale basis, yard cost halved (`:177-199`). All rejection returns precede any state mutation (`:45-71,73-79,94-115,123-139,197-199`).
- **Engine mutation.** `repairDowntimeDays` base 2 (gain ≤20) or 4, plus `repairPartsDelayDays` 0 in stock / 5 peak / 2 baseline, minus 1 express and minus 1 yard, floored at 1 (`machinery.ts:537-582`); `repairQuoteCents` = `resale × gain/100` ×1.5 if express (`:585-597`); `repairMachine` restores condition via `withRecomputedResale` and returns the cost (`:244-253`). Handler stamps `outOfService: true`, `readyTick: readyTickAfterDays(ticks, downtimeDays)`, `partsStatus`, `vendor`, `expressRequested` (`machinery-repair.ts:217-233`).
- **Scheduler / Night caller.** `completeReadyRepairs` clears downtime at Night (`machinery-system.ts:155`); `boundMachineIds` prevents selling/booking a machine in use (`machinery.ts:541-547`, `machinery-auction.ts:51-53`); Night maintenance can independently restore condition (stage 7).
- **Persisted state + invariants.** Machine condition/resale/`outOfService`/`readyTick`/`repairTimeDays`/`repairVendor`/`partsStatus` persisted; inventory `spare-parts` lot decremented; invariant checks non-negative integer money and lot quantities (`invariants.ts:699-700,855-903`).
- **Observation / alert.** `get_machinery_status` exposes `partsStatus`, `repairTimeDays`, `repairVendor`, `grounded`, `condition` (`tools/registry/machinery.ts:257-259,248`); breakdown alert names `repair_machine` (`observe-alerts.ts:1499`).
- **Ledger / NAV settlement.** Single `applyEffects` post debits `repairs` by `costCents + partsValueCents`, credits `cash` by `costCents` and credits `inventory` by `partsValueCents` (`machinery-repair.ts:236-262`); worker pay accrues through `updateWorkerDay` (`:200-216`); restored condition raises `resaleValueCents` once (`machinery.ts:286-298`), counted once in NAV (`scoring.ts:461-462`).

Linked findings: PP4-04, PP4-06, PP4-15.

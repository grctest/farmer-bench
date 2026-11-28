# Stage 7: Repair and parts — Field cultivator (15 ft)

Verdict: **Partially functional** for this stage (overall entity verdict; no runtime probe). Evidence classes below are **source-verified** unless marked otherwise.

Entity facts: `field_cultivator_15ft`, tillage, tier T1, operation(s) `till`, 150 hp tractor, 4.6 m, width-derived (acres_per_hour null), 0 days (yard-immediate) lead, 1,200,000¢ new / 630,000¢ used / 27,000¢ lease.

## Complete trace

| Gate | Reality in current source | Exact source symbol | Evidence |
|---|---|---|---|
| Exposed | `repair_machine` exposes full/express/yard paths through `repairToolEntries` with an exact schema. | `src/farmbench/tools/registry/machinery-repair.ts#repairToolEntries` | source-verified |
| Reachable | Yard repair needs skill ≥ 0.5 and 4 crew-hours; a machine under repair is `outOfService` and cannot be bound. | `src/farmbench/engine/scheduler/machine-capability.ts:140-160` | source-verified |
| Executed | `repairQuoteCents` applies 1.5× express, `repairPartsDelayDays` = 0 in stock / 5 peak / 2 otherwise, `repairDowntimeDays` = 2 or 4 minus express/yard. | `src/farmbench/engine/machinery.ts#repairQuoteCents:855-867,#repairPartsDelayDays:810-816,#repairDowntimeDays:824-852` | source-verified |
| Effective | Repair restores condition through `repairMachine`→`withRecomputedResale`; `readyTickAfterDays` schedules return to service. | `src/farmbench/engine/machinery.ts#repairMachine:360-369,#readyTickAfterDays:923-931` | source-verified |
| Observable/recoverable | A rejected quote consumes no parts or days; `completeReadyRepairs` clears downtime and posts `REPAIR_COMPLETED`. | `src/farmbench/engine/machinery-system.ts#completeReadyRepairs:840-882` | source-verified |
| Settled/durable | Quote and condition change post once through `postLedgerEntry`; no second cash charge across a tick. | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified |

## Evidence matrix

| Claim | Class | Basis |
|---|---|---|
| Catalog literals, price/lead/hp/width/capacity | committed-artifact + source-verified | read from `src/farmbench/catalog/data/equipment.json` through `parseEquipmentCatalog` |
| Handler → engine → Night → observation → ledger → invariant chain | source-verified | direct reads of the files named in the trace |
| Dispatcher success for this stage | not re-probed | no fixed-seed public-dispatcher probe was authorised |
| Published reference economics | committed-artifact | dated artifact, not proof of today's behaviour |

## Findings in this stage

No open finding is attributed to this stage by the re-audit; shared cross-stage findings are listed in `findings-and-fixes.md`.

## Recently fixed items relevant to this stage

- None re-opened as fixed for this specific stage; see `findings-and-fixes.md` for the entity-wide resolved list.

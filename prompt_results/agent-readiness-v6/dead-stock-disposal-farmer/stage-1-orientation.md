# Stage 1 — Orientation (partially functional)

Death movements, disposal care-task records, waste status and predation status are reachable through public reads, but the deadline clock itself is not projected as an actionable countdown.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `get_waste_status` `src/farmbench/tools/registry/operations.ts:71`; `manage_predation` `src/farmbench/tools/registry/predation.ts:27`; `get_herd_status` `src/farmbench/tools/registry/foundation.ts:112`; `get_observation` `src/farmbench/tools/registry/observe.ts:301` |
| Reachable | Pass | source-verified | `manage_predation` is livestock-domain gated; `get_waste_status` is a read |
| Executed | Pass | source-verified | `disposalClock` `src/farmbench/engine/livestock-husbandry.ts:1334` derives from `herd.movements` kind `death` and `herd.care.recentTasks` task `dispose` |
| Effective | Partial | source-verified | `disposalClock` returns `code`, `fineCents`, `daysSinceDeath`; no deadline countdown in `buildObservation` was found |
| Observable | Partial | source-verified | notices exist (`NOTICE-DISPOSAL-<herd>-<year>-<day>` written in `advanceDisposalCompounding`) but no due-soon alert confirmed |
| Settled/durable | Pass | source-verified | death/dispose ordinals persisted on herd seams |
| Repeatable | Pass | source-verified | ordinal arithmetic over absolute year/day |

## Trace

Public reads: `get_herd_status`, `get_observation`, `get_waste_status`, `manage_predation action=status` (predation registry action table). Engine read: `disposalClock` pairs death ordinals with `dispose` care-task ordinals via `pairedDisposalClear`, returning `DISPOSAL_ROUTINE` (no deaths), `DISPOSAL_OK` (cleared or still inside window) or `DISPOSAL_LATE` (15,000-cent fine). `deadStockDeadlineHours(conditionSeverity)` interpolates 24–72 h (`waste-system.ts:239`).

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Deaths enter movement history | source-verified | `livestock-husbandry.ts:~1355` filters `movement.kind === 'death'`; `lat.md/livestock-systems.md#Predation and barn hygiene` |
| Disposal completion is a care-ledger task | source-verified | `animal-care.ts#husbandry_task` :584-605 |
| Deadline clock is engine-only | source-verified | `disposalClock` callers are the care handler and compounding; no observation projection found |

Finding: DS-02. No runtime probe.

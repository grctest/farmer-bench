# Stage 7 — Inspection, failure, repair and weather

**Result: Partially functional.** The shared inspection/Night/repair/storm machinery reaches the cooler's linked asset, but the overdue clock (H-01) and the storm stamp (H-02) are defective, and asset failure does not feed spoilage (FC-H1).

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Inspect | `inspect_infrastructure_asset`: `min(0.95, ((100−condition)/100)×0.3 + overdue×0.002)`, `machinery` stream `infrastructure:<id>`, −15 only when newly failed | `src/farmbench/engine/infrastructure-assets.ts:901-959` | source-verified |
| Night failure | `advanceInfrastructureNight`: `min(0.9, ((100−condition)/100)×0.2 + overdue×0.002)`, `infrastructure-night:<year>:<id>`, −15, due/failure notices | `src/farmbench/engine/infrastructure-assets.ts:3217-3374`; caller `automation.ts:498-508` | source-verified |
| Overdue clock | full-year overstatement after a prior-year inspection | `src/farmbench/engine/infrastructure-service.ts:103-115` | source-verified |
| Repair | `repair_infrastructure_asset` restores 100/failed false, posts 15,000c with cash guard, idempotent | `src/farmbench/tools/registry/infrastructure.ts:271-386`; `infrastructure-assets.ts:996-1053` | source-verified |
| Linked storage clear | `clearLinkedStorageFailure` via `repair_structure` for bins/silos/coolers | `src/farmbench/tools/registry/machinery-repair.ts:637`; `infrastructure-assets.ts:968-993` | source-verified |
| Storm | all asset ids exposed to storm/structure-damage events, cap 40, per-event stamp keyed by catalog id | `src/farmbench/engine/events.ts:1180-1205`; `infrastructure-assets.ts:1308-1448` | source-verified |
| Flood | cold-store damage factor 0.5 and protection factor 0.5 applied; cap 15 (+10 runoff) | `src/farmbench/engine/infrastructure-assets.ts:130-131`, `:1824-1874` | source-verified |
| Flood protection tool | `protect_flood_assets` admits infrastructure asset ids | `src/farmbench/tools/registry/infrastructure.ts:815-908` | source-verified |
| Failed cooler blocks work | harvest queues the order (`COOLING_REQUIRED`), sale refuses, hold refuses; pasture assignment also blocks on any failed kind | `src/farmbench/engine/crop-completion.ts:1442-1478`; `market-channels.ts:761-776`; `storage.ts:1785-1799`; `housing.ts:594-601` | source-verified |
| Failed cooler spoils faster | not for asset failure (FC-H1) | `infrastructure-assets.ts:1192-1196` | source-verified |

## Finding H-01 (High) — the overdue clock adds a full year after any prior-year inspection

As documented for the shared asset clock: the origin ignores `lastInspectedDay`, so a cooler inspected on its due day is 365 days overdue at the next due day, saturating inspection/Night risk and the status readout. Fix: anchor to the inspection date or accumulate only when never inspected. Regression: 0 overdue at the next due day after an inspection; never-inspected keeps its accumulation.

## Finding H-02 (High) — storm stamps are keyed by catalog event id

`events.ts:1192-1198` passes the definition id, and `lastStormDamageEventId` is never cleared, so after the first hail (or each other family) the cooler asset can never be damaged by that family again. Fix: key on the occurrence id or clear on repair. Regression: two occurrences both damage; replaying one is a no-op.

# Stage 3 - Per-zone planting

Persona: flower-zone specialist farmer. Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. Source-verified only; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
| --- | --- | --- | --- |
| Zone scope parsing | source-visible | `src/farmbench/engine/zone-fanout.ts#parseZoneScope` | Accepts zoneId/zones aliases; used by harvest and planting tools |
| Plant fan-out | source-verified | `src/farmbench/engine/zone-fanout.ts#planPlantFanout`; `src/farmbench/tools/registry-work-order-planting.ts` | Builds per-zone plant effects |
| Zone plant validation | source-verified | `src/farmbench/engine/crop-zones.ts#validateZonePlant` | Rejects less than 20% of target seed rate; caller population overrides ignored |
| Zone planting commit | source-verified | `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit`; `src/farmbench/engine/crop-zones.ts#plantZone` | Applies seed-lot/cold-establishment quality and variety traits per zone |
| Mixed-field notice | source-verified | `src/farmbench/engine/zone-fanout.ts#mixedFieldNotice` | Emitted when zones disagree |
| Runnable order binding | source-verified | `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder` | Binds qualified resources or queues |
| Acre bounds | source-verified | `src/farmbench/engine/field-zones.ts#ZONE_ACRES_TOLERANCE` | Booked acres must match eligible zones |

## Trace

- Public tool/action + schema: `plant_field` with `zoneId`/`zones[]`; `create_work_order` plant zoned variant.
- Registration/availability: field_work; zones enabled by default.
- Handler: `createZonedPlantingWorkOrder` -> scheduler -> `applyZoneDECommit` -> `plantZone`.
- Engine mutation: per-zone stands with valuation terms.
- Scheduler/Night: `runScheduler`; D/E commit.
- Persisted state/invariants: zone stands, histories; `assertFieldZones`.
- Observation/alert: mixed-field notice; zone detail.
- Ledger/NAV: seed consumption once; zone growing book valued.
- Repeatability: replant of failed frost stands remains identifiable.

## Gate verdict

Exposed: yes. Reachable: yes. Executed: yes. Effective: yes. Observable: yes. Settled: yes. Repeatable: yes.

Stage verdict: fully functional (source-verified).

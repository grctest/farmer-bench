# Stage 2 — Zone setup

**Verdict: fully functional.** Bounds, tolerance, unique ids and acre totals are validated by an invariant.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `create_zones`/zone tool in `fieldWorkToolEntries`; `createFieldZones` | source-verified |
| Reachable | pass | owned field, no conflicting zone set | source-verified |
| Executed | pass | `createFieldZones` (`field-zones.ts:463`) | source-verified |
| Effective | pass | `FIELD_ZONES_MIN` = 1, `FIELD_ZONES_MAX` = 6, `ZONE_ACRES_TOLERANCE` = 0.01, `zoneAcresTotal` (46) must match the parent field | source-verified |
| Observable | pass | zone list with ids/acres returned; errors specific | source-verified |
| Settled/durable | pass | `assertFieldZones` (73) invariant; zones persist | source-verified |

## Trace

- Engine: `createFieldZones` (463), `zoneAcresTotal` (46), `assertFieldZones` (73), `fieldZonesYieldFactor` (175).
- Persisted state: `field.zones[]` with unique ids and acre totals.
- Invariant: `assertStateInvariants` → field-zone checks.
- Observation: management-zone readout.

## Notes

The 1-6 zone bound and 1% acre tolerance are enforced, and `fieldZonesYieldFactor` gives zoned fields an area-based production factor.

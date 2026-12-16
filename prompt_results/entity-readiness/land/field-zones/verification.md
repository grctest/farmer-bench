# Verification and limits — field zones

## Checked

- `src/farmbench/engine/field-zones.ts`; `field-history.ts` (zoned merge, penalty); `crop-zones.ts` (`zoneStandPlanterParity` and its callers); `zone-fanout.ts`; `crop-zone-commit.ts`; `scheduler/work-orders.ts`; `realism/zone-nav.ts`; `realism/zone-observation.ts`; `state/invariants-extra.ts:2169`; `scoring.ts#computeNav`; shared `lat.md/` documents.
- Greps: `zoneStandPlanterParity`, `withFieldAndZoneHistory`, `mergeFieldZoneHistoriesToField`, zone-history invariants.
- No repository file outside this output folder was written.

## Not run

- No `bun test`, check chain, model provider or dispatcher probe (no operator authorization). Runtime **not re-probed**. Persona record: seed `1`, `realism_v1`, `--cellM 10`, `standard` opening scenario, 365-day horizon.

## Evidence classes

| Class | Used |
|---|---|
| source-verified | All stage claims and findings |
| committed-artifact | none |
| runtime-probed | none |
| historical | Prompt caveats L-01..L-06 (cross-checked) |

## Confidence

High on ZONE-A (grep) and ZONE-C (invariant file); medium on ZONE-B; low on economics.

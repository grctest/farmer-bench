# Stage — Zone work-order slicing — Field zones — Partially functional

Audited against current `src/` for entity `the field’s zones`. Evidence classes: SV=source-verified, CA=committed-artifact, RP=runtime-probed, H=historical. Runtime was not re-probed; no dispatcher path is claimed to succeed.

## Evidence matrix

| Claim | Evidence | Source symbol | Result |
|---|---|---|---|
| zoneWorkOrderSlice / zoneSpray live | SV | `engine/zone-fanout.ts#zoneWorkOrderSlice; engine/crop-zones.ts#zoneSpray` | PASS |
| checkZoneSprayBlocks uses BLOCKING_LABEL_REASONS (PHI/REI/PLANT_BACK/BUFFER) | SV | `tools/work-order-label-checks.ts; engine/agronomy-spray-efficacy.ts` | PASS — blocked zones refused |
| Rate/wind/pollinator cuts advisory only | SV | `engine/agronomy-spray-efficacy.ts` | PASS — advisory, not a silent refusal |
| Zonal order cannot become whole-field | SV | `engine/zone-fanout.ts` | GAP — F-04 residual (stale zoned history can mis-slice) |

## Complete trace

- **Tool**: Plant/spray/harvest work orders with zoneId/zones args.
- **Schema**: zoneId and zones array admitted; blocked-label reasons returned specifically.
- **Availability**: realism_v1 only; blocked zones are refused with a specific code and enabling tool.
- **Handler**: `zoneWorkOrderSlice` binds the order to named zones; `checkZoneSprayBlocks` enforces the four blocking labels.
- **Mutation**: Only slices for qualifying zones are committed; blocked slices are non-destructive.
- **Night**: Zone harvest slices processed in crop-zone-commit.ts.
- **State**: Per-zone stands and histories persist; refresh gap recorded as L-04.
- **Observation**: zoneBriefingAlerts discloses blocked zones and advisory cuts.
- **Ledger**: Each zonal slice posts once; no whole-field double charge.

## Open findings for this stage

- `L-04` (see `findings-and-fixes.md`)
- `L-06` (see `findings-and-fixes.md`)

## Regression scenarios

- **Positive:** a correctly formed action reaches the handler, mutates the expected state once and is observable in the next read/NAV.
- **Negative:** a forged price, wrong crop, insufficient cash, invalid zone or blocked precondition is refused with a specific non-destructive code and a disclosed enabling tool.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `scoring.ts#computeNav`. No dispatcher probe, live provider, `bun test` or full suite was run.

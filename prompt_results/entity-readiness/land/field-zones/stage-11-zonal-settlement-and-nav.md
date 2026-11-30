# Stage — Zonal settlement and NAV — Field zones — Fully functional

Audited against current `src/` for entity `the field’s zones`. Evidence classes: SV=source-verified, CA=committed-artifact, RP=runtime-probed, H=historical. Runtime was not re-probed; no dispatcher path is claimed to succeed.

## Evidence matrix

| Claim | Evidence | Source symbol | Result |
|---|---|---|---|
| zoneCropValues / rollupZoneScalars roll into lot and sale | SV | `realism/zone-nav.ts#zoneCropValues; field-zones.ts#rollupZoneScalars` | PASS |
| fieldZonesYieldFactor consumed in zonal NAV | SV | `realism/zone-nav.ts:70` | PASS (FIXED) |
| No double-count of whole-field value | SV | `scoring.ts#cropAssetValues:1103` | PASS — zoned branch returns null on standard fields |
| Standard absent-zone keys bit-identical | SV | `realism/zone-nav.ts null-on-zone-less` | PASS |

## Complete trace

- **Tool**: No direct tool; NAV read after zone harvest/settlement.
- **Schema**: Zone keys come from persisted state, not caller labels.
- **Availability**: realism_v1 only.
- **Handler**: cropAssetValues delegates to zoneCropValues for zoned fields.
- **Mutation**: Per-zone stands feed the crop asset bucket once.
- **Night**: Night scoring recomputes NAV after settlement.
- **State**: Zone stands, zoneSoils and zoneHistories persist.
- **Observation**: NAV and zone briefing disclose zonal contribution.
- **Ledger**: Lot settlement posts once per zonal harvest slice.

## Open findings for this stage

- `L-04` (see `findings-and-fixes.md`)

## Regression scenarios

- **Positive:** a correctly formed action reaches the handler, mutates the expected state once and is observable in the next read/NAV.
- **Negative:** a forged price, wrong crop, insufficient cash, invalid zone or blocked precondition is refused with a specific non-destructive code and a disclosed enabling tool.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `scoring.ts#computeNav`. No dispatcher probe, live provider, `bun test` or full suite was run.

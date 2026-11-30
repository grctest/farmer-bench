# Stage — Identity, catalog and zone creation — Field zones — Fully functional

Audited against current `src/` for entity `the field’s zones`. Evidence classes: SV=source-verified, CA=committed-artifact, RP=runtime-probed, H=historical. Runtime was not re-probed; no dispatcher path is claimed to succeed.

## Evidence matrix

| Claim | Evidence | Source symbol | Result |
|---|---|---|---|
| createFieldZones/assertFieldZones bounds 1–6, 0–200, 0.01 | SV | `field-zones.ts#assertFieldZones` | PASS |
| Zones built from samples or a plan on FieldState | SV | `field-zones.ts:314,381,484-490` | PASS |
| get_field_status + realism_v1 zone readers expose zones | SV | `observability.ts:441; describeFieldZones:532` | PASS |
| Standard absent-zone keys bit-identical | SV | `realism/contracts.md; zone-nav.ts null on zone-less` | PASS |

## Complete trace

- **Tool**: `get_zones` read via describeFieldZones; zone commit action in registry-work-order-zones.ts.
- **Schema**: Exactly one of samples/plan, maxZones, zone acres/yieldPotentialPct admitted.
- **Availability**: realism_v1 only; standard fields have no zone keys and are byte-identical.
- **Handler**: Zone commit builds, asserts and cross-checks with the reader before mutating.
- **Mutation**: Invalid input throws before state change — non-destructive.
- **Night**: Zone stands processed in crop-zone-commit.ts.
- **State**: zones/zoneSoils/zoneHistories persist on FieldState.
- **Observation**: describeFieldZones returns zoneCount, yieldFactor, scalars, sharePct.
- **Ledger**: None at creation; zone value enters NAV at settlement.

## Open findings for this stage

- `L-01` (see `findings-and-fixes.md`)

## Regression scenarios

- **Positive:** a correctly formed action reaches the handler, mutates the expected state once and is observable in the next read/NAV.
- **Negative:** a forged price, wrong crop, insufficient cash, invalid zone or blocked precondition is refused with a specific non-destructive code and a disclosed enabling tool.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `catalog/data/parcels.json`, `tools/registry/land-auctions.ts#get_land_auctions`. No dispatcher probe, live provider, `bun test` or full suite was run.

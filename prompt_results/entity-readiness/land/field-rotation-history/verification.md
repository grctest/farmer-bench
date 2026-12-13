# field_rotation_history verification

## Method

Source-first audit of the current `src/farmbench` tree; `lat.md/*.md` read as intent only. No `bun test`, no full check chain, no live provider, no dispatcher probe, no app run.

## Persona record

- **Seed / ruleset / scenario / horizon:** none executed. Intended: seed 1, `realism_v1`, opening scenario (two-strip zones), one field with recorded past crops, 365-day horizon, second season for persistence. Plan only.
- **Runtime:** `not re-probed` everywhere.

## Sources read

- `src/farmbench/engine/field-history.ts`, `field-zones.ts`, `crop-zones.ts`, `crop-zone-commit.ts`, `crop-quality.ts`, `crop-completion.ts`, `crop-completion-harvest.ts`, `crop-operations.ts`, `agronomy.ts`, `soil.ts`, `scoring.ts`, `tile-drainage.ts`, `lease-engine.ts`, `lease-shared.ts`, `leases.ts`, `parcel-transfers.ts`, `realism/zone-nav.ts`, `realism/zone-observation.ts`, `zone-observability.ts`, `observe.ts`, `observe-views.ts`, `observe-alerts.ts`, `state/field-state.ts`, `state/invariants-extra.ts`, `state/invariants-advanced-systems.ts`, `state/advanced-systems-state.ts`, `scenario.ts`.
- Tools: `registry-work-order-planting.ts`, `registry-work-orders.ts`, `registry-work-order-zones.ts`, `registry/observability.ts`, `registry/advanced-systems.ts`, `registry/land-auctions.ts`, `registry/leases.ts`, `registry.ts`.
- Tests read as committed evidence (not run): `tests/field-history.test.ts`, `tests/helper-wiring.test.ts`, `tests/unit/engine/zone-persistence.test.ts`, `tests/unit/engine/enh-slice-28.test.ts`, `tests/unit/engine/enh-slice-28b.test.ts`, `tests/unit/runner/zone-tools.test.ts`.

## Evidence classes

- **source-verified** for every stage claim.
- **runtime-probed:** none.
- **historical:** the `standard`-ruleset bit-identity requirement (single `realism_v1` ruleset now); prior IDs F-04/F-06.

## Prior items checked against current source

- F-04 "harvest never refreshes `field.zoneHistories`": **resolved** - `src/farmbench/engine/crop-zone-commit.ts` (1104) calls `mirrorHarvestZoneHistories` → `withFieldZoneHistories`.
- F-06 "per-zone series lack invariant/dedup coverage": **resolved** - `invariants-extra.ts` (2150-2200) caps at four and rejects duplicates/out-of-order entries; `withFieldZoneHistories` dedupes on write.
- L-05 unwired history helpers: partially stands (FH-02, FH-03).

## Unverified claims / uncertainty

- Runtime behaviour of a multi-season rotation, harvest history writes and the realized penalty product.
- Whether the duplicated consecutive penalty is intentional layering; no source comment says so.

## Probes not performed

- No fixed-seed run, no `invokeTool` probe, no `bun test`, no full check chain.

# flower_field_zones verification

## Method

Source-first audit of the current `src/farmbench` tree; `lat.md/*.md` read as intent only. No `bun test`, no full check chain, no live provider, no dispatcher probe, no app run.

## Persona record

- **Seed / ruleset / scenario / horizon:** none executed. Intended: seed 1, `realism_v1`, opening scenario, one flower field with 2-6 zones, 365-day horizon, four cuts per zone, second season for persistence. Plan only.
- **Runtime:** `not re-probed` everywhere.

## Sources read

- `src/farmbench/engine/crop-zones.ts`, `crop-zone-commit.ts`, `field-zones.ts`, `field-history.ts`, `flower-contract.ts`, `flower-quality.ts`, `flower-enterprise.ts`, `phenology.ts`, `agronomy.ts`, `timing-curves.ts`, `grade-discounts.ts`, `infrastructure-assets.ts`, `crop-completion.ts`, `crop-completion-harvest.ts`, `zone-fanout.ts`, `zone-observability.ts`, `realism/zone-nav.ts`, `realism/zone-observation.ts`, `scheduler/work-orders.ts`, `scheduler/index.ts`, `scheduler/capacity.ts`, `scheduler/carry-over.ts`, `state/invariants.ts`, `state/invariants-advanced-systems.ts`, `state/invariants-extra.ts`, `state/field-state.ts`, `state/realism-contracts.ts`, `labor.ts`, `observe.ts`, `observe-views.ts`.
- Tools: `registry-work-order-harvest.ts`, `registry-work-order-planting.ts`, `registry-work-orders.ts`, `registry-work-order-zones.ts`, `registry/advanced-systems.ts`, `registry/observability.ts`, `registry/harvest-logistics.ts`.
- Catalog: `src/farmbench/catalog/schemas.ts`, `catalog/data/crops/`.
- Tests read as committed evidence (not run): `tests/unit/flowers.test.ts`, `tests/unit/runner/zone-tools.test.ts`, `tests/unit/engine/field-zones.test.ts`, `zone-persistence.test.ts`.

## Evidence classes

- **source-verified** for every stage claim; catalog facts are **committed-artifact**.
- **runtime-probed:** none.
- **historical:** prior IDs F-07/F-08/F-11 and the prompt's "CROP_IDS lacks flowers" claim.

## Prior items checked against current source

- F-07 "cut lot ids omit the cut ordinal": **resolved** - `harvestZone` mints `...-Y<year>-cut<cutNumber>` (1395-1396) and stamps `cutNumber` on the lot (1430).
- F-08 "no flower-cut work order/crew binding": **resolved** - `cut_flowers` is a work-order operation (`work-orders.ts:93`), maps to `flower_cutter` (`scheduler/index.ts:267`), and hand-cut labour is published and posted per zone.
- F-11 "flower zones fall back to generic GDD/temperature": **partially stands** - the zone GDD tables lack flower entries (FFZ-04) though the commit path passes catalog values.
- The prompt's claim that `CROP_IDS` lacks the flower ids is **stale**: both are present (`catalog/schemas.ts:59-60`).

## Unverified claims / uncertainty

- Runtime behaviour of zone flower cuts, cooler gating, grade derivation and NAV.
- Whether shared field weather for zones and the missing quality bundle are intentional simplifications; no source comment says so.

## Probes not performed

- No fixed-seed run, no `invokeTool` probe, no `bun test`, no full check chain.

# Verification and limits — `home_place_40`

## Checked

- `src/farmbench/catalog/data/parcels.json`; `src/farmbench/engine/state/land-state.ts`; `src/farmbench/engine/parcel-transfers.ts`; `src/farmbench/engine/lease-engine.ts`; `src/farmbench/engine/soil.ts`; `src/farmbench/engine/field-history.ts`; `src/farmbench/engine/field-zones.ts`; `src/farmbench/engine/tile-drainage.ts`; `src/farmbench/tools/registry/leases.ts` (`buy_land`, `sell_land`, buyout pricing); `src/farmbench/tools/registry/land-auctions.ts` (`fieldForParcel`, auctions); `src/farmbench/engine/state/invariants.ts#assertLand`.
- Shared `lat.md/` land/water/finance documents.
- No repository file outside this output folder was written.

## Not run

- No `bun test`, check chain, model provider or dispatcher probe (no operator authorization). Runtime **not re-probed**. Persona record: seed `1`, default ruleset, `standard` opening scenario, 365-day horizon.

## Evidence classes

| Class | Used |
|---|---|
| source-verified | All stage claims and findings |
| committed-artifact | none |
| runtime-probed | none |
| historical | Prompt caveats HP-01..HP-05 / L-01..L-07 (cross-checked) |

## Confidence

High on LAND-A (direct code read) and LAND-B (pricing helper); medium on LAND-C (depends on lot kind); high on LAND-D (invariant function is small); low on economics.

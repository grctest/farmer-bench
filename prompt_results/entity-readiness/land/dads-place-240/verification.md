# dads_place_240 verification

## Method

Source-first audit of the current `src/farmbench` tree; `lat.md/*.md` read as intent only. No `bun test`, no full check chain, no live provider, no dispatcher probe, no app run.

## Persona record

- **Seed / ruleset / scenario / horizon:** none executed. Intended record: seed 1, single `realism_v1` ruleset, `standard` opening scenario (40-acre home lease, 10,000,000¢ cash, 5,000,000¢ operating line), 365-day horizon, deciding whether to lease (6,126,960¢/yr), buy (193,392,000¢ total, 38,678,400¢ down), improve (tile 22,800,000¢) or pass on `dads_place_240`.
- **Runtime:** `not re-probed` everywhere.

## Sources read

- Catalog: `src/farmbench/catalog/data/parcels.json`, `land-auctions/auctions.json`, `realism/grading.json`; `src/farmbench/catalog/parcels.ts`.
- Engine: `state/land-state.ts`, `state/field-state.ts`, `state/invariants.ts`, `scenario.ts`, `scoring.ts`, `soil.ts`, `soil-grading.ts`, `field-history.ts`, `field-zones.ts`, `tile-drainage.ts`, `lease-engine.ts`, `lease-shared.ts`, `leases.ts`, `parcel-transfers.ts`, `finance.ts`, `finance/obligations-night.ts`, `finance/lending-night.ts`, `lender.ts`, `credit.ts`, `calibrated-finance.ts`, `water-rights.ts`, `agronomy.ts`, `agronomy-field-weather.ts`, `automation.ts`, `crop-quality.ts`, `crop-completion-harvest.ts`, `zone-observability.ts`, `realism/zone-nav.ts`, `realism/zone-observation.ts`, `observe.ts`, `observe-alerts.ts`, `observe-views.ts`.
- Tools: `tools/registry/leases.ts`, `land-auctions.ts`, `observability.ts`, `field-work.ts`, `infrastructure.ts`, `water-operations.ts`, `finance.ts`, `finance-credit.ts`, `finance-tax.ts`, `advanced-systems.ts`, `registry.ts`.
- Tests read as committed evidence (not run): `tests/unit/engine/enh-auction-nav.test.ts`, `enh-land-finance.test.ts`, `enh-slice-16.test.ts`, `enh-slice-16b.test.ts`, `land-fixes-auctions-observation.test.ts`, `final-assets-land.test.ts`, `parcel-transfers.test.ts`.

## Evidence classes

- **source-verified** for every stage claim except the catalog rows (**committed-artifact**).
- **runtime-probed:** none.
- **historical:** the prompt's "standard ruleset bit-identity" and the prior audit IDs L-01/L-02/L-03/L-05/L-07.

## Prior items checked against current source

- L-01 private constants: re-confirmed (`LEASE_AUCTION_PRICING` is public, the aliases at 745-749 are private) → DP-05 context.
- L-02 advisory quotes: advisory callers confirmed in stage 4/8 (land-rights quotes in `get_field_status` 618-635).
- L-03 parcel profit: no fixed-seed evidence; economic result stays unestablished (stage 12).
- L-05 unwired helpers: `plantingRotationQuality` remains test-only → DP-07.
- L-07 narrow catalog basis: re-confirmed → DP-06.

## Unverified claims / uncertainty

- Runtime behaviour of the dads auction win, mortgage amortisation, rent settlement, tile blowout and revaluation at sale.
- Whether the missing B+ soil distinction and the stale mortgage balance are intentional provisional simplifications; source comments do not say so.

## Probes not performed

- No fixed-seed run, no `invokeTool` probe, no `bun test`, no full check chain.

# Barley (`barley`) — verification

## Method

Source-first read of the current tree. I read the barley catalog JSON, the shared crop engine modules, the malting/protein/settlement chain and the registry handlers, then followed each named helper to its production caller by grep. `lat.md` was read as design intent only; source was treated as truth. No prior audit established status.

## Fixed frame

- Seed: `farmbench` (engine default), default ruleset/catalog, default opening scenario, 365-day four-phase horizon.
- No runtime was executed.

## Evidence classes used

- **source-verified** — read directly from current TypeScript/JSON.
- **committed-artifact** — catalog data committed in the repo.
- **historical** — prior notes/plans referenced but not used for status.
- **runtime-probed** — none.

## Sources read

- `src/farmbench/catalog/data/crops/barley.json`, `grain-handling.json`, `products/seed.json`
- `src/farmbench/catalog/schemas.ts`, `seed-populations.ts`, `core/units.ts`
- `src/farmbench/engine/timing-curves.ts`, `yield.ts`, `phenology.ts`, `crop-quality.ts`, `crop-nutrients.ts`, `nutrient-demand.ts`
- `src/farmbench/engine/harvest.ts`, `harvest-moisture.ts`, `drying.ts`, `storage-logistics.ts`
- `src/farmbench/engine/market-sale-paths.ts`, `elevator.ts`, `grade-discounts.ts`, `specialty-contracts.ts`
- `src/farmbench/engine/crop-completion.ts`, `crop-completion-harvest.ts`, `crop-operations.ts`
- `src/farmbench/tools/registry/observability.ts`, `markets-specialty.ts`, `logistics.ts`, `quotes.ts`
- `lat.md/crops.md`, `crop-operations.md`, `weather.md`, `nutrient-herd-detail.md`, `marketing-channels.md`, `events-markets.md`, `finance.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `invariants.md`, `state-model.md` (intent only).

## Unverified claims / uncertainty

- Exact line numbers are cited only where directly observed; otherwise the symbol is named.
- Whether humidity/leaf-wetness hours drive a Fusarium spray gate (rather than only a harvest DON stamp) was not confirmed.
- Whether `get_field_status` publishes a projected heading date for barley was not confirmed.
- Whether every outlet applies identical freight/shrink was inferred from the shared settlement authority, not exhaustively enumerated.
- Economic viability is not established.

## Probes not performed

- `bun test` / full check chain: not run (explicitly excluded).
- Live model provider: not run.
- Fixed-seed 365-day dispatcher probe: not authorised, so not run.
- Second-season repeat: not run.

## Prior items checked

- The prompt's "resolved, do not re-report" items were treated as closed unless current source shows a regression: `waterStressKyDiagnostics` exported and consumed; `settledLotPriceCents` is the sale authority; `MULCH_BONUS_CROPS` includes barley; nitrogen-driven protein is wired from `barleyProteinPctFromNitrogen` into `maltingBarleyQuality`. No regression was found for those specific claims. B-01/B-02/B-03 are about *when and from what* the malting inputs are taken, not about the wiring being absent.

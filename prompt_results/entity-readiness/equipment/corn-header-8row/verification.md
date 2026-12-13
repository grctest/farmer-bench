# Verification - Corn header (8-row)

## Method

- Source-only audit: no app run, no dispatcher probe, no live model provider, no full test suite, no full check chain (batch re-run rules).
- Design docs read: all non-test Markdown directly under `lat.md/`, focused on `machinery-labor`, `catalog`, `catalog-loaders`, `catalog-domains`, `crop-operations`, `scheduler`, `weather`, `marketing-channels`, `tool-catalog`, `tool-domains`, `tool-plumbing`, `events-markets`; plus `AGENTS.md`.
- Recorded context: seed `ch8-audit-2026`, ruleset `standard`, standard opening scenario, 365-day horizon. **No run executed.**

## Evidence classes

| Class | Meaning |
|---|---|
| source-verified | Read from current `src/` with file:line. |
| source-derived arithmetic | Computed from current constants/formulas. |
| committed-artifact | Not used. |
| runtime-probed | Not used. |
| historical | Prior reports only; never used for current status. |

## Where verified

- Catalog/opening fleet: `src/farmbench/catalog/data/equipment.json` 810-835, 1033-1037; `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` 191; `src/farmbench/engine/scenario.ts` 590-628.
- Machinery: `src/farmbench/engine/machinery.ts` - wear 301, hazard 342/399, resale 541/598, grounding 758, switch 816/995, configure 885-1015, scope 1020, repair 1047, fuel 1621, cold 1688, windows 1778, auction 2032.
- Night: `src/farmbench/engine/machinery-system.ts` - header id 240, hazard 437, fuel 400-420/775, loss 1521, cold 2601.
- Harvest/storage: `src/farmbench/engine/harvest.ts` 355/437/454/517/806; `src/farmbench/engine/crop-completion-harvest.ts` 800-870; `src/farmbench/engine/crop-quality.ts#grainTestWeightBand` 2702; `src/farmbench/engine/storage-logistics.ts` 775/809; `src/farmbench/engine/drying.ts` 1865.
- Tools: `src/farmbench/tools/registry/machinery.ts`, `machinery-configure.ts`, `machinery-repair.ts`, `machinery-auction.ts`, `machinery-logistics.ts`, `registry-work-order-harvest.ts`, `registry-work-order-activation.ts`, `registry/infrastructure.ts`.
- Weather/infrastructure: `src/farmbench/engine/infrastructure-assets.ts` 1458-1745; `src/farmbench/engine/events.ts` 1190-1204.
- Observation/scoring/invariants: `observe.ts#buildObservation` 3336; `observe-alerts.ts` 1515-1600; `scoring.ts` 814, 1320; `state/invariants.ts` 121; `tick.ts` 87; `ledger.ts` 147.

## Environment limitations

None observed (no EIO on any path read).

## What could not be verified

- Runtime success of any tool path (not probed).
- Profitability or repeatability of a played 365-day season (no run).
- Actual dispatcher normalization at the provider boundary (schema read only).

## Reproducing the arithmetic

- Opening full-condition basis: `700000 * 100 / 60 = 1,166,667`.
- Opening sale quote: `700000 * (1 - 0 - 0) * 0.75 = 525,000`.
- Header field rate: `6.1 m * 8 km/h = 12.06 ac/h`; at 0.8 efficiency about `9.65 ac/h`.

# Verification - Grain header (20 ft)

## Method

- Source-only audit: no app run, no dispatcher probe, no live model provider, no full test suite, no full check chain (batch re-run rules).
- Design docs read: all non-test Markdown directly under `lat.md/`, focused on `machinery-labor`, `catalog`, `catalog-loaders`, `catalog-domains`, `crop-operations`, `scheduler`, `weather`, `marketing-channels`, `tool-catalog`, `tool-domains`, `tool-plumbing`, `events-markets`; plus `AGENTS.md`. Root `README.md`/`CHANGELOG.md` were not needed to establish current machinery status and are not cited.
- Recorded context: seed `gh20-audit-2026`, ruleset `standard`, standard opening scenario, 365-day horizon. **No run was executed.**

## Evidence classes

| Class | Meaning |
|---|---|
| source-verified | Read from current `src/` with file:line. |
| source-derived arithmetic | Computed from current constants/formulas. |
| committed-artifact | Not used. |
| runtime-probed | Not used. |
| historical | Prior reports only, never used for current status. |

## Where verified

- Catalog and opening fleet: `src/farmbench/catalog/data/equipment.json` 776-810, 1027-1032; `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` 191; `src/farmbench/engine/scenario.ts` 590-628.
- Machinery mechanics: `src/farmbench/engine/machinery.ts` - wear 301, hazard 342/399, resale 541/598, grounding 758, switch 816/995, configure 885-1015, crop scope 1020, repair time 1047, fuel 1621, cold exposure 1688, windows 1778, auction 2032.
- Night passes: `src/farmbench/engine/machinery-system.ts` - header id 240, work/hazard 360-530, fuel 400-420/775, loss 674/1521, cold 2601, odometer/delivery.
- Harvest and storage: `src/farmbench/engine/harvest.ts` 355/437/454/517/806; `src/farmbench/engine/crop-completion-harvest.ts` 800-870; `src/farmbench/engine/storage-logistics.ts` 775/809; `src/farmbench/engine/drying.ts` 1865.
- Tools: `src/farmbench/tools/registry/machinery.ts`, `machinery-configure.ts`, `machinery-repair.ts`, `machinery-auction.ts`, `machinery-logistics.ts`, `registry-work-order-harvest.ts`, `registry-work-order-activation.ts`, `registry/infrastructure.ts`.
- Weather/infrastructure: `src/farmbench/engine/infrastructure-assets.ts` 1458-1745; `src/farmbench/engine/events.ts` 1190-1204.
- Observation/scoring/invariants: `src/farmbench/engine/observe.ts#buildObservation` 3336; `observe-alerts.ts` 1515-1600; `src/farmbench/engine/scoring.ts` 814, 1320; `src/farmbench/engine/state/invariants.ts` 121; `src/farmbench/engine/tick.ts` 87; `src/farmbench/engine/ledger.ts` 147.

## Environment limitations

None observed (no EIO on any path read).

## What could not be verified

- Runtime success of any tool path (not probed).
- Profitability or repeatability of a played 365-day season (no run).
- Actual dispatcher normalization of header ids at the provider boundary (schema read only).

## Reproducing the arithmetic

- Opening full-condition basis: `800000 * 100 / 60 = 1,333,333`.
- Opening sale quote: `800000 * (1 - 0/5000 - 0) * (1 - 0.25) = 600,000`.
- Header field rate: `6.1 m * 8 km/h = 48,800 m2/h = 4.88 ha/h = 12.06 ac/h`; at `baseEfficiency 0.8` about `9.65 ac/h` before field-shape losses.

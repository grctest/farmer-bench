# Verification

## Method

- Static source review of `src/farmbench/` and the named `lat.md/` design docs.
- No shell execution and no live model provider were used (per operator
  constraint). The fixed-seed 365-day persona was reasoned about from the code
  paths rather than replayed.

## Sources checked

- Docs: `land-water.md` (Water operations), `nutrient-herd-detail.md` (Reserves and mortality), `weather.md`, `tool-domains.md`, `tool-catalog.md`.
- Code: `water-operations.ts`, `livestock-reserves.ts`, `grazing.ts`, `livestock-tick.ts`, `livestock-tick-helpers.ts`, `livestock-husbandry.ts`, `tools/registry/water-operations.ts`, `tools/registry/housing.ts`, `tools/registry/foundation.ts`, `tools/livestock/registry-livestock.ts`, `observe-views.ts`, `observe-alerts.ts`.

## Reified checks behind the headline findings

- F-H1: `checkStockWater` returns `data.frozenFraction` unchanged and only sets `stockWaterClearDay` when `clear`; the paid branch does not touch `livestock`.
- F-H2: `observe-alerts.ts` `RESERVE_REPORT_INPUT` uses `DEFAULT_ALERT_T_MIN_C`; `waterOpsAlerts` iterates only `troughChecks` and due frost arms.
- F-H3: `stockWaterOutage` reads `troughChecks` + `stockWaterClearDay`, not `waterQuality.heated`.
- F-H4: `paddockTMinC` returns `...?.tMinC ?? 10` and pushes caller `tMinC` into `ignoredArgs`.
- F-M4: `waterSystemStatus` sets `supplyL = reserve` in the no-structure branch.

## Not verified

- Realized profit divergence between a heated/reserve-planned herd and a frozen
  one over a fixed seed. This needs a run (`bun run reference:year` / a scripted
  season) which was out of scope here; recommended as follow-up after the fixes.

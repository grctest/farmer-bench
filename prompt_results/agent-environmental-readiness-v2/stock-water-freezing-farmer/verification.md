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

## Enhancement pass

Every material claim was re-derived from current source. No runtime probe was
authorized; the fixed setup (seed 42, current ruleset, opening scenario
"standard diversified farm", horizon 365 days) is recorded as runtime not
re-probed.

- Re-verified: F-H1 (`water-operations.ts:528-597`), F-H2 (`water-operations.ts:1005-1041`;
  `livestock-reserves.ts:722-773`; `observe-alerts.ts:2485-2489,2637,3079-3086`),
  F-H3 (`livestock-husbandry.ts:1893-1913`; `registry-livestock.ts:2247-2309`),
  F-M1 (`water-operations.ts:264-267,537` vs `livestock.ts:400-405`),
  F-M2 (`livestock-reserves.ts:325`; `grazing.ts:496`; `livestock-tick-helpers.ts:208-216`),
  F-M3 (`water-operations.ts:260-263,538`), F-M4 (`water-operations.ts:277-284`),
  F-L1 (`grazing.ts:470-477,489-497`), F-L2 (`grazing.ts:261-273,292-307`),
  F-L3 (`water-operations.ts:573`; `livestock-tick.ts:439`),
  F-L4 (`water-operations.ts:677-700`; registry `water-operations.ts:271-308`).
- Precision note: F-H4 - `paddockTMinC` (`housing.ts:68-82`) now resolves the current day
  through `weatherForStateRead`; the caller `tMinC` is still ignored (`housing.ts:611-614`)
  and `?? 10` still masks a failed read, with no forecast-day override.
- New: NEW-01 - the registry `trough` action (`tools/registry/water-operations.ts:165-179`)
  returns only `{ id }`, and `checkStockWater` posts the frozen notice only when it charged
  ice-breaking (`water-operations.ts:549-575`), so a frozen trough with insufficient cash
  is silent.
- Improved fix: F-M3 should call the existing `effectiveWaterHeated`
  (`livestock-husbandry.ts:728-738`).
- Stage correction: `02-freeze-fraction.md` said the 0..-5 C ramp goes 0.25 -> 0.5; the
  source (`livestock-reserves.ts:107-111`) ramps 0.25 -> 0.75 (at -5 C the function
  returns 0.75). `03-water-quality-and-reserves.md` and `04-heated-troughs.md` were
  corrected for the 0.9 discount and the heated-trough consumer symbol.
- Queries used: read `water-operations.ts` (full), `livestock-reserves.ts` (full),
  `grazing.ts:240-320,440-600`, `livestock-tick-helpers.ts:150-250`,
  `livestock-tick.ts:1400-1509`, `livestock.ts:385-430`, `livestock-husbandry.ts:480-540,700-770,1880-1940`,
  `tools/registry/water-operations.ts` (full), `tools/registry/housing.ts:55-99,590-649`,
  `observe-alerts.ts:2470-2519,3060-3149`; grep `standardCellWeatherFor`, `cellWeatherInputs`,
  `effectiveWaterHeated`, `stockWaterOutage`, `heat_trough`, `manage_water`, `weatherForStateRead`,
  `paddockTMinC`, `reserveAlerts`, `RESERVE_REPORT_INPUT`.
- Evidence classes: source-verified for all 12 original findings plus NEW-01;
  committed-artifact 0; runtime-probed 0 (runtime not re-probed); historical 0.

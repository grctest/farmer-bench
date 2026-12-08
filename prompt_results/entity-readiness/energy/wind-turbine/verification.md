# Wind turbine site — verification

## Method

Source-first. Traced the wind path from the public tools through registry, validation, handler, engine, weather, ledger/meter, NAV and invariants. Every prompt-cited symbol was located in the current tree. `lat.md/` used as intent; source as truth. No execution.

## Sources read

- `src/farmbench/engine/diversified-enterprises.ts`, `src/farmbench/engine/power-system.ts`
- `src/farmbench/tools/registry/diversification.ts`, `src/farmbench/tools/registry/operations.ts`
- `src/farmbench/tools/registry.ts`, `registry-types.ts`, `dry-run.ts`, `tool-codes.ts`, `input-schema-fallbacks.json`
- `src/farmbench/runner/dispatcher.ts`, `runner/tool-validation.ts`
- `src/farmbench/engine/observe-views.ts`, `observe-alerts.ts`, `scoring.ts`, `state/invariants-extra.ts`
- `src/farmbench/engine/weather.ts`, `calibrated-weather.ts`, `finance/structure-wear-night.ts`, `events.ts`
- `src/farmbench/engine/profit-opportunities.ts`, `engine/lender.ts`
- `lat.md/enterprise-economics.md`, `land-water.md`, `weather.md`, `scoring.md`, `invariants.md`, `tool-catalog.md`
- Committed tests (artifacts): `tests/energy-settlement.test.ts`, `tests/unit/energy-fixes-export.test.ts`, `tests/unit/energy-fixes-weather.test.ts`.

## Evidence classes used

**source-verified** (all findings), **committed-artifact** (test contents), **historical** (WI-01/WI-02/WI-R3 prompt notes). No **runtime-probed** claim.

## Prior-audit items checked

| Item | Prompt status | Current-source status |
|---|---|---|
| WI-01 retire releases payable, clears energyUse, removes records | Resolved | Confirmed in `diversification.ts` 699-771; no resale proceeds (EN-WIN-09). |
| WI-R3 wind multiplier persisted and invariant-bounded | Source-verified | Confirmed: persisted at 894, bounded at `invariants-extra.ts` 284-287. |
| WI-02 regime multipliers indirect, multiplier absent from status | Remains Medium | Confirmed (EN-WIN-04): regime multiplier not disclosed; resource multiplier shown post-settlement. |

## Claims not verified

- Any seeded 365-day kWh, revenue or NAV figure (not run).
- Pass/fail of committed tests (not run).
- Regime-ordering behaviour at runtime (test artifact only).

## Runtime probes not performed

None. No `bun test`, no full check chain, no live provider, no dispatcher probe. Runtime behaviour is **not re-probed**.

## Prompt-drift notes

- `ENERGY_CONTRACTED_FLOOR_SHARE` is exported, not private.
- The power-continuity NAV bucket has an opt-in producer in current source (`derivePowerAvailabilityFactor` via `applyPowerAvailabilityBucket`); with the flag off it stays neutral. Not credited in any figure here.

## Enhancement pass

**Re-verified (source-verified):**

- EN-WIN-01: `power-system.ts:624`; `powerAvailable` 215-224.
- EN-WIN-02: `diversified-enterprises.ts:820-828`.
- EN-WIN-03: `diversified-enterprises.ts:583-592`.
- EN-WIN-04: `operations.ts:858-889` has no wind field; `diversification.ts:477-505` shows today's `windMs` and post-settlement `lastSettledWindMultiplier`.
- EN-WIN-05: only the tool calls `settleEnergyContracts`; no energy alert.
- EN-WIN-06: `energyNavDeltaCentsPerAcre` 384-400.
- EN-WIN-07: `invariants-extra.ts:350-363`.
- EN-WIN-08: `observe-views.ts:1267-1277`; `digesterNavDeltaCents()` constant (`diversified-enterprises.ts:927-933`); `profit-opportunities.ts:941-945`.
- EN-WIN-09: `diversification.ts:699-772` versus `:773-865`.
- EN-WIN-10: `energyConversionQuote` 186-190 versus `energyUse` write 660-668.
- NEW-01: `weather.ts` `applyClimateRegime` 1309-1354 (heat branch has no wind line), `applyClimateRegimeState` 1871-1925 (severity scaling at 1889), `REGIME_SOLAR_WIND` 2028-2040, `resolveWeatherForDay` 1952-1977.

**Read queries used:** `diversified-enterprises.ts` 60-170/380-440/560-940, `power-system.ts` 190-720, `weather.ts` 1300-1380/1860-2000/2025-2050, `tools/registry/diversification.ts` 430-560, `engine/state/invariants-extra.ts` 240-330, `engine/observe-views.ts` 1220-1310, `engine/profit-opportunities.ts` 860-960. Greps: `REGIME_SOLAR_WIND|applyClimateRegime`, `applyClimateRegime\(`, `settleEnergyContracts|settlePowerExport`, `exportMeterKwh|exportCreditSequence|lastExportSequence|lastExportYearIndex`.

**Not re-verified:** any seeded 365-day wind kWh/revenue; dispatcher behaviour; committed test pass/fail. Runtime remains **not re-probed**.

**Evidence-class summary:** all enhancement dispositions are **source-verified**; committed tests are **committed-artifact**; no **runtime-probed** claim was added.

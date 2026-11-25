# Findings and fixes — solar-radiation generation farmer

Severity order: Critical / High / Medium-High / Medium / Low.

## F-01 — Critical — Settlement weather seed is never published, so revenue is invariant to the run's radiation

**Evidence:** `src/farmbench/engine/diversified-enterprises.ts#energyWeatherSeedForState` (`:122-129`) reads `state.runConfig?.weatherSeed`; the field is declared only at `:283-287` and is never assigned anywhere in `src/` (grep of `weatherSeed` yields only the declaration and read). The tool handler `src/farmbench/tools/registry/diversification.ts:126-152` passes that seed to `weatherForRunDay`, which feeds `energySeasonSolarMjTotal` (`:139-142`) and `settleEnergyContracts` (`:149-152`).
**Probe:** seeds 1/2/3 → `weatherSeed undefined`, derived seed `eae97afbdba18f90`, identical revenue `121,776` cents and `solarMjSeasonTotal 5708.38`; live season solar differs (5,548.6 / 5,614.7 / 5,558.1 MJ).
**Why it blocks:** sunlight varies in the world and in observation but settled electrons do not track it; a high-radiation year cannot earn more than a low-radiation year. This is the exact "advisory reading behind a flat contract" failure the prompt tests.
**Fix:** publish the authoritative seed into `state.runConfig.weatherSeed` in `createRun`/`createSession` (or pass it through `TickSystem` context); retain the derived hash only as fallback. Add a regression test asserting two seeds with different live season solar settle different revenue.

## F-02 — High — No fixed-seed solar profit path or radiation counterfactual

**Evidence:** `src/farmbench/runner/scripted.ts#SALES_MECHANIC_SPECS.energy_biogas_ecosystem_credits` (`:1177-1197`) has no `convert_field_to_energy`/`settle_energy_contracts` step; `src/farmbench/runner/lifecycle-drivers-environmental.ts#ENVIRONMENTAL_LENSES` (`:6-12`) has no solar lens; `docs/reference/scripted-year-baseline.json` has no solar mechanic scenario.
**Why it blocks:** the persona cannot demonstrate that radiation changes a 365-day score, and no paired careful/neglect evidence exists.
**Fix:** add a `solar_year` driver/scenario that converts and settles on seeds 1-3, publish profit in the reference artifact, and add a `solar_radiation` lens varying the settlement seed.

## F-03 — Medium-High — Advertised payback/NAV delta ignore metered output and condition

**Evidence:** `src/farmbench/engine/diversified-enterprises.ts#energyPaybackYears` (`:325-328`) and `#energyNavDeltaCentsPerAcre` (`:330-346`) are pure functions of `ENERGY_ECONOMICS`; settlement provenance (`lastSettledKwhGenerated`, `:798`; `lastSettledConditionFactor`, `:799`) is never folded into a payback readout, though `get_enterprise_status` publishes the static numbers (`tools/registry/diversification.ts:353-362`).
**Why it blocks:** an agent cannot compare capital at risk with realized one-year cash/NAV after damage, so the economics signal is stale.
**Fix:** add `realizedEnergyPaybackYears(state)` and condition-aware NAV delta; publish both in `get_enterprise_status` and settlement result data.

## F-04 — Medium — `convert_field_to_energy` fallback schema omits `acres`

**Evidence:** `src/farmbench/tools/input-schema-fallbacks.json` key `tools.convert_field_to_energy` = `['action','fieldId','field_id','technology']`; handler accepts `acres` at `tools/registry/diversification.ts:92-101`; quote exposes `staged`/`minStageAcres` at `engine/diversified-enterprises.ts:647,549`.
**Why it blocks:** staged conversion (1..fieldAcres) is unreachable for native tool callers who rely on generated schemas.
**Fix:** add `acres` to `TOOL_ARG_KEYS_BY_NAME` in `src/farmbench/tools/input-schema-fallbacks.ts` and regenerate the JSON.

## F-05 — Low — Mislabelled enabling tool on `sell_power_export` opportunity

**Evidence:** `src/farmbench/engine/profit-opportunities.ts:321-325` sets `tool: 'settle_energy_contracts'` for the `sell_power_export` opportunity; the actual tools are `sell_power_export`/`settle_power_export` (`tools/registry/diversification.ts:167-244`).
**Why it blocks:** an agent following the advertised lever settles contracts instead of the state-metered export.
**Fix:** set `tool: 'settle_power_export'`.

## F-06 — Low — Unanchored default in `energySeasonSolarMjTotal`

**Evidence:** `src/farmbench/engine/diversified-enterprises.ts#energySeasonSolarMjTotal:676` falls back to `Math.max(2, 8 + 12 * Math.sin((day/365)*Math.PI))`, while the live generator uses the Ames-scaled `weather.ts#clearSkySolarMj:310-316`.
**Why it blocks:** any caller that omits the daily source silently settles against a pre-calibration curve.
**Fix:** import/share the Ames-scaled envelope in the fallback.

## Resolved since the prior audit

- **AMES_ANCHOR was dead code** — now consumed by `weather.ts#clearSkySolarMj:314`.
- **`solarMj` was a seed-invariant sine** — now cloud-attenuated and seed-dependent (`weather.ts:355-364`); probe shows three distinct season totals.
- **Conversion/settlement were flat** — `settleEnergyContracts` now meters kWh from solar (`:729-732`) and derates by structure condition (`:727-733`); probe confirms 121,776 → 60,888 → 48,000 cents as condition falls.
- **No observation signal** — `buildObservation` now publishes `weather.solarMj`, `solarAnchorGapMj`, `diversified.energySites` (`observe.ts:904-931,1313-1322`).
- **Decommission liability survived divestiture** — `retire_enterprise target='energy'` now settles the payable (`diversification.ts:427-500`).
- **No export meter** — `creditPowerExportMeter`/`settlePowerExport` are wired (`power-system.ts:301-439`, `diversification.ts:167-244`).

## Recommended fix order

1. **F-01** — publish `runConfig.weatherSeed` (single change unlocks radiation-consequential revenue).
2. **F-02** — add solar driver/lens and reference evidence (proves the fix).
3. **F-03** — realized payback/NAV readouts.
4. **F-04** — schema `acres`.
5. **F-05, F-06** — opportunity label and fallback curve consistency.

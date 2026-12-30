# Verification

Re-verification on 2026-12-28 against the current `src/` and `lat.md/` tree, plus five
fixed-seed dispatcher probes executed on seed 1.

## Source symbol anchors (section 4 of the prompt)

| Anchor | File present | Symbol present | Exported | Identifier occurrences in `src/` | Line |
|---|---|---|---|---|---|
| `src/farmbench/engine/drying.ts#aerationEquilibriumMoisturePct` | yes | yes | yes | 13 | 1278 |
| `src/farmbench/engine/drying.ts#aeratedMoisturePct` | yes | yes | yes | 5 | 1296 |
| `src/farmbench/engine/drying.ts#estimateDrying` | yes | yes | yes | 10 | 519 |
| `src/farmbench/engine/drying.ts#dryerBatchFuelGallons` | yes | yes | yes | 6 | 1102 |
| `src/farmbench/engine/drying.ts#heatDamageShare` | yes | yes | yes | 43 | 2083 |
| `src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C` | yes | yes | yes | 17 | 1976 |
| `src/farmbench/engine/weather.ts#relativeHumidityForDay` | yes | yes | yes | 7 | 558 |
| `src/farmbench/engine/weather.ts#dailyWeather` | yes | yes | yes | 97 | 460 |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 43 | 5509 |

`src/farmbench/tools/input-schema-fallbacks.*` — present as
`src/farmbench/tools/input-schema-fallbacks.ts` (one module; `toolArgSchema` at line 2034,
`fallbackArgKeysFor` exported, `airflowHours` / `targetMoisturePct` / `availableHours` are
in the generated argument vocabulary).

## Additional symbols cited in the report

| Anchor | Present | Notes |
|---|---|---|
| `src/farmbench/engine/drying.ts#aerateGrainLot` | yes | line 2369 |
| `src/farmbench/engine/drying.ts#effectiveDryingAirTempC` | yes | line 2003 |
| `src/farmbench/engine/drying.ts#setDryingAirTempC` | yes | line 2034 |
| `src/farmbench/engine/drying.ts#cropHeatDamageShare` | yes | line 2104 |
| `src/farmbench/engine/drying.ts#maxDryingAirTempCForCrop` | yes | line 1991 |
| `src/farmbench/engine/storage-logistics.ts#storageAirForDay` | yes | line 435 |
| `src/farmbench/engine/storage-logistics.ts#withAerationMetadata` | yes | line 219 |
| `src/farmbench/engine/storage-logistics.ts#validAerationEquilibriumPct` | yes | line 134 |
| `src/farmbench/engine/storage-logistics.ts#expireAerationEquilibria` | yes | line 179 |
| `src/farmbench/engine/observe-alerts.ts#storageAerationAlerts` | yes | line 3384 |
| `src/farmbench/engine/observe-views-slices.ts` aeration fields | yes | lines 386-541 |
| `src/farmbench/tools/registry/storage.ts#aerateStorage` | yes | line 1795 |
| `src/farmbench/tools/registry/storage.ts#dryBatch` | yes | line 1230 |
| `src/farmbench/tools/registry/storage.ts#setDryingTemp` | yes | line 2545 |
| `src/farmbench/tools/registry/storage.ts#refuelDryer` | yes | line 643 |
| `src/farmbench/engine/market-sale-paths.ts#wetLotSettlementAdjustment` | yes | line 495 |
| `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | yes | line 645 |
| `src/farmbench/engine/markets.ts#spotQuoteForLot` | yes | line 860 |
| `src/farmbench/engine/market-system.ts` Night expiry call | yes | line 552 |

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/crops.md` | yes |
| `lat.md/weather.md` | yes |
| `lat.md/season-workflows.md` | yes |
| `lat.md/tool-domains.md` | yes |
| `lat.md/tool-catalog.md` | yes |
| `lat.md/crop-operations.md` (cross-reference for `Valuation and moisture`) | yes |
| `README.md` (project root) | yes |

## Runtime probes (fixed seed 1)

All probes were executed with `bun` against the current tree through the public dispatcher
(`src/farmbench/runner/dispatcher.ts#createSession` / `#invokeTool`) or the pure engine
exports the prompt's stage list names. Outputs are saved beside each script.

| Probe script | Output | What it establishes |
|---|---|---|
| `probes/probe-weather-humidity.seed1.ts` | `probes/probe-weather-humidity.seed1.out` | 365-day RH range 36.8–84.8 %, 222 distinct values; equilibrium 10.39–19.69; observation exposes RH/temperature |
| `probes/probe-aeration-equilibrium.seed1.ts` | `probes/probe-aeration-equilibrium.seed1.out` | `aerate` moves 20 %→11.1 % at RH 36.8 vs 20 %→19.6 % at RH 84.8; fan cost 2,880 c; daily cap refusal; rewetting hold; alert |
| `probes/probe-drying-fuel.seed1.ts` | `probes/probe-drying-fuel.seed1.out` | `dry` hits 15 % in 2 h, burns 140 gal, debits 76,119 c, records finished batch; 90 °C request clamps to 60 (35 for bean), `heatDamageShare` 0 |
| `probes/probe-settlement.seed1.ts` | `probes/probe-settlement.seed1.out` | `sell_spot` pays 352,799 c at 22 %, 435,907 c at 15 %, 321,195 c heat_damaged, 458,850 c grade_1 |
| `probes/probe-profit.seed1.ts` | `probes/probe-profit.seed1.out` | Days 250–365: none 269,860 c; weather aeration 288,616 c (+18,756); dry-at-harvest 227,457 c |

Two additional ad-hoc dispatcher checks (not persisted as probe files) confirmed:
- `refuel_dryer` before `set_drying_temp` → `PRECONDITION_FAILED` with
  `enablingTool: "build_structure"`; after `set_drying_temp 50` → `OK` (370 L / 97.74 gal).
- `get_storage_status` per-lot keys omit the persisted aeration stamp fields.

## Summary

- Prompt anchors checked: 9 source symbols + 1 fallback module — 0 missing, 0 unexported,
  0 zero-caller.
- lat.md references unresolved: 0.
- Runtime stages probed: 7 of 7 (stage 5 probed as unreachable).
- A full scripted 365-day dispatcher year was attempted but exceeded a 10-minute budget in
  this environment; not claimed.

---

## Post-implementation verification (2026-12-29)

Commands run against the fixed tree, in order:

| Command | Result |
|---|---|
| `bun test tests/unit/ambient-humidity-aeration-farmer.test.ts` | 11 pass, 0 fail (57 expects) — covers findings 1–7 and 9–11 |
| `bun test tests/unit/engine/enh-slice-05b.test.ts tests/unit/engine/enh-dryer-night.test.ts tests/unit/r46c-agent3-storage-heat.test.ts tests/unit/engine/enh-storage-quality-outlets.test.ts tests/observation-alerts.test.ts` | 40 pass, 0 fail |
| `bun test tests/unit/engine/enh-slice-05.test.ts tests/unit/entity-readiness/crops-dry-bean.test.ts` | 53 pass, 3 fail: two pre-existing `DRYER-006` 40 °C-corn cases and one pre-existing `DRYER-011` source-text case in `equipment-grain-dryer.test.ts`; unrelated to this report and unchanged by it |
| `bun run types` | default heap aborts with V8 OOM; with `NODE_OPTIONS=--max-old-space-size=8192` it completes but reports pre-existing type errors elsewhere in the shared tree (e.g. `observe.ts`, `perennial-blocks.ts`, `grid-tick.ts`, several `tests/unit/r*` files) — **0 errors in the touched files** (verified by a project-scoped `tsc -p` over the touched files) |
| `bunx biome check <9 touched files>` | 0 errors, 4 pre-existing warnings (all in untouched code) |
| `bun run api:check` | pass — `public API manifest matches 1111 exports` |
| `bun run catalog` | pass — catalog hash `052868c43673bf6fa70c8438ccbfe40526120245fe426cfc2dbd82403fa67822` |
| `lat check` | pre-existing 213 errors elsewhere in the repo; no error for `lat.md/crop-operations.md` or this report |
| `bun .../probes/probe-weather-humidity.seed1.ts > .../probes/fixed/probe-weather-humidity.seed1.out` | exit 0; 365-day calendar unchanged |
| `bun .../probes/probe-aeration-equilibrium.seed1.ts > .../probes/fixed/probe-aeration-equilibrium.seed1.out` | exit 0; fan-hour cap now reports `enablingTool: get_storage_status`; rewetting day-276 run now refused (`PRECONDITION_FAILED`) instead of charging 2,880 c |
| `bun .../probes/probe-drying-fuel.seed1.ts > .../probes/fixed/probe-drying-fuel.seed1.out` | exit 0; fresh-farm dry now reports `dryingTempSource: crop_ceiling_default` and `fuelMetered: false`; capped 90 °C stays 60 and heat stays 0 |
| `bun .../probes/probe-settlement.seed1.ts > .../probes/fixed/probe-settlement.seed1.out` | exit 0; settlement values unchanged |
| `bun .../probes/probe-profit.seed1.ts > .../probes/fixed/probe-profit.seed1.out` | exit 0; aeration-vs-none `18756 c`, aeration-vs-drying `61159 c` unchanged |
| `bun .../probes/probe-overceiling-heat.seed1.ts` | exit 0; `overCeiling: true` persists 90 °C, `dry` returns `heatDamageShare: 0.09`, lot grade `heat_damaged`, `heatDamageApplied {tempC: 90}` |

Note on `bun run types`: the first run aborted with JavaScript heap OOM at the default
V8 limit (`FATAL ERROR: Ineffective mark-compacts near heap limit`). A re-run with
`NODE_OPTIONS=--max-old-space-size=8192` completed and surfaced many pre-existing
repository-wide type errors (unrelated files). A scoped `tsc -p /tmp/tsconfig-aeration.json`
over the touched source files and the new regression test reported no errors.

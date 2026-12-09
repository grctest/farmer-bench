# Findings and fixes

Ranked by severity. Each finding carries an id, severity, evidence class, file/symbol, why, an exact
fix, and positive + negative regression scenarios.

## F-49-H1 — Repair never restores the grassed waterway degraded by a blowout

- Severity: High
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/tile-drainage.ts#applyTileBlowout` (`:583-585`),
  `src/farmbench/engine/tile-drainage.ts#repairTileBlowout` (`:591-599`)
- Why: `applyTileBlowout` multiplies `waterwayCondition` by 0.7 (floor 0.2), but `repairTileBlowout`
  only clears `tileBlowout`/`outletBlocked` and lifts `tileCondition`. The waterway stays degraded for
  the rest of the run, so `waterwayConveyanceShare` and `waterwaySedimentLossForField`
  (`tile-drainage.ts:361-365`, `643-658`) keep producing elevated erosion and the Night soil debit
  (`agronomy.ts:1468-1484`) keeps charging it. The agent pays the repair bill but does not get a full
  repair.
- Exact fix: in `repairTileBlowout` return
  `{ ...field, tileBlowout: false, outletBlocked: false, tileCondition: Math.max(0.9, field.tileCondition ?? 1), waterwayCondition: Math.max(0.9, field.waterwayCondition ?? 1) }`.
  Optionally add a waterway-repair share to `tileBlowoutRepairCostCents`.
- Positive regression: after `applyTileBlowout` then `repairTileBlowout`, `waterwayCondition >= 0.9`
  and `waterwaySedimentLossForField` returns the as-new value.
- Negative regression: a field that was already `waterwayCondition = 0.3` before repair must not be
  silently raised to 1 by an unrelated action; only the repair path changes it, and it should be
  raised at most to its pre-blowout value if that is tracked, otherwise to 0.9.
- Re-verified: `src/farmbench/engine/tile-drainage.ts:572-599` (source-verified) - the blowout path
  still multiplies `waterwayCondition` by 0.7 (floor 0.2) and the repair path still returns without
  touching it.

## F-49-M1 — Waterway sediment loss only computed for tiled managed fields

- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/engine/agronomy.ts:1460-1467`
- Why: `managedField && drainage?.tileInstalled === true` gates the waterway sediment term. A managed
  field with a degraded waterway but no tile records zero waterway sediment, so the erosion
  consequence is invisible for exactly the fields that have the least drainage protection. The
  kg/ha value is also not exposed in `get_drainage_status`.
- Exact fix: drop the `tileInstalled` condition (keep `managedField && waterwayFraction > 0`), and add
  the computed kg/ha to the `get_drainage_status` field row.
- Positive regression: an un-tiled managed field with `waterwayCondition < 1` produces a positive
  waterway sediment term and a Night soil debit.
- Negative regression: a field with `waterwayFraction = 0` produces zero waterway sediment and no
  debit.
- Re-verified: `src/farmbench/engine/agronomy.ts:1460-1467` (source-verified) - the term is still
  gated on `managedField && drainage?.tileInstalled === true`, and `get_drainage_status`
  (`tools/registry/infrastructure.ts:917-959`) still exposes only waterway condition, not kg/ha.

## F-49-L1 (Low, corrected) — Drainage status advertises the wrong enabling tool

- Severity: Low
- Evidence class: source-verified
- File/symbol: `src/farmbench/tools/registry/infrastructure.ts:958`
- Why: for a healthy tiled field `enablingTool` is `'manage_water'`, but the tool that owns
  outlet/drainage work is `manage_water_ops` (`lat.md/land-water.md:103`). An agent that follows
  the hint for outlet work reaches the wrong tool.
- Corrected: `manage_water` **does exist** - it is the livestock water tool registered at
  `src/farmbench/tools/livestock/livestock.ts:142` (`fill`/`thaw`/`test`/`treat`/`repair`). The
  defect is wrong-domain routing, not a dangling name: `manage_water` cannot set an outlet.
- Exact fix: change the literal to `'manage_water_ops'`.
- Positive regression: `get_drainage_status` on a healthy tiled field returns
  `enablingTool: 'manage_water_ops'`, which owns the outlet action.
- Negative regression: a blown-out field still returns `enablingTool: 'repair_tile'` and an
  un-tiled field still returns `'install_tile'`.

---

## New findings (enhancement pass)

### NEW-01 - Drainage status blowout probability disagrees with the live roll
- Severity: Medium
- Evidence class: source-verified
- File/symbol: `src/farmbench/tools/registry/infrastructure.ts#get_drainage_status` (`:887-902`, `:936-953`), `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil` (`:137-145`, `:177-190`)
- Why: the status tool computes `rainMm`/`windMs` from the regional `weatherForRunDay` and always calls `stormTileBlowoutProbability`. The live roll uses `localWeather` from `weatherForField` (per-field temperature/precip profile) and suppresses rain entirely during a declared drought (`rainMm: drought ? 0 : localWeather.precipMm`). The advertised per-field probability can therefore be non-zero in a drought when the roll is zero, or differ from the roll by the field's local precip factor. The tool's number is advisory, but it is the only number the agent sees.
- Fix: compute the displayed probability with the same inputs as the roll - `blowoutProbabilityForField({ field, rainMm: drought ? 0 : localWeather.precipMm, windMs: localWeather.windMs, storm: true })` - or publish both the regional and field-local values with their basis.
- Positive regression: on a declared drought with wet regional weather, the tool reports 0, matching the roll.
- Negative regression: on an ordinary storm day the tool's probability matches `blowoutProbabilityForField` for the same field within rounding.

## Enhancement pass summary

- F-49-H1 Confirmed (`tile-drainage.ts:572-599`).
- F-49-M1 Confirmed (`agronomy.ts:1460-1467`; `infrastructure.ts:917-959`).
- F-49-L1 Corrected (Low): `manage_water` exists as the livestock water tool (`livestock.ts:142`); the hint is wrong-domain, not dangling.
- NEW-01 New Medium: `get_drainage_status` blowout probability uses regional weather without drought suppression, unlike the live per-field roll.
- Counts: confirmed 2, corrected 1, invalidated 0, new 1.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| F-49-H1 | High | OPEN | `tile-drainage.ts:572-588` still multiplies `waterwayCondition` by 0.7 on blowout, and `repairTileBlowout` (`:591-599`) still returns without restoring it. No register fix. |
| F-49-M1 | Medium | DUPLICATE `prompt_results/agent-environmental-readiness-v2/soil-erosion-runoff-farmer#F-3` | Same tile-gated waterway sediment settlement (`agronomy.ts:1467-1482`; F-3 is the canonical instance with the physics argument). Residual for this report: `get_drainage_status` (`infrastructure.ts:917-959`) still exposes no sediment kg/ha. |
| F-49-L1 | Low | OPEN | `infrastructure.ts:958` still returns `enablingTool: 'manage_water'` for a healthy tiled field; `manage_water` is the livestock water tool (`tools/livestock/livestock.ts:180-194`), while outlet/drainage work belongs to `manage_water_ops` (`lat.md/land-water.md:103`). |
| NEW-01 | Medium | OPEN | `get_drainage_status` still computes `rainMm`/`windMs` from regional `weatherForRunDay` and calls `stormTileBlowoutProbability` (`infrastructure.ts:887-902,936-953`); the live roll uses `weatherForField` with drought-zero rain (`agronomy-field-weather.ts:137-145,177-190`). No register fix. |
<!-- closure-pass:end -->

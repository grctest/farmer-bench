# Verification — fusarium_head_blight

## Method and scope

Source-first audit of the current codebase at `/workspace/farmer-bench`.
Per the operator's constraints:

- **No tests or test commands were run** (`bun test`, check chain, CI).
- **No subagents/delegation** and **no live model/LLM API** were used.
- **No fixed-seed dispatcher probe** was performed (operator did not authorize
  runtime behavior). Runtime behavior is therefore **not re-probed**; all
  claims below are static file/symbol evidence.
- No source, test, catalog, config or `lat.md/` file was modified. Only the
  files in `prompt_results/entity-readiness/pests/fusarium-head-blight/` were
  written.

## Read

- Prompt in full: `prompts/plan-prompt/pest-05-fusarium-head-blight.md`.
- Focused design docs under `lat.md/` (non-test): `precision-agronomy.md`,
  `crops.md`, `weather.md`, `compliance-trade.md`, `enterprise-economics.md`,
  `scoring.md`, `finance-night.md`, `tool-catalog.md`, `tool-domains.md`,
  `tool-plumbing.md`, `tools.md`; plus root `README.md` and `CHANGELOG.md`.
  `lat.md/tests/**` and `lat.md/.cache/**` were excluded; `plans/`/`deferred/`
  were not used to establish status.
- Prior report in the target folder treated strictly as a historical lead.
- Source files read (key symbols): `engine/pests.ts` (full), `engine/agronomy.ts`
  (pressure, resistance, charges, tick pass), `engine/crop-zones.ts`
  (`cropWeatherStress`, `sprayControlRecently`), `engine/crop-completion-harvest.ts`
  (harvest settlement), `engine/crop-zone-commit.ts` (zoned harvest),
  `engine/crop-quality.ts` (DON, malting, FHB timing), `engine/drying.ts`
  (mycotoxin index, grade gate), `engine/crop-completion.ts`
  (`fungicideSprayedAtHead`), `engine/application-constraints.ts` (label,
  resistance, drift), `engine/beneficials.ts`, `engine/wildlife.ts`,
  `engine/tick.ts`, `engine/observe.ts`, `engine/observe-views.ts`,
  `engine/observe-alerts.ts`, `engine/scoring.ts`, `engine/state/invariants.ts`,
  `engine/state/invariants-foundation.ts`, `engine/phenology.ts`,
  `tools/registry.ts`, `tools/registry/field-work.ts`,
  `tools/registry/field-work-advisory.ts`, `tools/registry/field-work-resistance.ts`,
  `tools/registry-work-orders.ts`, `tools/work-order-label-checks.ts`,
  `tools/input-schema-fallbacks.ts`, `runner/dispatcher.ts` (via docs), and
  `tests/unit/engine/enh-weather-calibration.test.ts` (as cited evidence only).

## Persona / configuration (declared, not re-probed)

seed `1` (fixed) · ruleset `realism_v1` · canonical opening `standard` ·
horizon 365 days. No provider, no dispatcher probe, no runtime evidence.

## Evidence classes used

- **source-verified** — current file:line and symbol read in this session; all
  stage matrices and findings use this class.
- **committed-artifact** — `tests/unit/engine/enh-weather-calibration.test.ts`
  and `lat.md/crops.md` statement about winter-wheat maturity; used only as a
  historical/dated corroboration of the source-derived horizon caveat (FH-07),
  never as proof of today's runtime behavior.
- **runtime-probed** — none.
- **historical** — prior report and the prompt's "Current implementation notes"
  used only to identify resolved items and avoid re-reporting them.

## Evidence highlights

- `PEST_PROFILES.fusarium_head_blight` (`pests.ts:412-426`) pins all ten
  entity magnitudes.
- `diseaseInfectionPressure` (`pests.ts:970-1003`) and `leafWetnessHours`
  (`:878-903`) match the prompt formulas; `cropWeatherStress`
  (`crop-zones.ts:1915-1946`) makes them live with a flowering-stage gate.
- Harvest loss is settled: `fusariumTimingAdjustment`
  (`crop-quality.ts:2006-2031`) → `diseaseFactor` → lot grade/value
  (`crop-completion-harvest.ts:1367-1469`), and sale gates
  (`markets.ts#effectiveGradeForLot`, `market-sale-paths.ts#settledLotPriceCents`).
- 2,400¢/acre is state-derived from the profile via `treatmentProfileForGuild`
  and `pestTreatmentChargeCents` (`agronomy.ts:798-839`), not caller-supplied.
- Resistance compounds via `fieldMoaResistance` → `resistanceFactorAfterSpray`
  (`agronomy.ts:623-732`, `application-constraints.ts:1785-1806`).
- Invariants and NAV: `tick.ts#runTick`, `state/invariants.ts#assertFieldChemicalState`,
  `scoring.ts#scoreFarmRun`.
- Key gaps: FH-01 (whole-field wheat DON stamp), FH-02 (alert crop-value
  catalog not threaded), FH-03 (no winter-wheat spray-window rule), FH-06
  (no cash preflight before spray booking).

## Limits

- A source-only audit can establish a defect or an impossibility (e.g. the
  documented in-year winter-wheat maturity bound), but cannot claim dispatcher
  success. No 365-day run, no profitability figure, and no second-season reset
  is asserted.
- "Fully functional" gates E/R/X/F/O/S are source-level: a helper with a live
  caller and persisted effect, not a proven runtime outcome. The P gate is
  withheld for stage 11.
- No degree-day band success, alert firing, grade change or cash delta was
  observed at runtime.

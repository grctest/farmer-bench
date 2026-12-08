# Verification — domestic well

## Fixed evidence setup

- Seed: 42 · Ruleset: current · Opening scenario: "standard diversified farm" · Horizon: 365 days.
- Runtime behaviour: **not re-probed** (no dispatcher probe, no `bun test`, no live provider; the lat CLI is not installed).

## What was verified (source-verified)

- Catalog row and shape: `src/farmbench/catalog/data/water/water.json:5-12`; loader/validator/dup guard/functions `src/farmbench/catalog/water.ts:10`, `:17`, `:41`, `:49`, `:63`, `:82`, `:101`, `:118`.
- Acquisition and pricing: `src/farmbench/tools/registry/water.ts:246-443`; engine write `src/farmbench/engine/water-rights.ts:222`.
- Capacity, drought, volume, energy, stage weights: `src/farmbench/engine/water-rights.ts:283`, `:307`, `:640`, `:774`, `:785`, `:800`, `:819`, `:839`, `:863`.
- Settlement: `src/farmbench/engine/water-rights.ts:1594-1947`.
- Hazards: winterisation `:927`, `:959`; burst `:991`, `:1023`, `:1035`, `:1051`, `:1077`, `:1093`; frost `:1230`, `:1335`.
- Night wiring: burst collection `src/farmbench/engine/agronomy-field-weather.ts:253-302`, stamp/settle `src/farmbench/engine/agronomy.ts:2123`, `src/farmbench/engine/agronomy-charges.ts:11`; frost arms `src/farmbench/engine/labor-system.ts:512` → `src/farmbench/engine/water-operations.ts:417`.
- Drainage: `src/farmbench/engine/tile-drainage.ts:185`, `:206`, `:229`, `:293`, `:368`; consumers `src/farmbench/engine/agronomy-field-weather.ts:315`, `src/farmbench/engine/spatial/grid-tick.ts:644`.
- NAV: `src/farmbench/engine/scoring.ts:243`.

## What could not be verified

- Whether a fixed-seed 365-day run reaches terminal state without harness faults (requires a run).
- The yield gained per mm from the well, hence entity profitability.
- Exact runtime drought severity on a given seed (depends on the event draw).

## Queries used (grep tool / grep, since `rg` is not installed)

- `export (function|const|interface|type|class)` over `engine/water-rights.ts`.
- Caller searches for `burstPipeOutcome`, `applyBurstToField`, `winterisationStatus`, `applyWinteriseCompletion`, `frostGuardActiveOn`, `fieldWaterBudgetView`, `irrigationWindowAdvice`, `acquireWaterRight`, `checkIrrigationFeasibility`, `selectWaterSource`.
- `waterStressFactor` vs `waterStress`, `pivotUniformityPct`, `distanceToWellM`, `drainageTrafficabilityGain`.

## Evidence-class summary

- source-verified: all findings DW-01..DW-09.
- committed-artifact: none relied on.
- runtime-probed: none.
- historical: none relied on.

## Enhancement pass

Re-verified against the current tree (source-verified, read-only):

- `engine/water-rights.ts`: `ensureFieldWater` `:177-213` (default right `:139-151`, default well
  `:154-163`, `DEFAULT_WELL_FLOW_LPM` `:82`); `acquireWaterRight` `:222-274`; `wellCapacityMm`
  `:283-298`; `checkIrrigationFeasibility` `:640-771` (burst `:655`, no right `:678`, saturated
  `:690`, wilting `:702`, acreage `:719`, volume `:734`, capacity `:750`); `irrigationEnergy*`
  `:785-816`; stage weights `:819-849`; burst gate `:1093-1107`; setback `:1363-1399`;
  settlement `:1632-1947` (setback `:1735`, energy `:1930-1946`); `frostGuardActiveOn` `:1959`.
- `catalog/water.ts` whole file (loader/dup guard `:10-33`, source math `:41-152`).
- `tools/registry/water.ts:120-638` (`buy_water_right` `:246-443`, `set_field_setbacks` `:521-636`,
  `get_water_status` sources `:152-171`); `tools/registry/field-work-irrigation-gates.ts:32-143`;
  `tools/registry/community.ts:1863` (`waterSetbackGate`, not the prompt's `:1775`);
  `tools/registry/observability.ts:597`; `tools/registry/water-operations.ts:321`.
- `engine/scenario.ts:694-701`; `engine/scoring.ts:218`, `:243-249`, `:609`, `:798-820`.

Could not re-verify: terminal state/harness faults and entity profitability over a fixed-seed
365-day run (requires a dispatcher run, not authorised); exact runtime drought severity.

Evidence classes: source-verified for all enhanced claims; committed-artifact none; runtime-probed
none; historical none. Enhancement counts: confirmed/corrected/invalidated/new = 9/0/0/0.

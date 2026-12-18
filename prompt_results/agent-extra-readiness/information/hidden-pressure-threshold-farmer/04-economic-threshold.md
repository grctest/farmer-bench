# Stage 4 — Economic threshold

**Question:** does `economicThresholdPressure` actually feed a treatment decision, or is it only published?

**Stage verdict: PARTIAL.** It feeds three real decision points (install payback, spray refusal, damage floor), but the install gate reads hidden pressure when a sighting is stale.

## Design intent

`lat.md/precision-agronomy.md#Pest pressure` (line 51): `economicThresholdPressure` sets the vertebrate-pressure floor; `pestTreatmentDecision` drives live alerts; `pestLossBand` prices settlement. The threshold must be decision-relevant, not advisory-only.

## Source evidence — the helper and its two live callers

| Symbol | Role | Citation |
|---|---|---|
| `economicThresholdPressure({cropValueCentsPerAcre, maxYieldLossPct, treatmentCostCentsPerAcre, treatmentEfficacy})` | returns `clamp(cost / (cropValue × maxLoss × efficacy), 0, 1)`; validations fail closed | `src/farmbench/engine/pests.ts#economicThresholdPressure` lines 1124–1161 |
| Caller A — `economicThresholdForSpecies` | supplies crop value 100,000¢/ac, `maxYieldLossPct = min(0.18, damagePerAnimalDay × exposureDays)`, cheapest targeting control's cost/efficacy | `src/farmbench/engine/wildlife.ts#economicThresholdForSpecies` lines 320–337 |
| Caller B — `pestTreatmentDecision` | computes `treat = pressure >= threshold && preventableLoss > cost` | `src/farmbench/engine/pests.ts#pestTreatmentDecision` lines 1098–1120 |

## Live-caller chains to real decisions

1. **Install payback (real refusal):** `install_wildlife_control` tool (`tools/registry/wildlife.ts:154–163`, default `requireEconomicPayback: input['advisoryOnly'] !== true`) → `engine/wildlife.ts#installWildlifeControl` (661–765) → `wildlifeTreatmentDecision` (696–702) → `economicThresholdForSpecies` → `economicThresholdPressure` → `BELOW_ECONOMIC_THRESHOLD` refusal before any ledger write (703–705).
2. **Damage floor (real yield effect):** `createAgronomySystem` (`engine/agronomy.ts:1742`) → `wildlifeFieldFactor` (`wildlife.ts#wildlifeFieldFactor` 504–530) → `economicThresholdForSpecies` as `pressureFloor` (522–523): species below the economic threshold contribute no damage.
3. **Spray action threshold (real refusal):** `pestTreatmentDecision` → field-work-advisory `#pestEpidemiologyAdvice` (lines 176–181, 271) writes `treatment.treat` into scouting history → `sprayThresholdBlock` (`tools/registry/field-work-resistance.ts#sprayThresholdBlock` 118–219, refusal at 195–208) → `spray_field` handler (`tools/registry/field-work.ts:418–420`) refuses with `BELOW_ACTION_THRESHOLD`. This path is advisory at generation time (`advisoryOnly: true`, field-work-advisory.ts:267) but the stored decision is enforced at spray time — so the metric **can** change a work order.
4. **Advisory publication:** `wildlife` catalogue in `buildObservation` publishes each species' static `economicThreshold` (`engine/observe.ts:641–651`), and `get_wildlife_status` publishes decision economics (see stage 6).

## What works

`economicThresholdPressure` is not a dead helper: every named caller has a live chain to a gate that refuses work or to settlement damage. A single published authority is reused for pest and vertebrate economics.

## What is broken

- **F3 (Medium):** the install decision falls back to hidden `wildlifePressure` when there is no fresh observation (`engine/wildlife.ts:691–695`), so the default payback gate can refuse `BELOW_ECONOMIC_THRESHOLD` on a draw the agent was never shown. The threshold is decision-relevant, but not *actionable* from noisy evidence in the stale case.
- **F5 (Low):** `enforcePayback`/`enforce_payback` are declared in the provider schema but not read by the handler, so an agent cannot reliably relax the gate through an advertised alias.

## Fix

Remove the hidden-pressure fallback in `installWildlifeControl` (lines 695) and require a fresh sighting for the enforced gate (`ENABLING_TOOL_REQUIRED` with `enablingTool: 'scout_wildlife'`), or apply the gate only with `economicPaybackAdvisoryOnly: true` and an explicit `basis: 'stale-observation'`. Keep `economicThresholdPressure` as the single economics authority; it needs no arithmetic change. For F5, honour or echo the declared aliases as described in stage 5.

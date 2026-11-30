# Findings and fixes — dead-stock-disposal-farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/farmbench` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **historical** (prior-audit leads), **runtime-probed: none**. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config or `lat.md/` file was modified.

**Frame:** seed 1 (recorded, not probed) · ruleset `standard` · canonical/base opening · 365-day horizon. Findings are severity-ranked; each carries an exact file/symbol fix plus a proposed positive and negative regression.

## Still open in current source

### DS-03

**Severity:** Medium · **Stage:** 2,4

**Finding (source-verified; re-confirmed against current source).** Compounding is gated on `rulesetId==='realism_v1'` or a hidden `enableDisposalCompounding` seam; `standard` keeps only the flat 15k fine, and the active gate is not disclosed

**Current symbol.** `engine/livestock-husbandry.ts#advanceDisposalCompounding:1490-1497`; Night caller `engine/finance/lifecycle-night.ts#disposalCompoundingNight:47` → `engine/finance-system.ts:136` (source-verified)

**Fix (exact symbol).** Surface the active gate in the `disposal` observation slice and `get_waste_status`

**Positive regression (proposed).** A realism_v1 run discloses compounding as active

**Negative regression (proposed).** A standard run discloses the flat-fine ladder and no compounding charge

### DS-04

**Severity:** Medium · **Stage:** 6

**Finding (source-verified; re-confirmed against current source).** Inspection sampling/fine has a live caller only in the automation Night pass, with no agent-facing trigger or preview

**Current symbol.** `engine/waste-system.ts#wasteInspectionOutcome:687`, `#sampleWasteDutiesForInspection:622`; sole caller `engine/automation.ts:320` (source-verified)

**Fix (exact symbol).** Add a read-only `inspect_waste` preview that runs `wasteInspectionOutcome` on cloned state and reports sampled duties/liability

**Positive regression (proposed).** A preview shows sampled duties and expected fine before committing

**Negative regression (proposed).** A clean farm's preview returns no missed duties and zero liability

### DS-05

**Severity:** Low · **Stage:** 7

**Finding (source-verified; re-confirmed against current source).** No persona-specific prompt-vs-late-vs-method counterfactual; committed lens 47 exists but is dated evidence

**Current symbol.** `docs/reference/scripted-year-baseline.json#lensCounterfactuals` (lens `47-deadstock-versus-cull-farmer`, seed 3, metric nav, delta 605000) (committed-artifact)

**Fix (exact symbol).** Publish a fixed-seed disposal-lens counterfactual with a reviewed floor

**Positive regression (proposed).** Prompt disposal shows a positive NAV delta over neglect

**Negative regression (proposed).** Neglected disposal shows compounding fines/disease and fails closed

Severity tally (open): Medium 2, Low 1.

## Resolved since the prior audit

These previously-open findings no longer reproduce at current source. Each is closed by the exact current symbol named; they are carried for continuity only and are **not** open findings.

- **DS-01 — resolved (source-verified).** Closed by: tools/registry/animal-care.ts maps `renderer` to `render`, and both disposal handlers write the shared `dispose` duty via engine/predation.ts#chooseDisposalMethod/#pairedDisposalClear.

Carried from the prior audit (still confirmed closed):
- Prior DS-01 "only the care task clears `staleDisposalClock`": **resolved** — `chooseDisposalMethod` calls `recordDisposalCareTask(paid, herdId, clock)` (`predation.ts:542`) and `pairedDisposalClear` pairs deaths to `dispose` ordinals (`care.ts:561`); both handlers write the shared duty. Residual vocabulary mismatch is DS-01 (Low).
- Prior DS-02 "no deadline/remaining-hours readout": **resolved** — `buildObservation` publishes a `disposal` slice with `deadlineHours`, `daysSinceDeath`, `disposed`, `enablingTool` (`observe.ts:1574-1584`, built `observe-views.ts:609-640`). No separate alert branch exists, but the readout is live.

## Current implementation context (post-remediation)

New/relevant symbols: `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS`, `src/farmbench/engine/waste-system.ts#pollutionRiderPremiumCents`.
Changed files: `src/farmbench/engine/livestock-husbandry.ts`, `src/farmbench/engine/waste-system.ts`, `src/farmbench/engine/automation.ts`, `src/farmbench/tools/registry/animal-care.ts`.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds; persona profitability is not claimed without a fixed-seed persona run.

---

_Historical prior-audit text retained below for continuity; the renewed status above is authoritative._

# Findings and fixes — dead-stock and disposal farmer (current-source re-audit)

Source-only snapshot dated 2026-11-29, re-derived from current `src/` (HEAD `b170effb`). No test, probe, CLI or provider was run; proposed regressions are not executed. Every prior claim was re-checked against current source; line numbers and symbol owners were refreshed.

## Still open

| ID | Severity | Stage | Grounded finding | Current source (exact symbol) | Proposed fix | Positive regression | Negative regression |
|---|---|---|---|---|---|---|---|
| DS-03 | Medium | 2,4 | Compounding is gated on `rulesetId==='realism_v1'` or a hidden `enableDisposalCompounding` seam; `standard` keeps only the flat 15k fine, and the active gate is not disclosed | `engine/livestock-husbandry.ts#advanceDisposalCompounding:1490-1497`; Night caller `engine/finance/lifecycle-night.ts#disposalCompoundingNight:47` → `engine/finance-system.ts:136` (source-verified) | Surface the active gate in the `disposal` observation slice and `get_waste_status` | A realism_v1 run discloses compounding as active | A standard run discloses the flat-fine ladder and no compounding charge |
| DS-04 | Medium | 6 | Inspection sampling/fine has a live caller only in the automation Night pass, with no agent-facing trigger or preview | `engine/waste-system.ts#wasteInspectionOutcome:687`, `#sampleWasteDutiesForInspection:622`; sole caller `engine/automation.ts:320` (source-verified) | Add a read-only `inspect_waste` preview that runs `wasteInspectionOutcome` on cloned state and reports sampled duties/liability | A preview shows sampled duties and expected fine before committing | A clean farm's preview returns no missed duties and zero liability |
| DS-01 | Low | 3 | Two disposal handlers still use different method vocabularies (`renderer|compost` vs `render|compost|bury`); both record a `dispose` care duty that clears the clock | `tools/registry/animal-care.ts:588-593`; `tools/registry/predation.ts:102-104`; `engine/predation.ts#chooseDisposalMethod:519`; `engine/care.ts#recordDisposalCareTask:583` (source-verified) | Normalize both handlers onto one `DISPOSAL_METHODS` vocabulary (map `renderer`→`render`); keep the shared completion seam | Both handler vocabularies clear one clock and stop fines | A disposed death still counted stale produces a deterministic fine and notice |
| DS-05 | Low | 7 | No persona-specific prompt-vs-late-vs-method counterfactual; committed lens 47 exists but is dated evidence | `docs/reference/scripted-year-baseline.json#lensCounterfactuals` (lens `47-deadstock-versus-cull-farmer`, seed 3, metric nav, delta 605000) (committed-artifact) | Publish a fixed-seed disposal-lens counterfactual with a reviewed floor | Prompt disposal shows a positive NAV delta over neglect | Neglected disposal shows compounding fines/disease and fails closed |

Severity tally: Medium 2, Low 2 (Critical 0, High 0).

## Now fixed / resolved in current source (historical)

- Prior DS-01 "only the care task clears `staleDisposalClock`": **resolved** — `chooseDisposalMethod` calls `recordDisposalCareTask(paid, herdId, clock)` (`predation.ts:542`) and `pairedDisposalClear` pairs deaths to `dispose` ordinals (`care.ts:561`); both handlers write the shared duty. Residual vocabulary mismatch is DS-01 (Low).
- Prior DS-02 "no deadline/remaining-hours readout": **resolved** — `buildObservation` publishes a `disposal` slice with `deadlineHours`, `daysSinceDeath`, `disposed`, `enablingTool` (`observe.ts:1574-1584`, built `observe-views.ts:609-640`). No separate alert branch exists, but the readout is live.

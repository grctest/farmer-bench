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

# Findings and fixes — dead-stock and disposal farmer (current-source re-audit)

Source-only snapshot dated 2026-11-28. No test, probe, CLI or provider was run; proposed regressions are not executed. Every prior claim was re-derived from current source.

## Still open

| ID | Severity | Stage | Grounded finding | Current source (exact symbol) | Proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|
| DS-01 | Low (was High) | 3 | Two disposal handlers still use different method vocabularies (`renderer|compost` vs `render|compost|bury`); however both now record a `dispose` care duty that clears the compounding clock | `tools/registry/animal-care.ts:584-595`; `tools/registry/predation.ts:98-108`; `engine/predation.ts#chooseDisposalMethod:542`; `engine/care.ts#recordDisposalCareTask:583` (source-verified) | Normalize both handlers onto one `DISPOSAL_METHODS` vocabulary (map `renderer`→`render`); keep the shared completion seam | A predation `dispose` and a care `dispose` both clear the clock and stop fines | A disposed death still counted stale produces a deterministic fine and notice |
| DS-03 | Medium | 2,4 | Compounding is gated on `rulesetId==='realism_v1'` or a hidden `enableDisposalCompounding` seam; `standard` keeps only the flat 15k fine and is a no-op | `engine/livestock-husbandry.ts#advanceDisposalCompounding:1490-1500`; Night caller `engine/finance/lifecycle-night.ts#disposalCompoundingNight:47` → `engine/finance-system.ts:136` (source-verified) | Surface the active gate in the `disposal` observation slice and status so agents know which fine ladder applies | A realism_v1 run discloses compounding as active | A standard run discloses the flat-fine ladder and no compounding charge |
| DS-04 | Medium | 6 | Inspection sampling/fine has a live caller only in the automation Night pass, with no agent-facing trigger or preview | `engine/waste-system.ts#wasteInspectionOutcome:687`, `#sampleWasteDutiesForInspection:622`; sole caller `engine/automation.ts:320` (source-verified) | Add a read-only `inspect_waste` preview that runs `wasteInspectionOutcome` on cloned state and reports sampled duties/liability | A preview shows sampled duties and expected fine before committing | A clean farm's preview returns no missed duties and zero liability |
| DS-05 | Low | 7 | No persona-specific prompt-vs-late-vs-method counterfactual; committed `47-deadstock-versus-cull-farmer` lens exists but is dated evidence | `docs/reference/scripted-year-baseline.json#lensCounterfactuals` (lens 47, metric nav, seed 3); `README.md:3` (committed-artifact) | Publish a fixed-seed disposal-lens counterfactual with a reviewed floor | Prompt disposal shows a positive NAV delta over neglect | Neglected disposal shows compounding fines/disease and fails closed |

Severity tally: Medium 2, Low 2 (High 0 after downgrade).

## Now fixed / resolved in current source (historical)

- Prior DS-01 "only the care task clears `staleDisposalClock`": **resolved** — `chooseDisposalMethod` now calls `recordDisposalCareTask(paid,herdId,clock)` (`predation.ts:542`), and `pairedDisposalClear` pairs deaths with later `dispose` duties (`care.ts:561`); both handlers write the shared duty. The remaining vocabulary mismatch is cosmetic (DS-01 downgraded to Low).
- Prior DS-02 "no deadline/remaining-hours readout or due-soon alert": **resolved** — `observe.ts:1524-1532` publishes a `disposal` slice with `deadlineHours`, `daysSinceDeath`, `disposed`, `enablingTool`, built in `observe-views.ts:885-916` via `deadStockDeadlineHours(severity)` (source-verified). No separate alert branch exists, but the deadline readout is live.

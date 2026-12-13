# Findings and fixes

All findings are **source-verified** against current `src/farmbench`. Runtime behaviour **not re-probed**. Severity per the prompt rubric.

## F1 - Low - Lactation premium prices the first dairy herd, not the receiving herd

- Evidence: `src/farmbench/tools/livestock/registry-livestock.ts#buyLivestock` selects `targetHerd = state.livestock.find(herd => herd.speciesId === 'dairy_cow')`; `src/farmbench/engine/dairy-operations.ts#dairyReplacementValuation` reads herd-level `lactationDay`, `scc`, `mastitis`, `healthPct`, `daysSinceBirth`.
- Impact: with several dairy herds the premium may describe a different herd than the one being joined or replaced.
- Fix: resolve `targetHerd` from `replacesHerdId`, then `housingId`, then species.
- Positive regression: buying into herd B while herd A is dry prices off B.
- Negative regression: no dairy herd -> caller lactation keys are stripped and echoed (unchanged).

## F2 - Medium - Deadstock rejection names an unusable remedy

- Evidence: `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleEnablingTool` maps `DEADSTOCK_NOT_SALEABLE` to `manage_livestock action:depopulate`; `src/farmbench/engine/livestock-reportable.ts#depopulationPlan` refuses without an active reportable-disease standstill; `src/farmbench/engine/livestock-value.ts#removeHeadAndValue` retires only active individuals, so a partial depopulation leaves dead rows and the gate stays closed. The disposal remedy is `husbandry_task task=dispose` (`src/farmbench/tools/registry/animal-care.ts#animalCareToolEntries`).
- Impact: the agent is sent to a tool that is usually unavailable and does not clear the block.
- Fix: return `husbandry_task action:dispose` (or `manage_predation action:dispose` for a registered herd).
- Positive regression: after the named tool runs, the gate clears.
- Negative regression: depopulate without a reportable standstill still returns `VALIDATION_ERROR`.

## F3 - Low - No pre-trade quote for `cull_livestock`

- Evidence: the published cull quote comes from `src/farmbench/tools/livestock/registry-livestock.ts#cullQuoteForHerd` (labelled for `manage_livestock action:sell`), while `cull_livestock` settles with `src/farmbench/engine/livestock-breeding.ts#defaultCullPriceCentsPerHead` (no cull-class curve, procedure or welfare adjustment).
- Impact: the direct-cull outlet cannot be compared before acting.
- Fix: publish the direct-cull quote with an outlet label, or route both outlets through one quote.
- Positive regression: the quote shown equals the settlement for each outlet.
- Negative regression: caller price marks are still ignored.

## F4 - Low - Replacement pressure is advisory only

- Evidence: `src/farmbench/engine/livestock-genetics.ts#replacementTargetForHerd` is called only from `src/farmbench/tools/registry/foundation.ts` and `src/farmbench/tools/livestock/registry-livestock-depth.ts` read surfaces; no handler acts on `replacementDue`; no empty-stall cost exists.
- Impact: turnover timing is left entirely to the agent and empty stalls cost nothing.
- Fix: add a replacement opportunity/deadline to `buildObservation` that names `buy_livestock`, or price empty-stall time in the dairy tick.
- Positive regression: a herd below target shows an opportunity with an enabling tool.
- Negative regression: a full herd shows none.

## Prior-finding status

| Prior id | Claim | Current status |
| --- | --- | --- |
| DC-01 | Caller `lactating`/`lactationDay` buys a milker at heifer price | **Not reproducible at the current facade**: caller keys stripped/echoed, premium from persisted state via `dairyReplacementValuation`. Residual F1. |
| DC-02 | `replacementTargetForHerd` had no live caller | **Resolved** (two live read callers). Residual F4. |

# Gate 06 - Observable and actionable

**Verdict: Partial** (source-verified)

Notices and herd projections do disclose infection, prevalence and standstill, and the withdrawal countdown reaches `get_food_safety_status` and the herd detail. But several disease notices carry no registered `enablingTool`, an active disease quarantine is not projected as an alert, and the quarantine refusal points at a read-only status action (F-04-09).

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `get_observation`, `get_herd_status`, `get_food_safety_status`, `manage_livestock action=standstill_status` |
| Registration and availability predicate | Observe tools phase `'*'`; `get_herd_status` in the foundation read group with `herd_id`, `detail`, `cursor`, `limit`; livestock tools require the livestock domain |
| Handler | `src/farmbench/tools/registry/foundation.ts#foundationToolEntries`; `src/farmbench/tools/registry/w3-read-tools.ts#w3ReadToolEntries` (`get_food_safety_status`); `registry-livestock-followups.ts#standstillFollowup` |
| Engine mutation | None (read-only) |
| Scheduler/Night caller | `src/farmbench/engine/observe.ts#buildObservation` reads settled state; `src/farmbench/engine/observe-alerts.ts#herdDecisionProjection` |
| Persisted state | `HerdState.disease`, `treatments`, `milkHoldUntilTick`, `quarantineUntilDay`; `FarmState.healthEpisodes`; `InventoryLotState.lotHoldUntilTick` |
| Observation/alert | `HERD_INFECTION`, `HERD_PREVALENCE`, `MATERIAL_VECTOR_EXPOSURE`, `AVIAN_EVASION`, `STANDSTILL_ORDER`, `DISPOSAL_COMPOUND` notices; `biosecurity:standstill:<herd>` (arrival only); `herdDecisionProjection.standstill = { daysRemaining, quarantined }`, `withdrawal = { ticksRemaining, blocked }` |
| Recovery action | The alert's `enablingTool` should name vet/treat/quarantine/disposal; currently it names reads for most disease notices |
| Buyer/disposal gate | `livestockSaleGate` publishes the same code the observation shows |
| Ledger/NAV settlement | None (observation) |
| Exact source symbol | `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool`, `#NOTICE_TOOL_BY_CODE`, `#herdDecisionProjection`; `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleEnablingTool` |
| Evidence class | source-verified |

## Proof

- **Present and reachable**: a new infection raises a `HERD_INFECTION` notice in the same Night that writes the disease; a rising prevalence raises `HERD_PREVALENCE`; a contaminated feed stamps `MATERIAL_VECTOR_EXPOSURE`; an unreported HPAI move stamps `AVIAN_EVASION` plus `EVASION_SPREAD`. These are in `state.notices` and pass through the bounded notice slice.
- **Severity/ids/deadline**: notices carry herd id in the message and day/year stamps; `herdDecisionProjection.standstill` publishes `daysRemaining` for arrival only; disease `daysRemaining` is not in the projection. The apiary readout publishes hold countdowns.
- **Enabling tool gap**: `NOTICE_TOOL_BY_CODE` has no entry for the disease codes above, so `noticeEnablingTool` returns `undefined`. The sale gate's `QUARANTINE_BLOCK` maps to `manage_livestock action:standstill_status`, a read. The only biosecurity alert is for arrival standstill and points to `get_livestock_movements`.
- **Before sale or death**: the refusal is synchronous and observable, but the agent is not told the clearing action; `clinicalSick` can only be inferred from the `CLINICAL_SICK` refusal.
- No runtime prompt was built (no probe), so the rendered observation was not inspected.

## Gate-specific regressions

- Positive: infect a herd -> observation alert includes herd id, pathogen, days remaining and a resolvable mutating `enablingTool`.
- Negative: clean herd -> no disease alert; unknown notice codes still produce no phantom tool.

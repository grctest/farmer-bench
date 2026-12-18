# Findings and fixes — weed-tool ladder and resistance

All findings are **source-verified** against the current tree (no runtime
probe). Severity: Critical > High > Medium > Low. Exact file/symbol fixes and
both regression directions are given for every open finding.

## Open findings

| ID | Severity | Finding | Exact file/symbol fix | Positive regression | Negative regression |
|---|---|---|---|---|---|
| WR-01 | **Medium** | The published multi-season projection `pests.ts#projectResistanceTrajectory` (1294–1329) has no production caller; caller census finds only its definition in `src/` (tests at `tests/unit/engine/pests.test.ts:142–159`). No cross-season projection reaches settlement or an agent-visible readout, even though the current-season `agronomy.ts#fieldMoaResistance` path is live. The agent cannot compare a hypothetical multi-season same-mode path with live resistance. | Add a read-only `get_resistance_trajectory` entry in `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` (phase `'*'`, domain `observe`) whose handler calls `projectResistanceTrajectory({ initial: fieldMoaResistance(state.workOrders, fieldId), seasons: N, sameModeUsesPerSeason, underDosed, tankMixConflict })` with state-derived inputs, publishes the array under `basis: 'advisory-projection'`, `settlementInput: false`, and an `enablingTool: 'scout_field'`. Add its arg keys to `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` and register any new code in `tool-codes.ts`. Alternatively, if it is intentionally non-agent-facing, delete the helper and remove the doc claim in `lat.md/precision-agronomy.md` and `lat.md/crops.md` (doc change is out of scope for this audit). | An agent calls `get_resistance_trajectory` and receives a 3-season, labelled advisory projection whose `initial` equals the live `fieldMoaResistance`; no ledger/NAV change occurs. | Removing the `settlementInput: false` label, posting a ledger entry from the tool, or using a caller-supplied `initial` fails the walk-the-observation / anti-mint checks; a second season shows the same deterministic array from the same seed. |
| WR-05 | **Medium** | `RESISTANCE_LIMIT` (`tools/registry/field-work-resistance.ts:259–266`) and `WEED_RESISTANCE_LIMIT` (`tools/registry/observability.ts:459–470`) publish `enablingTool: 'scout_field'`. Scouting only re-reads state; it cannot reduce a built-up same-mode factor. Because `fieldMoaResistance` returns the **peak** across modes, rotating to a new MoA does not lower an existing 0.9 peak either. The real, documented recovery is completed mechanical weed passes (`MECHANICAL_RESISTANCE_RELIEF_PER_PASS = 0.1` each). The rejection is specific and non-destructive but its recovery hint stalls the agent. | Change the `data.enablingTool` on both codes to `start_work_order` (with an `operation: 'weed'` hint and `enablingTools: ['start_work_order','activate_work_order']`), and append to each `reason`: "rotate the mode of action and run a mechanical weed pass to erode the persisted factor." Keep `scout_field` only as a secondary `enablingTools` entry for the freshness prerequisite, not the primary recovery. Update the `weedRisk` alert detail in `observability.ts:461–469` and the `RESISTANCE_LIMIT` reason in `field-work-resistance.ts:265` consistently. | A blocked spray rejection names `start_work_order operation=weed` (and `activate_work_order`); the agent books a mechanical pass, and the factor falls by 0.1 at completion (`crop-operations.ts:692–704`), clearing the gate after enough passes. | Passing `enablingTool: 'scout_field'`, or a hint that asserts mode rotation clears an already-high peak, fails the enabling-tool integrity / recovery check; the rejection still writes no state and posts no charge. |
| WR-03 | **Low** | The resistance magnitudes behind `resistanceFactorAfterSpray` (trip 2, +0.15 under-dose, +0.05 tank-mix) and `RESISTANCE_ACCRUAL_PER_SAME_MODE_PASS = 0.06` are provisional (`estimate/low`), but the agent-facing readouts (`scout_field` `resistance`/`resistanceLimit`, `get_field_status` `weedRisk.resistance`, `observe-alerts.ts` `sprayResistance`) carry no `provisional`/`basis` tag, unlike the weed-seedbank projection which is labelled advisory. | Add `provisional: true`, `basis: 'estimate-low'` and a short `note` to the resistance objects returned by `src/farmbench/tools/registry/field-work-resistance.ts#sprayResistanceDecision` and by `src/farmbench/tools/registry/observability.ts#weedRiskView`, and to `sprayResistance` in `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection` (around 4031–4049). Use the existing `ADVISORY_PROJECTION_BASIS`/`ObservationBasis` vocabulary from `observe.ts`; do not change any settlement value. | Every published resistance magnitude carries a provisional/estimate-low basis and is distinguishable from persisted settlement truth; the walk-the-observation check still passes. | Removing `basis`/`provisional` from a resistance readout that is actually used by settlement, or promoting the provisional number to a calibrated quote, fails the disclosure check; no code path lets the label change cash or efficacy. |
| WR-04 | **Low** | `WEED_TOOL_ECONOMICS` publishes herbicide at 2,800¢/ac and `scout_field` publishes that cost-ordered ladder, but a chemical weed/spray pass does not charge 2,800: `agronomy.ts#weedCompletionCharges` uses `pests.ts#pestTreatmentChargeCents(profile, acres)` (waterhemp = 1,800¢/ac, `pests.ts:485`) plus the product inventory value in `applySprayWorkOrderCore`, and skips the treatment charge entirely when no weed profile resolves for the crop. The published chemical rung is advisory-only as a cash number, unlike the 800/1,400 mechanical rungs which are charged through `weedPassChargeCents`. | Either (a) route chemical weed passes through `weedPassChargeCents('herbicide', order.acres)` in `agronomy.ts#weedCompletionCharges` so the published ladder equals the cash charge, or (b) keep the profile-based price and change `field-work.ts:996–1008` to publish the resolved per-crop treatment cost (and label `herbicide` as an advisory aggregate). Add a catalog/observation note stating which path is authoritative; do not double-charge the inventory value and the treatment cost. | On a corn/soybean field the cash delta of a chemical weed pass equals the number the agent was shown (either 2,800¢/ac or the published profile rate), and a ledger posting carries exactly one charge per order id. | A caller-supplied price, or a path that charges both the profile treatment and the full 2,800 ladder number, fails the anti-mint / one-charge-per-order check; mechanical weeder/hoe charges remain 800/1,400. |

## Resolved since prior audit (do not re-report as open)

- **WR-02 (prior Low: no fixed-seed resistance economics lane).** Current source
  declares `v6-spray-resistance-care-farmer` plus `v6-weed-seedbank-care-farmer`
  and `v6-herbicide-carryover-care-farmer` in
  `src/farmbench/runner/lifecycle-drivers-environmental.ts:1794–1823`.
  They are explicitly `proxyLens` avoided-loss comparisons, so they establish
  relative careful-vs-control direction, not a settled resistance cash flow.
- **`resistanceFactorAfterSpray` has two live callers** (`agronomy.ts:669,720`
  and `spatial-nutrients-spray-health.ts:860`) and `RESISTANCE_LIMIT` is a
  registered tool code (`tool-codes.ts:295,778`). Confirmed source-verified.
- **Night writers for carryover/seedbank and boundary validation are live**
  (`agronomy.ts:1481,1493`; `invariants.ts:701–718`). Confirmed source-verified.
- **New/renamed symbols are present and wired:**
  `application-constraints.ts#carryoverPlantBackMet` → `field-work.ts:344`;
  `pests.ts#pestTreatmentChargeCents` → `agronomy.ts:826,835`;
  `application-constraints.ts#weedPassChargeCents` → `agronomy.ts:825`;
  `beneficials.ts#MIN_SUPPRESSION` → `beneficials.ts:298,378`;
  `tools/registry/field-work-resistance.ts` publishes `RESISTANCE_LIMIT`.
- **Stale premise "all resistance helpers advisory-only" is resolved:**
  `fieldMoaResistance` settles resistance from completed work orders and the
  spray gate consumes it. Do not re-report it.

## Not findings (documented design / scope guardrails per prompt §5)

- `projectWeedSeedbank` remains an advisory status reader (`weedRisk.advisory:
  true`) by design — WD-03; retained as advisory, not reported as a defect.
- `pestDailyGrowth` remains advisory/tests-only in the pest domain; outside
  this entity's weed-tool loop.
- The spatial zone path's binary streak proxy
  (`spatial-nutrients-spray-health.ts:862`) and `tankMixConflict: false` are a
  documented approximation of the scalar path, not a second settlement
  authority.
- The `weedResistance` mechanical stamp is optional and additive; absent seam
  prices as no mechanical resistance.

## Severity summary

| Severity | Open IDs | Count |
|---|---|---|
| Critical | — | 0 |
| High | — | 0 |
| Medium | WR-01, WR-05 | 2 |
| Low | WR-03, WR-04 | 2 |

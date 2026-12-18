# Findings and fixes — weed seedbank

Severity scale: Critical (core-loop blocker / state corruption / harness crash /
money mint), High (advertised capability dead, materially misleading,
economically exploitable, major compliance gap), Medium (partial mechanic, hidden
state, material agent friction), Low (localized schema/document/helper drift).
All findings are **source-verified**; none is runtime-probed.

| ID | Severity | Finding | Exact file/symbol fix | Positive regression | Negative regression |
|---|---|---|---|---|---|
| WS-01 | Medium | The "insufficient cash" failure mode has no specific rejection on the weed path. `src/farmbench/tools/registry/scheduler.ts#start_work_order` (order 10, domain `scheduler`, phase `M/A/E`) and `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` / `#activateCropWorkOrderCore` contain no `cashCents` affordability gate for `operation: 'weed'`. At completion `src/farmbench/engine/agronomy.ts#weedCompletionCharges` → `src/farmbench/engine/agronomy-charges.ts#settleAgronomyCharges` posts `weedPassChargeCents` unconditionally as `crop_protection`/`cash` and decrements `state.finance.cashCents` (`agronomy.ts#createAgronomySystem`, ~L2213–2237). A zero-cash farm can dispatch a weed pass; cash goes negative and recovery is only via the Night lending/covenant tail, not a specific, non-destructive rejection. | Add a state-derived preflight in `src/farmbench/tools/registry-work-orders.ts#createOperationWorkOrder` (and mirror in `#activateCropWorkOrderCore`): when `operation === 'weed'`, resolve the tool via `application-constraints.ts#weedToolForOrder` and compare `state.finance.cashCents` with `weedPassChargeCents(tool, acres)`; on shortfall return `INSUFFICIENT_FUNDS` with `data: { requiredCents, cashCents, enablingTool: 'take_loan' }` and return the **unchanged** state (no work order, no ledger). Keep `settleAgronomyCharges` as the single posting authority. | Seed `1`, cash `0`, crop stage `small`: `start_work_order(operation='weed', field_id=…, acres=…)` returns `INSUFFICIENT_FUNDS` with `requiredCents` and `enablingTool`, `state.workOrders` and ledger unchanged; after `take_loan`, the same call creates a queued order. | Same call with cash `>= requiredCents` creates exactly one proposal; completion posts exactly one `weed-pass-order:<id>` tagged charge and cash decreases once. Repeat completion does not re-post. | 
| WS-02 | Low | The `controlled: true` / `−0.18` branch of `advanceWeedSeedbank` has no live production caller. `src/farmbench/engine/soil.ts#advanceWeedSeedbank` L1277 only receives `controlled: true` from the advisory `soil.ts#projectWeedSeedbank` L1328. The live Night writer `src/farmbench/engine/agronomy.ts#createAgronomySystem` L1481–1492 always passes `controlled: false`; actual control settlement is `src/farmbench/engine/application-constraints.ts#mechanicalSeedbankAfter` via `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion` L1800/L1816 and `src/farmbench/engine/spatial-nutrients-spray-health.ts#applySprayToZones`. This is documentation/spec drift: `lat.md/crops.md` and the prompt list `−0.18` as a live dynamic. (Live growth is suppressed after a control pass via `agronomy.ts#weededRecently`, `WEED_CONTROL_FRESHNESS_DAYS = 21`, so control is not absent — just not through the stated branch.) | In `src/farmbench/engine/agronomy.ts#createAgronomySystem` at the `advanceWeedSeedbank` call site, remove the misleading literal `controlled: false` and add a source comment pointing at `crop-operations.ts#mechanicalSeedbankAfter` as the settlement control path; update `lat.md/crops.md` "Soil" paragraph to say the `−0.18` term is exercised only by the advisory projection. Do **not** add `controlled: true` to the Night writer — that would double-count control already applied at completion. | A completed weed pass on a `small` seedbank lowers `field.weedSeedbank` once through `mechanicalSeedbankAfter`, and the next 21 days of Night growth use the `escaped: false` rate. | An unweeded planted field grows at the escaped rate each Night tick; no Night tick applies an unattributed `−0.18` drop. |
| WS-03 | Low | No published fixed-seed weed-seedbank economics lane establishes profitability. A source-only persona lane exists — `src/farmbench/runner/lifecycle-drivers-environmental.ts#weedCareLens` / `V6_PERSONA_LENSES` (`v6-weed-seedbank-care-farmer`, L1795–1799) — but it prices a synthetic `CF-WEED-LOT` proxy, not settled seedbank value, and is deliberately absent from the committed 120-lens artifact (`lat.md/scoring.md`). No runtime 365-day weed year was performed this audit (operator forbids tests/provider). | Add a committed fixed-seed (seed `3` fallback per `runner/scenario-library.ts#LENS_COUNTERFACTUAL_FALLBACK_SEED`) careful-vs-control lane that drives a real `start_work_order(operation='weed')` → `activate_work_order` → Night settlement path and records the NAV/cash delta in `docs/reference/…`; keep the proxy lane labelled `advisoryOnly`. If runtime probing stays out of scope, record the economic result as `not verifiable` rather than profitable. | At seed `3`, the careful arm (scout + weeder on `small` weeds) shows a strictly positive NAV/cash delta over the neglect arm, with both terminal hashes recorded. | The control arm's seedbank grows past `WEED_STAGE_MEDIUM_MAX` and its yield/grade loss is priced through `soilMemoryYieldFactor`; the proxy lane alone never claims a settlement credit. |

## Resolved since prior audit (do not re-report as open)

All entries below are **source-verified** in the current tree and match the
prompt's "Current implementation notes (post-remediation)":

- **WD-03 / prior WS-01 drift:** `projectWeedSeedbank` is a live advisory reader
  on `get_field_status` (`tools/registry/observability.ts#weedRiskView` L484) and
  in `engine/observe-alerts.ts#weedManagementAlerts` L2531. It writes no seedbank
  and posts no settlement; `validity/authority-map.ts` classifies it
  `advisory-with-caller` (L96–102). It is not a dead helper.
- **`advanceWeedSeedbank` Night writer:** present at
  `engine/agronomy.ts#createAgronomySystem` L1481 and persisted at L1571; the
  value is clamped 0..1 by `engine/state/invariants.ts#assertFieldChemicalState`
  (L701–719), invoked by `assertStateInvariants` (L189) on every `runTick`
  (`engine/tick.ts#runTick` L117).
- **`resistanceFactorAfterSpray` production callers:** two in
  `engine/agronomy.ts#fieldMoaResistance` (L669, L720) and one in
  `engine/spatial-nutrients-spray-health.ts#applySprayToZones` (L860); resistance
  gates spraying. `pests.ts` L1320 is a further caller.
- **Prior "no fixed-seed weed lane":** partially resolved — `V6_PERSONA_LENSES`
  now contains a weed seedbank care lane (`weedCareLens`), though it is a priced
  proxy and not a settlement lane (hence WS-03 at Low severity, not High).
- **Prior stage-4 economics:** `weedPassChargeCents` and `weedChargeOrderTag`
  are live and deduped; no re-report of a "dead cost helper".

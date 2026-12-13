# Findings and fixes - cow farmer

All findings are **source-verified** against the current tree. No dispatcher probe was run
(runtime not re-probed); the fixed evidence setup would be seed `1`, current ruleset,
herd detail, "standard diversified farm", 365 days.

Severity scale: Critical (core-loop blocker / state corruption / harness crash / money
mint), High (advertised capability dead, materially misleading, economically exploitable,
major compliance gap), Medium (partial mechanic, hidden state, material agent friction),
Low (localized schema/document/helper drift).

## F-COW-01 - Milk sale price level ignores the calibrated Class III base (2.27x divergence)

- **Severity:** High (calibrated economics not consumed by the live sale path)
- **Location:** `src/farmbench/engine/dairy-operations.ts:1226-1229`
  (`MILK_CLASS_III_BASE_CENTS_PER_CWT`), `:1232-1277` (`milkSettlementMultiplier`),
  `src/farmbench/engine/calibrated-livestock.ts:210-227` (`CALIBRATED_DAIRY`),
  `src/farmbench/catalog/data/products/livestock.json:67-73` (milk 42c/lb),
  `src/farmbench/tools/livestock/registry-livestock-sales.ts:640-700` (sale base),
  `:1207-1235` (milk pricing at sale).
- **Why it matters:** the calibrated Class III price (1,750-1,950c/cwt) is used only as
  the denominator that turns fat/protein/SCC adjustments into multipliers. The payable
  price is the catalog 42c/lb = 4,200c/cwt, 2.27x the calibration. Milk revenue is
  therefore overpriced against the project's own calibration and the two authorities are
  never reconciled. Any profitability conclusion from the catalog price is inflated.
- **Fix:** choose one authority - price milk from `CALIBRATED_DAIRY.classIiiBaseCentsPerCwt`
  plus component premiums (and update the catalog), or document that 42c/lb is an
  all-milk farm-gate price and remove the Class III level from the calibration table.
- **Regression scenarios:**
  - Positive: a reference-component lot settles at the calibrated Class III base plus the
    documented premiums.
  - Negative: a caller fat/protein/SCC/grade cannot change the settlement, and the two
    price authorities cannot disagree in a published readout.

## F-COW-02 - The dry-off alert fires 60 days late

- **Severity:** Medium (misleading deadline)
- **Location:** `src/farmbench/engine/observe-alerts.ts:1761-1768`
  (`shouldDryOff(herd.lactationDay)`), `src/farmbench/engine/dairy-operations.ts:1143-1148`
  (default `dryPeriodDays = 0`), `src/farmbench/engine/calibrated-livestock.ts:318-327`
  (actual dry day 245), `src/farmbench/engine/livestock-breeding.ts:275-281`.
- **Why it matters:** actual dry-off is applied at 305 - 60 = 245 days, but the alert (and
  its "call manage_livestock to dry off" enabling tool) only fires at 305, when the cow has
  already been dry for 60 days. An agent scheduling on the alert is two months late.
- **Fix:** call `shouldDryOff(herd.lactationDay, CALIBRATED_DAIRY.dryPeriodDays)` (or
  `dairyDryOffDue`), and add a separate "dry-off overdue" alert. Remove the `= 0` default.
- **Regression scenarios:**
  - Positive: a cow at 240 days in milk alerts a dry-off in 5 days; at 245 the herd is dry.
  - Negative: a cow at 200 days in milk gets no dry-off alert.

## F-COW-03 - Synthetic-NMP nutrient thresholds are not enforced

- **Severity:** Medium (deliberate, disclosed compliance gap)
- **Location:** `src/farmbench/engine/manure-management.ts:82-86`, `:457-460`;
  `src/farmbench/tools/registry/compliance.ts:778-800`.
- **Why it matters:** the MMP lens reports cadence and fees but no nutrient threshold is enforced; the status publishes `syntheticNThresholdEnforcement: 'disabled'`. The code's rationale (no statutory N threshold) is a deliberate decision, so this is not hidden, but it leaves over-application policed only by runoff/setback violations. The prompt's prior audit kept the enforcement half open (COW-04).
- **Fix:** either derive and enforce thresholds from MMP records, or record the decision in the benchmark documentation and drop it from the readiness checklist.
- **Regression scenarios:**
  - Positive (if enforced): applying beyond the NMP threshold posts a penalty and an alert.
  - Negative: the status readout must not claim enforcement while it is disabled.

## F-COW-04 - Dead dairy helpers: `lactationCurveFraction` and `dairyBootstrapPath`

- **Severity:** Low (localized dead capability)
- **Location:** `src/farmbench/engine/dairy-operations.ts:145-154`,
  `:75-130`.
- **Why it matters:** both are exported with no caller in `src/` or tests (grep). The live lactation curve is Wood's in `calibrated-livestock.ts`, so a second curve exists only as dead code and can drift from the live one.
- **Fix:** remove them or wire them into the documented readout.

## Summary

| ID | Severity | Class |
| --- | --- | --- |
| F-COW-01 | High | milk price authority divergence |
| F-COW-02 | Medium | dry-off alert late |
| F-COW-03 | Medium | NMP threshold enforcement disabled |
| F-COW-04 | Low | dead dairy helpers |

Counts: Critical 0 · High 1 · Medium 2 · Low 1.

## Technical vs economic result

- **Technical support:** cattle acquisition, breeding/calving, feeding/reserves, milk production/cold chain, manure application/storage and the shared sale gates are real, persisted and Night-wired. The defects are a late dry-off readout, a split milk price authority, a deliberate compliance gap and two dead helpers.
- **Economic viability:** the catalog constants imply a strongly positive dairy margin, but the milk price is 2.27x its calibration and no fixed-seed cattle-only run exists. Persona profitability is **unproven** (prior COW-01 remains open).

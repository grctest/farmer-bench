# Findings and fixes - waste duty

Fixed setup for any future runtime evidence: seed **42**, `realism_v1`, standard diversified farm, 365 days. Runtime was **not re-probed**.

## WD-01 - Pollution-rider cap is never consumed

- **Severity: High**
- **Evidence class: source-verified**
- **Where:** `src/farmbench/engine/waste-system.ts#pollutionLiabilityCents:902-916`, `#pollutionRiderFor:936-947`, `#activatePollutionRider:919-933`; the Night spill loop `:519-585`; the activation tool `src/farmbench/tools/registry/operations.ts:857+` (premium posted once).
- **Why it matters:** The rider persists only `{active, capCents}`. Every liability computation subtracts the full cap again (`max(0, penalty - cap)`), with `alreadyPostedCents: 0`, so one rider absorbs up to its cap on every spill and every crop year forever. A 100,000c cap bought for a 10,000c premium can erase 100,000c of penalty on each of many spills - unbounded total cover for one premium.
- **Exact fix:** Persist `remainingCapCents` (or `consumedCents`) on the rider, decrement it by the amount actually absorbed in `wasteNightLiabilityAccrualCents`/the Night posting, and pass the previously consumed amount through `alreadyPostedCents`. Stop absorbing when the remaining cap reaches zero, and re-quote/renew through a priced path if desired.
- **Positive regression:** Two reportable spills of 60,000c each with a 100,000c rider absorb 60,000 then 40,000, and the second posts 20,000c of liability.
- **Negative regression:** With no rider, each spill posts its full capped liability as today.

## WD-02 - Dead-stock severity is hardcoded in the Night inspection

- **Severity: Medium**
- **Evidence class: source-verified**
- **Where:** `src/farmbench/engine/waste-system.ts:662` (`deadStockDeadlineHours(0.5)`), against `#deadStockConditionSeverity:341-356` used at `src/farmbench/engine/livestock-husbandry.ts:1502`, `1581`.
- **Why it matters:** The published window is 24-72 h depending on carcass condition. The Night waste check always assumes the 48 h midpoint, so a severely diseased carcass with a 72 h window is flagged 24 h early and a healthy one with 24 h is flagged late. Two authorities disagree on the same deadline.
- **Exact fix:** Derive severity per herd with `deadStockConditionSeverity({healthPct, diseaseSeverity})` inside the `deadStockOverdue` loop and compare against `deadStockDeadlineHours(severity)`, reusing the husbandry authority.
- **Positive regression:** A herd with 20% health gets the 72 h window in both the waste check and the husbandry status.
- **Negative regression:** A healthy herd keeps the 24 h window.

## WD-03 - Land return has no spreader capacity, machinery, labour or cost

- **Severity: Medium**
- **Evidence class: source-verified**
- **Where:** `src/farmbench/tools/registry/manure.ts:840-852` (the entry admits at `:849`); `applyManure` has no machine or capacity gate.
- **Why it matters:** The brief's "insufficient spreader capacity" failure cannot occur: manure moves from storage to fields instantly and free, so the storage side is constrained while the land-return side is not.
- **Exact fix:** Bind a capable spreader and book machine hours plus a per-load cost (or an operation work order), refusing with `NO_CAPABLE_EQUIPMENT` and `enablingTool: buy_machine` when none is available.
- **Positive regression:** With no spreader, the application is refused and field/storage are unchanged; with one, hours and cost post once.
- **Negative regression:** Nutrient math and setback/winter gates are unchanged for identical inputs.

## WD-04 - One waste liability, two settlement authorities

- **Severity: Medium**
- **Evidence class: source-verified**
- **Where:** `src/farmbench/engine/waste-system.ts:533-555`, `602-619` (direct `postLedgerEntry` on `fines`/`cash`), `src/farmbench/engine/automation.ts:455-472` (`payOrAccrue`).
- **Why it matters:** The Night pass can drive cash negative with no payable fallback, while the automation inspection books the same class of liability through `payOrAccrue` (cash first, remainder to `accounts_payable`). The same liability settles differently depending on which path ran, and the direct path can breach the cash invariant.
- **Exact fix:** Route every waste fine through `payOrAccrue` (or through one shared `settleWasteLiability` helper) so cash floors at zero and the remainder becomes a payable exactly once.
- **Positive regression:** With zero cash, a 50,000c spill penalty posts 0 cash and a 50,000c payable, and cash is not negative.
- **Negative regression:** With sufficient cash, the penalty debits cash in full as today.

## WD-05 - `record_spill` description is stale

- **Severity: Low**
- **Evidence class: source-verified**
- **Where:** `src/farmbench/tools/registry/operations.ts:252` ("Reporting thresholds and penalties are unconfigured."), against `src/farmbench/engine/waste-system.ts:252-263` (`spillReportStatus`) and `:519-585` (penalty posting).
- **Why it matters:** The provider-facing description tells an agent that nothing will be enforced, when the Night pass does resolve reportability and charge liability. That can lead an agent to ignore a spill.
- **Exact fix:** Rewrite the description to publish the 1-unit report threshold, the 24 h containment window, the 500c/unit base penalty and the per-tick cap, and the enabling tools `contain_spill`/`file_report`.
- **Positive regression:** The description names the live threshold and penalty.
- **Negative regression:** The `unconfigured` marker remains only on the stored record for the invariant hub, not in the description.

## WD-06 - Regulation references are provisional strings

- **Severity: Low**
- **Evidence class: source-verified**
- **Where:** `src/farmbench/engine/waste-system.ts#WASTE_DUTY_REGULATIONS:787-839`, comment `:780-786`.
- **Why it matters:** Each duty maps to a hand-written domain string rather than a shipped regulation record, so an agent cannot trace a duty to catalog authority and a future catalog id would have to be added by hand.
- **Exact fix:** Add a regulations catalog table and reference it by id from `WASTE_DUTY_REGULATIONS`, keeping the strings as fallback until the catalog lands.
- **Positive regression:** A duty resolves to a catalog regulation id with a citation.
- **Negative regression:** Unknown duty still throws `RangeError`.

## WD-07 - Economics not evidenced

- **Severity: Low**
- **Evidence class: source-verified for provenance; needs-runtime for the economic claim**
- **Where:** provisional `DUTY_COST_CENTS` and penalty constants (`waste-system.ts:109-121`); no fixed-seed season.
- **Why it matters:** Compliance cost versus nutrient value cannot be established from source.
- **Exact fix:** Run a fixed-seed 365-day season and record duties, fines, rider premium and nutrient value returned; repeat one season.
- **Positive regression:** The season reconciles and the cost is attributable.
- **Negative regression:** A high-spill seed shows a higher cost without a harness fault.

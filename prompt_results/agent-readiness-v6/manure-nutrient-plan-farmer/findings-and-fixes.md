# Findings and fixes - manure and nutrient plan

Fixed setup: seed `42`, ruleset `realism_v1`, opening scenario "standard diversified farm", horizon 365 days. Runtime **not re-probed**; all findings are **source-verified** unless labeled.

**Counts: Critical 0, High 0, Medium 5, Low 2.**

MF-01 and MF-03 are preserved from the prior run and re-verified. MF-04, MF-06 and MF-07 are resolved in current source and not re-listed.

---

## MF-01 (Medium, prior) - The status cadence readout disagrees with Night enforcement

- Evidence class: source-verified.
- Where: `src/farmbench/engine/manure-management.ts#mmpCadenceStatus` (`160-188`) and `#manureManagementStatus` (`264,268-272`) with `mmpCadenceWindow(..., 0, ...)`, versus `src/farmbench/engine/compliance.ts#sweepMmpDeadlines` (`638`) with `MMP_ANNUAL_UPDATE_GRACE_DAYS` (30, `563`).
- Why: `get_mmp_status` reports a year as due/overdue from the anniversary day itself, while the Night penalty is only posted 30 days after it. An agent reading the status believes it is already late when it has a month of grace, or sees "due" arrears that cannot yet be penalized; the two authorities for the same due date differ.
- Fix: pass `MMP_ANNUAL_UPDATE_GRACE_DAYS` into the status-side `mmpCadenceWindow` (and `manureManagementAnnualFeeDueYears`), or publish both `dueYears` and `overdueYears` explicitly and label which one is enforced.
- Positive regression: on the anniversary day the status reports due but not overdue, matching the Night.
- Negative regression: 31 days after the anniversary both report overdue and a penalty year.

## MF-03 (Medium, prior) - The generic filing penalty trusts a caller `daysLate`

- Evidence class: source-verified.
- Where: `src/farmbench/tools/registry/compliance.ts:630-655`.
- Why: the daily rate and cap now come from the requirement (improved since the prior run), but `daysLate` is read from the caller (`numberArg(input,'daysLate',0)`), so an agent filing after the due day can claim 0 and post no penalty. The `filed:` marker records today's day, so the lateness is derivable from state.
- Fix: derive `daysLate` from the requirement's due day and the persisted filing history (as the MMP path does), and echo `daysLate` as an ignored argument.
- Positive regression: filing 10 days after the due day posts the requirement's 10-day penalty regardless of the caller's `daysLate: 0`.
- Negative regression: an on-time filing posts zero.

## MF-08 (Medium) - `apply_manure` records `storageDrawn: true` without verifying the storage draw

- Evidence class: source-verified.
- Where: `src/farmbench/tools/registry/manure.ts:715-723,682`; `src/farmbench/engine/manure-storage.ts#drawManureFromStorage` (`471-505`), `#advanceManureStorageNight` (`565-570`).
- Why: the handler debits the herd pool, then calls `drawManureFromStorage`, which silently clamps to what the facilities hold and returns the state unchanged when empty. The record is still stamped `storageDrawn: true`, and the Night drawdown explicitly skips `storageDrawn` records (`appliedTodayKg:541-554`), so the storage level and the record can never be reconciled: mass is applied to the field while storage keeps it (or storage is short and nobody notices).
- Fix: read the drawn kg back (have `drawManureFromStorage` return `{state, drawnKg}`), require it to equal the applied kg (or record the actual drawn amount and let the Night pass settle the remainder), and set `storageDrawn` from that result rather than by assumption.
- Positive regression: an application with storage short by 100 kg records the actual draw and the Night pass settles the remaining 100 kg.
- Negative regression: a fully backed application records `storageDrawn: true` and the Night drawdown stays zero.

## MF-09 (Medium) - Winter, setback and incorporation rules are computed but never refuse an application

- Evidence class: source-verified.
- Where: `src/farmbench/tools/registry/manure.ts:450-517,539-615`; `src/farmbench/engine/manure-application.ts#manureWinterSpreadAssessment` (`205-...`), `#manureSetbackCheck` (`646-...`).
- Why: the calibrated winter rule returns `prohibited: true` outside a recorded DNR variance, and the setback/incorporation checks return breaches, but the handler always proceeds: it halves efficacy and records a `manure_window`/`manure_runoff` violation. The variance authority (`manureVarianceActive`) is only used to label the assessment; the actual act is never blocked. The prompt records this as deliberate free will, but a "prohibited" verdict with an efficacy-only consequence is a major compliance gap for the persona whose whole edge is compliance.
- Fix: either enforce `prohibited` with a specific refusal code (e.g. `WINTER_APPLICATION_PROHIBITED`) unless the persisted variance or emergency condition applies, or publish a clear statement that the rule is advisory and price the inspection-lottery penalty so the choice is economic.
- Positive regression: a snow-covered liquid application above 500 AU without a variance is refused and records nothing.
- Negative regression: with a persisted `emergency_dnr_variance` for the year it proceeds and the efficacy cut is lifted.

## MF-10 (Medium) - Construction review is triggered by the frozen filed capacity, not live animal units

- Evidence class: source-verified.
- Where: `src/farmbench/engine/compliance.ts:647-649,708-710`.
- Why: the sweep reads `plan.filings[last].animalUnitCapacity`, stamped when the plan was filed. A herd or storage expansion after filing can push effective AU past the 1,000-AU construction-permit threshold without any review being required or penalized; conversely a shrinkage keeps demanding review. `manureManagementStatus` already computes the live `effectiveAnimalUnits`.
- Fix: persist the current effective AU into the plan at each Night (or pass the catalog-derived status into the sweep) and use that for the permit-review trigger and the quoted fee.
- Positive regression: after the herd grows past 1,000 AU post-filing, the review becomes required and the overdue penalty path applies.
- Negative regression: below the threshold no review is demanded even if the filed capacity was once high.

## MF-11 (Low) - `apply_manure` declares phase `*` while Night refuses it

- Evidence class: source-verified.
- Where: `src/farmbench/tools/registry/manure.ts:844-850` versus `src/farmbench/runner/dispatcher.ts:1164-1184`.
- Why: the entry declares `*`, but the dispatcher refuses non-read mutations in the non-interactive Night phase, so the effective phase is M/A/E. A schema reader believes night application is possible.
- Fix: declare `M/A/E` (or mark the tool read-only in the night variant, which it is not).
- Positive regression: `exportToolSchemas()` phase equals the phases the dispatcher accepts.
- Negative regression: morning/afternoon/evening calls still work.

## MF-12 (Low) - MMP filing decrements the `finance` cash field instead of reading the ledger

- Evidence class: source-verified.
- Where: `src/farmbench/tools/registry/compliance.ts:248-251`.
- Why: every other settlement path resets `finance.cashCents` from `accountBalanceCents(ledger,'cash')`; this one subtracts the fee from the stored field. If the field and ledger ever diverge (a loaded save, another path), the error persists.
- Fix: set `cashCents: accountBalanceCents(ledger, 'cash')`.
- Positive regression: after filing, `finance.cashCents` equals the ledger cash balance.
- Negative regression: a normal filing still debits exactly the fee.

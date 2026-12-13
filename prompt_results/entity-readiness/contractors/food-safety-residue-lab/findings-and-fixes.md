# Food-safety residue lab - findings and fixes

Severity: Critical / High / Medium / Low. All findings are source-verified; none is runtime-probed. Fixes are proposals; no source was modified.

## LAB-01 (High) - Honey residue block clears on a caller-supplied `verified: true`

Evidence:
- `src/farmbench/tools/registry/food-safety-residue-lab.ts#clear_honey_residue:305-357` passes `input['verified'] === true` straight to `clearApiaryResidueViolation`.
- `src/farmbench/engine/food-safety.ts#clearApiaryResidueViolation:1031-1051` treats `verified` as sufficient unless honey is still present (`disposed = honeyKg <= 0`); no persisted re-sample result is read.

Impact: any caller can clear a forced-treatment chemical-residue block by asserting `verified:true`, with no lab evidence. The block that is supposed to protect a contaminated honey sale is caller-controlled. This is the same class as the anti-forgery gates elsewhere in the file, which never trust caller labels.

Fix: require a persisted negative residue result for the colony's honey (e.g. `residueTestResult` on the honey lot with `passed === true`, or a stored re-sample record written by `run_residue_test`), and ignore the caller boolean except as a request flag. Keep disposal (`honeyKg <= 0`) as the other lawful cure.

Regression scenarios:
- Positive: residue violation with honey present and no persisted negative screen -> `clear_honey_residue` refuses.
- Negative: after a persisted passing re-sample (or full disposal) -> clears.

## LAB-02 (High) - Residue fine is skipped when cash is below the fine

Evidence:
- `registry/food-safety-residue-lab.ts:180-201`: the fine ledger entry posts only when `violationState.finance.cashCents >= fineCents`; otherwise `fineLedger` is null and no marker is written.
- The lot is already persisted as tested (`:146`), so a replay returns `alreadyTested` and never retries the fine (`:111-127`).

Impact: a farm with less than 30,000c cash avoids the published `RESIDUE_TEST_FINE_CENTS` entirely. The penalty is avoidable by keeping cash low, and the violation record is left with no priced consequence. Compare the certification fraud fine, which accrues the unpaid remainder to `accounts_payable` (`certifications.ts#settleCertificationFraudFines`).

Fix: post the fine with the same cash-then-payable split used by `settleCertificationFraudFines` (or `payOrAccrue` in the ledger), and mark the fine key posted whenever the liability is recorded.

Regression scenarios:
- Positive: positive screen with 1,000c cash -> 1,000c posted and 29,000c to `accounts_payable`, marker set.
- Negative: replay of the same lot -> no second fine.

## LAB-03 (High) - A failed residue lot has no lawful disposal or clearance path

Evidence:
- A positive result is persisted on the lot (`withPersistedResidueResults:355-373`) and `lotConsumptionBlock:882-904` blocks every outlet with `RESIDUE_HOLD_ACTIVE` / enablingTool `get_food_safety_status`.
- `disposeRefusedLot:701-762` checks only `lotGradeHoldQuarantineBlock`, which does not read `residueTestResult`; a residue-failed lot with a normal grade returns `LOT_NOT_REFUSED`.
- `disposeContaminatedEggs` is egg-contamination-only; `clearApiaryResidueViolation` is apiary-only.
- No other tool clears `residueTestResult` (grep).

Impact: the lot is permanently unsaleable, undisposable and still carried at full value in inventory/NAV. The agent has a named enabling tool (`get_food_safety_status`) that does not actually enable disposal. The prompt's stage-8 requirement of a defined disposal path is unmet for milk/meat/eggs.

Fix: extend the refused-lot authority to include a failed residue result (or add a lab-owned disposal for condemned lots) so the lot can be removed at the published disposal cost; expose the cure in `get_food_safety_status`.

Regression scenarios:
- Positive: positive milk screen -> disposal tool accepts the lot and posts `lotDisposalCostCents` once.
- Negative: a passing lot is not disposable through that path.

## LAB-04 (Medium) - `cancel_residue_test` cannot cancel anything

Evidence: `registry/food-safety-residue-lab.ts#cancelResidueTest:256-298` has no pending-request state; it returns `UNKNOWN_LOT` for an untested lot and `ALREADY_TESTED` for a tested one. `run_residue_test` is synchronous.

Impact: an advertised cancellation surface is a no-op; an agent trying to recover a mis-filed test gets no path. It is non-destructive, which is good, but the capability is not real.

Fix: either remove the tool or model a pending request (e.g. a scheduled lab item that can be cancelled before the result posts).

Regression scenarios:
- Positive: file a pending screen, cancel it, no fee/result.
- Negative: a completed screen cannot be cancelled.

## LAB-05 (Medium) - The persisted screen is per lot, not per (lot, test kind)

Evidence: `run_residue_test` reads `lot.residueTestResult` and returns early for any test kind (`:109-127`); the result carries no `testKind` field (`ResidueTestResult`, `food-safety.ts:166-172`).

Impact: after an antibiotic-screen, a later foreign-matter request returns the antibiotic result with `feeCents: 0` and no test. The agent is told it is `alreadyTested` for a screen it never ran.

Fix: key persistence by `(lotId, testKind)` (or store a map) and only short-circuit on the same kind.

Regression scenarios:
- Positive: antibiotic then foreign-matter -> two distinct results and fees.
- Negative: replay of the same kind -> no second fee.

## LAB-06 (Low) - Apiary honey block is colony-agnostic

Evidence: `food-safety.ts#apiarySaleBlocked:1008-1023` blocks honey when **any** colony has a residue violation or withdrawal, regardless of which colony produced the lot.

Impact: a clean honey lot is blocked by another colony's issue. Conservative and non-minting, but it can strand a legitimate sale.

Fix: where lot lineage identifies a source colony, scope the hold to that colony; keep the conservative fallback for untraceable lots.

Regression scenarios:
- Positive: lot from a clean colony sells while another colony is in withdrawal.
- Negative: lot from the affected colony stays blocked.

## LAB-07 (Low) - Residue failure is standing-neutral beyond the fine

Evidence: `recordViolation` (`engine/compliance.ts:1066-1100`) appends a compliance violation; the residue path writes no reputation or standing band.

Impact: the only consequence of a positive screen is the fine (when posted) and the sale block. That is honest, but it is worth flagging explicitly: a failed lab screen does not move any buyer band.

Fix: none required; if a standing effect is desired it must be a persisted band with a live caller, not a cosmetic notice.

Regression scenarios:
- Positive: a positive screen does not silently improve any band.
- Negative: if documented, a buyer band must move exactly once per event.

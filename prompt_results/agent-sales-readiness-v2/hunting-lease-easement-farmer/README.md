# 67 - The hunting-lease-easement farmer

Audit of the land-enterprise lens: annual conservation easements and hunting leases paying into named ledger accounts, removing acres from cropping, enforcing duty days and clawing back on early exit.

Evidence labels: **source-verified**, **committed-artifact**, **runtime-probed**, **historical**. No dispatcher probe was executed; claims are source-verified with `--seed 1` as the probe convention.

## Verdict

Works as a real enterprise: enrollment is a state mutation that posts to `gov_payments`/`other_income`, stamps `field.enterpriseUse`/`enrolledAcres`, creates a dated duty and a clawback path; acres are consumed by agronomy and zone helpers; duties and alerts reach the agent; a caller cannot set the per-acre rate. One High defect: enrollment pays the prorated annual amount up front while early termination claws back only 20%, and the field can be re-enrolled immediately after termination - a repeatable cash mint.

## Stage documents

| Stage | Document | Status |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | works |
| 2 Enrollment | [stage-2-enrollment.md](stage-2-enrollment.md) | works |
| 3 Acre removal | [stage-3-acre-removal.md](stage-3-acre-removal.md) | works (partial: quality-scaled) |
| 4 Termination | [stage-4-termination.md](stage-4-termination.md) | mint defect |
| 5 Outcome | [stage-5-outcome.md](stage-5-outcome.md) | works (with F67-1) |

Findings: [findings-and-fixes.md](findings-and-fixes.md)

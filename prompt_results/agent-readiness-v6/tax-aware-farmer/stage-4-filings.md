# Stage 4 — Filings — tax-aware farmer

**Stage verdict: Partially functional.**

Recorded persona parameters (not probed): fixed seed example `--seed 1`, ruleset `standard` (`realism_v1` differences noted separately), default opening scenario, 365-day horizon / 1,460 ticks.

Every row below is labelled **source-verified** or **committed-artifact**; runtime behavior is **not re-probed** in this audit.

## Evidence matrix

| Public tool / action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Scheduler / Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `pay_estimated_tax`, `file_tax_return` | amount/year, filing keys | financeTaxToolEntries:78,136 | day-300 window, once-per-crop-year guard, measured income, prepayment application/refund | `postUnderpaymentPenalty` and `taxAuditNight` at Night | filing state and violation codes observable | source-verified |

## Complete trace

Filing guards and prepayment/refund math are live, and underpayment penalties have a live Night path. The Night audit only compares filed income to measured income at a 70% threshold, so inflated deductions that `file_tax_return` detected are not assessed at Night (TAX-02).

## Findings raised in this stage

- **TAX-02 (Medium) — Night audit ignores deductions.**

# Regulator findings and fixes

Ranked Critical / High / Medium / Low. All evidence is source-verified.

## REG-01 - `regulatorStandingView.nextEnablingTool` is coarse and can name a read-only tool

- Severity: **Low**
- Evidence class: source-verified
- Exact location: `src/farmbench/engine/reputation.ts:478` (`regulatorStandingView`)
- Why it matters: `nextEnablingTool` is `'file_report'` whenever `openViolations > 0` and `'get_reputation'` otherwise. An already-inspected violation has no filing remedy, and `get_reputation` is a read tool, not an enabling action. This is agent friction, not a correctness bug.
- Re-verified: `src/farmbench/engine/reputation.ts:461-480` (source-verified). `openViolations` is `compliance.violations.length`, which includes entries already marked `inspected` (`src/farmbench/engine/finance/compliance-night.ts:105-115`), so the finding holds.
- Exact fix: derive the tool from the first uninspected violation kind (or its `COMPLIANCE_FILING_REQUIREMENTS` entry), and return `null`/`'get_compliance_status'` when nothing is actionable.
- Positive regression: with one uninspected violation of kind `acreage_report`, view returns `nextEnablingTool: 'file_report'` and the matching filing id.
- Negative regression: with an already-inspected violation, view does not claim `file_report` is required.

## REG-02 - `violations` counter increments on any negative delta

- Severity: **Low**
- Evidence class: source-verified
- Exact location: `src/farmbench/engine/reputation.ts:239` (`adjustReputation`)
- Why it matters: `violations: current.violations + (delta < 0 ? 1 : 0)` increments for defaults, neighbour complaints and any negative reason, so a counterparty's `violations` field is not a count of regulator violations. Reporting via `reputationReport` (`src/farmbench/engine/reputation.ts:430`) is therefore misleading.
- Re-verified: `src/farmbench/engine/reputation.ts:236-243` (source-verified). The same counter also increments on the processor key for a welfare penalty (`:404-417`) and on `neighbour:<id>` complaints (`:420-427`).
- Exact fix: increment `violations` only when `counterpartyId === COUNTERPARTY.regulator && reason.startsWith('violation:')`; keep `defaults` on the default path.
- Positive regression: a -12 regulator violation increments `regulator.violations` by exactly 1.
- Negative regression: a neighbour complaint (`neighbour:<id>`) does not increment that neighbour record's `violations`.

## REG-03 (Medium -> Low) - MMP late-update path bypasses the single violation writer

- Severity: **Low** (was Medium)
- Evidence class: source-verified
- Exact location: `src/farmbench/engine/compliance.ts:704` (`adjustReputation(next, COUNTERPARTY.regulator, -2, 'mmp annual update late')`)
- Why it matters: this direct `adjustReputation` does not write a `violationMarks` entry, so the one-hit-per-violation dedupe in `adjustReputation` (`src/farmbench/engine/reputation.ts:218`) cannot see it. If the same MMP condition is also swept by `sweepComplianceFilings`, the regulator can be charged twice on the same day, which is hidden state and a double economic hit.
- Correction (enhancement pass): the double-charge premise is not supported by current source. `sweepMmpDeadlines` is itself once-per-due-year via the `mmp_penalized:<year>` marker (`src/farmbench/engine/compliance.ts:651-652`), and the only `recordViolationReputation` callers use `COMPLIANCE_FILING_REQUIREMENTS` ids (`acreage_report`, `insurance_sales_closing`, `prevented_planting_notice`, `application_records`, `movement_records`, `property_tax_installment_1/2`, `lease_notice`) or `'inspection'` (`src/farmbench/engine/compliance.ts:444`, `:564`; `src/farmbench/engine/finance/compliance-night.ts:119`); none charges an MMP annual-update condition. Downgraded to Low as a consistency/observability issue (the hit is invisible to the marks seam), not a live double economic hit.
- Exact fix: route this path through `recordViolationReputation(next, 'mmp_annual_update', false)` (or add a mark) so the dedupe seam covers it.
- Positive regression: MMP late on day D applies exactly one regulator delta even when the filing sweep also fires.
- Negative regression: a distinct violation kind on the same day is still charged separately.

## Enhancement pass summary

- REG-01: Confirmed (Low) - `src/farmbench/engine/reputation.ts:461-480`.
- REG-02: Confirmed (Low) - `src/farmbench/engine/reputation.ts:236-243`.
- REG-03: Corrected (Medium -> Low) - the marks-seam bypass is real but the double-charge premise is unsupported (`src/farmbench/engine/compliance.ts:651-652`, callers at `:444`/`:564` and `src/farmbench/engine/finance/compliance-night.ts:119`).
- No new regulator-entity defect was established.

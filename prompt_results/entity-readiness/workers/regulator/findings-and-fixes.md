# Regulator findings and fixes

Ranked Critical / High / Medium / Low. All evidence is source-verified.

## REG-01 - `regulatorStandingView.nextEnablingTool` is coarse and can name a read-only tool

- Severity: **Low**
- Evidence class: source-verified
- Exact location: `src/farmbench/engine/reputation.ts:478` (`regulatorStandingView`)
- Why it matters: `nextEnablingTool` is `'file_report'` whenever `openViolations > 0` and `'get_reputation'` otherwise. An already-inspected violation has no filing remedy, and `get_reputation` is a read tool, not an enabling action. This is agent friction, not a correctness bug.
- Exact fix: derive the tool from the first uninspected violation kind (or its `COMPLIANCE_FILING_REQUIREMENTS` entry), and return `null`/`'get_compliance_status'` when nothing is actionable.
- Positive regression: with one uninspected violation of kind `acreage_report`, view returns `nextEnablingTool: 'file_report'` and the matching filing id.
- Negative regression: with an already-inspected violation, view does not claim `file_report` is required.

## REG-02 - `violations` counter increments on any negative delta

- Severity: **Low**
- Evidence class: source-verified
- Exact location: `src/farmbench/engine/reputation.ts:239` (`adjustReputation`)
- Why it matters: `violations: current.violations + (delta < 0 ? 1 : 0)` increments for defaults, neighbour complaints and any negative reason, so a counterparty's `violations` field is not a count of regulator violations. Reporting via `reputationReport` (`src/farmbench/engine/reputation.ts:430`) is therefore misleading.
- Exact fix: increment `violations` only when `counterpartyId === COUNTERPARTY.regulator && reason.startsWith('violation:')`; keep `defaults` on the default path.
- Positive regression: a -12 regulator violation increments `regulator.violations` by exactly 1.
- Negative regression: a neighbour complaint (`neighbour:<id>`) does not increment that neighbour record's `violations`.

## REG-03 - MMP late-update path bypasses the single violation writer

- Severity: **Medium**
- Evidence class: source-verified
- Exact location: `src/farmbench/engine/compliance.ts:704` (`adjustReputation(next, COUNTERPARTY.regulator, -2, 'mmp annual update late')`)
- Why it matters: this direct `adjustReputation` does not write a `violationMarks` entry, so the one-hit-per-violation dedupe in `adjustReputation` (`src/farmbench/engine/reputation.ts:218`) cannot see it. If the same MMP condition is also swept by `sweepComplianceFilings`, the regulator can be charged twice on the same day, which is hidden state and a double economic hit.
- Exact fix: route this path through `recordViolationReputation(next, 'mmp_annual_update', false)` (or add a mark) so the dedupe seam covers it.
- Positive regression: MMP late on day D applies exactly one regulator delta even when the filing sweep also fires.
- Negative regression: a distinct violation kind on the same day is still charged separately.

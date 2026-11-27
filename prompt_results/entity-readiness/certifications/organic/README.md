# Audit pack — organic certification (`organic`)

Source-only audit. No dispatcher probe, no `bun test`, no `bun run check`, no live model provider. Declared frame: `standard` ruleset, catalog opening from `buildStartingState` (one 40-acre field, 10,000,000c cash, base acres corn 20/soybean 16/winter_wheat 4, four phases, 365-day horizon); no seed evidence was used and no runtime success is claimed. Evidence classes: source-verified (current code), committed-artifact (dated catalog/data), runtime-probed (none here), historical (prior reports/CHANGELOG only).

## Overall verdict

**Not functional**.

## Technical support

Enrolment, fee posting, records, seeded audit and observation are live, but `certificationStatus` cannot reach `certified` inside 365 days, so the 18% premium is unreachable. Technical support for the in-year core loop is absent.

## Economic results

Source-derived arithmetic: a default 40-acre enrolment costs 120,000c and returns 0c premium in one run. No runtime profitability claim.

## Entity identity and terms

`organic` — USDA Organic, 18% premium, 3,000c/acre, 1 record/year, 25% audit, 3-year transition.

## Stage index

- [Stage 01 — Identity and catalog](stage-01-identity-catalog.md)
- [Stage 02 — Enrolment and eligibility](stage-02-enrolment-eligibility.md)
- [Stage 03 — Record and practice duties](stage-03-record-practice-duties.md)
- [Stage 04 — Sale or payment resolution](stage-04-sale-resolution.md)
- [Stage 05 — Live path versus advisory](stage-05-live-path-advisory.md)
- [Stage 06 — Observation and alerts](stage-06-observation-alerts.md)
- [Stage 07 — Failure modes and recovery](stage-07-failure-recovery.md)
- [Stage 08 — Profit, invariants and repeatability](stage-08-profit-invariants-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Findings summary

- **C-01** [High] — `organic` cannot become certified inside 365 days
- **C-03** [High] — `apply_certification` has no commodity/welfare/grazing/habitat gate
- **C-04** [High] — Certification evidence is caller-declared, not corroborated with completed work
- **C-05** [Medium] — Exported schemas omit handler aliases used by certification tools
- **C-06** [Medium] — Observation discloses status but not due dates, eligible crops or next enabling tool
- **C-07** [Medium] — Certification premium is not applied at every sale outlet
- **C-08** [Medium] — Night audit records `lastAuditPassed:true` before the seeded draw
- **C-09** [Low] — `reinstate_certification` response hard-codes certified status
- **C-10** [Low] — Premium is prorated against caller-supplied sale units and enrolled acres

## Trace convention

Every stage document carries an evidence matrix and the full trace: TOOL_REGISTRY → exported schema → `availableToolsForState` → handler → engine mutation → scheduler/Night → observation → ledger/NAV → `assertStateInvariants`. Helpers with no live caller are findings. No runtime success is claimed.

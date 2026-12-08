# Labour-compliance farmer audit

Persona: a paperwork-clean employer playing a full 365-day season through the public tool surface, whose edge is filings and protection (minimum-wage and guest-worker deadlines, PPE stock, zero employment penalties).

## Overall verdict

**Partially functional -> Partially functional** (unchanged by the enhancement pass).

- **Technical support:** the compliance loop exists in source: `file_labour_compliance` (`compliance.ts:866`), `buy_ppe` (`:897`), `get_labour_compliance_status` (`:927`), `get_safety_status` (`observe.ts:1447`), `get_upcoming_obligations` (`finance.ts:947`), `pay_payroll` (`labor-payroll.ts:19`), plus Night passes `advanceLabourComplianceNight` and `payrollPenaltyNight`. Two Medium defects (PPE quantity/hazard generality; an ordering-shadowed payroll filing penalty) and two Low defects remain.
- **Economic viability:** **not established.** Source-only audit; no fixed-seed 365-day run was authorized.

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime: **not re-probed.**

## Enhancement pass

Re-verified against current source: 4 original findings -> 4 confirmed, 0 corrected, 0 invalidated, 0 new. Verdict unchanged.

## Index

| Stage | Document | Result |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Functional (source-verified) |
| 2 Filings | [stage-2-filings.md](stage-2-filings.md) | Functional (source-verified) |
| 3 Follow-ups | [stage-3-follow-ups.md](stage-3-follow-ups.md) | Partially functional (F-83-2) |
| 4 PPE | [stage-4-ppe.md](stage-4-ppe.md) | Partially functional (F-83-1, F-83-3) |
| 5 Payroll | [stage-5-payroll.md](stage-5-payroll.md) | Functional (source-verified) |
| 6 Scope limits | [stage-6-scope-limits.md](stage-6-scope-limits.md) | Functional (source-verified) |
| 7 Profit and repeatability | [stage-7-profit-repeatability.md](stage-7-profit-repeatability.md) | Not verifiable (economic) |

Findings: [findings-and-fixes.md](findings-and-fixes.md) — 0 Critical, 0 High, 2 Medium, 2 Low.

Verification and limits: [verification.md](verification.md).

## Evidence labels

source-verified · committed-artifact · runtime-probed (none) · historical.

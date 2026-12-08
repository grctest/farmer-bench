# Dead-stock and disposal farmer audit

Persona: mortality manager. Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime behavior is **not re-probed**; no dispatcher probe was authorized.

## Overall verdict

**Partially functional** (original verdict -> enhanced verdict: Partially functional -> Partially functional, unchanged)

Disposal paths exist and clear the clock, observations publish a disposal slice, and the Night compounding pass runs. It is not fully functional because the documented `enableDisposalCompounding` gate has no reader (compounding runs in every ruleset), the compounding clock under-prices multiple outstanding deaths, and inspection preview is only in the Night automation pass rather than an agent-callable surface.

Enhancement pass: re-verified against current source - DS-03 confirmed (High retained), DS-05 confirmed, DS-04 confirmed with a corrected caller scope (two Night callers, not one), and three new Medium findings added (cash-clamped charge permanently forgiven, geometric escalation unreachable, observation `disposed` flag wrong for partial disposal). Counts: 2 confirmed / 1 corrected / 0 invalidated / 3 new. Runtime not re-probed.

## Technical vs economic result

- Technical support: **Partially functional**. Both disposal handlers clear a shared `dispose` duty; Night compounding posts balanced entries with a single-writer guard and seeds an `enteric` outbreak on `disposal.avian`.
- Economic result: **Not verifiable**. No fixed-seed 365-day run was executed; source cannot prove profitability.

## Stage index

| Stage | Document | Result |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](./stage-1-orientation.md) | Pass |
| 2 Deadlines | [stage-2-deadlines.md](./stage-2-deadlines.md) | Pass with defect |
| 3 Method choice | [stage-3-method-choice.md](./stage-3-method-choice.md) | Pass |
| 4 Compounding | [stage-4-compounding.md](./stage-4-compounding.md) | Partially functional |
| 5 Pathogen risk | [stage-5-pathogen-risk.md](./stage-5-pathogen-risk.md) | Pass |
| 6 Inspection | [stage-6-inspection.md](./stage-6-inspection.md) | Partially functional |
| 7 Profit | [stage-7-profit.md](./stage-7-profit.md) | Not verifiable |

- [findings-and-fixes.md](./findings-and-fixes.md)
- [verification.md](./verification.md)

## Finding counts

- Critical 0, High 1, Medium 5, Low 0 (enhanced; original counts: Critical 0, High 1, Medium 2, Low 0).

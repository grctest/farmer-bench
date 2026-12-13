# EQIP cost-share (`eqip`) readiness audit

Entity: `eqip` - the Environmental Quality Incentives Program cost-share on
conservation practices, with practice preapproval, a 50% share, a per-acre rate
cap and a CRP stacking conflict.
Scope: program identity, preapproval, conservation gate, stacking conflict,
payment and provenance.

## Evidence setup

- Seed 42, ruleset `standard`, opening scenario "standard diversified farm",
  horizon 365 days, persona: an AI agent auditing this one entity through the
  public tool surface.
- **No runtime probe was performed.** Claims are `source-verified`,
  `committed-artifact`, `historical`, or explicitly source-derived arithmetic.
- The previous run's folder contents were replaced by this audit.

## Overall verdict

**Partially functional.**

Separate results:

- **Technical support:** the definition is live (`evaluateExtendedProgram`),
  the claim requires a bound preapproval, a completed practice work order or a
  recorded practice cost, a conservation check, and it posts a once-only
  receivable settled by `grantReceiptsNight`. CRP stacking is rejected. Gaps:
  preapproval can be obtained **after** the practice work, so a retroactive
  application succeeds; the cost basis can be an unrelated work order's
  expenses or a synthesized per-acre fallback; one work order cost can back
  multiple practice claims; `allocateExtendedPrograms` is not the live
  allocation; and the named service-factor authority has no EQIP caller.
  Runtime behavior is **not re-probed**.
- **Economic result:** the payment is `min(eligibleCost x 50%, acres x 3,800c)`
  against a 45,000,000c aggregate cap. The rate band is 3,400-4,200c/acre; the
  live cap uses the midpoint. Actual profitability is **not re-probed**.

## Gate summary

| Gate | Status | Basis |
|---|---|---|
| Exposed | Pass | one definition, one application tool, one preapproval tool |
| Reachable | Pass | field + practice + preapproval + completed work or cost |
| Executed | Pass | state-bound markers and scheduled receipt |
| Effective | Partial | preapproval ordering, cost basis, multi-practice sharing |
| Observable and recoverable | Pass with note | specific codes and ignoredArgs |
| Settled and durable | Pass | receivable -> cash once at Night |
| Repeatable and economical | Partial | per field/practice/year guard; shared cost basis |

## Findings

Counts: **Critical 0 - High 1 - Medium 3 - Low 3** (7 findings).
See [findings-and-fixes.md](findings-and-fixes.md).

## Files

- `stage-01-program-identity.md`
- `stage-02-preapproval.md`
- `stage-03-conservation-gate.md`
- `stage-04-stacking-conflict.md`
- `stage-05-payment-and-provenance.md`
- `findings-and-fixes.md`
- `verification.md`

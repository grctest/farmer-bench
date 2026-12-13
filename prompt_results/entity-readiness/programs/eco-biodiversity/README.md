# Ecosystem program `eco-biodiversity` readiness audit

Entity: `eco-biodiversity` - the pollinator habitat program in
`src/farmbench/catalog/data/ecosystem-markets/programs.json`
(kind `biodiversity`, practice `habitat_strip`, eligible crops
corn/soybean/pumpkin/alfalfa, `remote_sensing` measurement, third-party
verification, 5-year catalog contract and permanence, 400c/acre registry fee,
2,200c/habitat-acre-year credit price).
Scope: catalog identity, eligibility, enrollment, evidence authority, payment,
permanence and stacking (including pollinator-friendly certification).

## Evidence setup

- Seed 42, ruleset `standard`, opening scenario "standard diversified farm",
  horizon 365 days, persona: an AI agent auditing this one entity through the
  public tool surface.
- **No runtime probe was performed.** Claims are `source-verified`,
  `committed-artifact`, `historical`, or explicitly source-derived arithmetic.
- The prompt's `lat.md/plan-prompts.md` does not exist in this tree; contracts
  were read from `lat.md/marketing-channels.md`,
  `lat.md/enterprise-economics.md`, `lat.md/compliance-trade.md` and
  `lat.md/scoring.md`.
- The previous run's folder contents were replaced by this audit.

## Overall verdict

**Partially functional.**

Separate results:

- **Technical support:** enrollment, log-bound verification, catalog-priced
  payment in `habitat-acre-year` units, Night settlement and permanence
  clawback are live. Gaps: remote-sensing evidence is advisory only (a missing
  imagery order costs 5% uncertainty, not a rejection); the in-season tool
  records a 1-year term instead of the 5-year catalog term and permanence; the
  acre-year stacking key is the enrollment year, so two same-field records from
  one earlier year can both be paid later; verification has no status gate;
  measurement uncertainty is caller-declared; programs are not enumerable; and
  the same habitat evidence can back both a pollinator-friendly certification
  and a biodiversity credit with no collision control. Runtime behavior is
  **not re-probed**.
- **Economic result:** 40 acres yield 40 habitat-acre-years = 88,000c at the
  catalog price against a 16,000c fee; the unit rate is flat and not tied to
  measured habitat quality. Actual profitability is **not re-probed**.

## Gate summary

| Gate | Status | Basis |
|---|---|---|
| Exposed | Pass | six ecosystem tools registered once; closed schemas |
| Reachable | Pass with hidden state | program id not enumerable |
| Executed | Pass | real handlers and Night hook |
| Effective | Partial | imagery advisory, term override, stacking key |
| Observable and recoverable | Partial | record/NAV/clawback visible; program terms not |
| Settled and durable | Pass with notes | ledger and NAV bucket |
| Repeatable and economical | Partial | per-year gate repeats; multi-year settlement beyond horizon |

## Findings

Counts: **Critical 0 - High 1 - Medium 7 - Low 4** (12 findings).
See [findings-and-fixes.md](findings-and-fixes.md).

## Files

- `stage-01-catalog-identity.md`
- `stage-02-eligibility.md`
- `stage-03-enrollment.md`
- `stage-04-evidence-authority.md`
- `stage-05-payment-permanence-stacking.md`
- `findings-and-fixes.md`
- `verification.md`

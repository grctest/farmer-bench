# Ecosystem program `eco-water-quality` readiness audit

Entity: `eco-water-quality` - the water-quality practice program in
`src/farmbench/catalog/data/ecosystem-markets/programs.json`
(kind `water_quality`, practice `nutrient_management`, eligible crops
corn/soybean/winter wheat/oats, `soil_test` measurement, registry verification,
3-year catalog contract, 3-year permanence, 250c/acre registry fee,
900c/lb-N-reduced credit price).
Scope: catalog identity, eligibility, enrollment, evidence authority, payment,
permanence and stacking.

## Evidence setup

- Seed 42, ruleset `standard`, opening scenario "standard diversified farm",
  horizon 365 days, persona: an AI agent auditing this one entity through the
  public tool surface.
- **No runtime probe was performed.** Claims are `source-verified`,
  `committed-artifact`, `historical`, or explicitly source-derived arithmetic.
- The prompt's `lat.md/plan-prompts.md` does not exist in this tree; contracts
  were read from `lat.md/marketing-channels.md`,
  `lat.md/environmental-systems.md`, `lat.md/enterprise-economics.md`,
  `lat.md/compliance-trade.md` and `lat.md/scoring.md`.
- The previous run's folder contents were replaced by this audit.

## Overall verdict

**Partially functional.**

Separate results:

- **Technical support:** the entity loop is live: enrollment through
  `enroll_ecosystem_market` / `enroll_ecosystem_market_season`, state-bound
  verification requiring a current-year soil test and a fertilize log entry,
  catalog-priced payment in `lb-N-reduced` units, and a permanence clawback on
  cancellation. Gaps: the in-season tool persists a 1-year term (not the
  catalog 3-year term) and therefore shrinks permanence to 1 year; the acre-year
  stacking key is the enrollment year, so two same-field records from one
  earlier year can both be paid in a later year; verification has no record
  status gate; measurement uncertainty is caller-declared; no tool enumerates
  programs; and the stacking gate the prompt names (`programStackingAllowed`)
  is not the gate the ecosystem path uses (`ecosystemStackingConflict`).
  Runtime behavior is **not re-probed**.
- **Economic result:** with 40 acres the water-quality rate yields
  `12 x 40 = 480` lb-N-reduced = 432,000c at the catalog price against a
  10,000c fee. The flat per-acre rate does not depend on measured N reduction,
  so this is a fixed payment, not an outcome payment. Actual profitability is
  **not re-probed**.

## Gate summary

| Gate | Status | Basis |
|---|---|---|
| Exposed | Pass | six ecosystem tools registered once; closed schemas |
| Reachable | Pass with hidden state | program id not enumerable; soil test needs 1-3 business days |
| Executed | Pass | real handlers and Night hook |
| Effective | Partial | term override, stacking key, caller uncertainty |
| Observable and recoverable | Partial | record/NAV/clawback visible; program terms not |
| Settled and durable | Pass with notes | ledger and NAV bucket |
| Repeatable and economical | Partial | per-year gate repeats; multi-year settlement beyond horizon |

## Findings

Counts: **Critical 0 - High 1 - Medium 5 - Low 4** (10 findings).
See [findings-and-fixes.md](findings-and-fixes.md).

## Files

- `stage-01-catalog-identity.md`
- `stage-02-eligibility.md`
- `stage-03-enrollment.md`
- `stage-04-evidence-authority.md`
- `stage-05-payment-permanence-stacking.md`
- `findings-and-fixes.md`
- `verification.md`

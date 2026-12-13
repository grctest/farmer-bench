# Ecosystem program `eco-carbon-cover` readiness audit

Entity: `eco-carbon-cover` - the cover-crop carbon program in
`src/farmbench/catalog/data/ecosystem-markets/programs.json`
(kind `carbon`, practice `cover_crop`, eligible crops corn/soybean/winter wheat,
5-year catalog contract, 10-year permanence, 350c/acre registry fee,
1,800c/tCO2e credit price).
Scope: catalog identity, enrollment, evidence authority, payment, clawback and
NAV.

## Evidence setup

- Seed 42, ruleset `standard`, opening scenario "standard diversified farm",
  horizon 365 days, persona: an AI agent auditing this one entity through the
  public tool surface.
- **No runtime probe was performed.** Claims are `source-verified`,
  `committed-artifact`, `historical`, or explicitly source-derived arithmetic.
- Two public enrollment tools exist for this entity:
  `enroll_ecosystem_market` (catalog term, `advanced-systems.ts:1917`) and
  `enroll_ecosystem_market_season` (one-season option, `programs.ts:1511`).
- The prompt cites `lat.md/plan-prompts.md` and
  `lat.md/entity-readiness-implementation.md`; neither file exists in this
  tree (`lat.md/` listing), so the relevant contracts were read from
  `lat.md/marketing-channels.md`, `lat.md/enterprise-economics.md`,
  `lat.md/information-programs.md` and `lat.md/scoring.md` instead.
- The previous run's folder contents were replaced by this audit.

## Overall verdict

**Partially functional.**

Separate results:

- **Technical support:** the entity loop is live: enrollment via two tools,
  state-backed verification (`verifyEcosystemCreditsFromState`), catalog-priced
  payment via `settle_ecosystem_credits` or the Night auto-settle hook, and a
  permanence clawback on cancellation. Real guards: practice/crop eligibility,
  field-bound operations-log evidence, one verification per record-year,
  duplicate/stacking checks on the season tool, record invariants. Gaps: the
  catalog-term enrollment tool has no duplicate, stacking or id guards; the
  verification path has no record-status gate; acre-year stacking is keyed to
  the enrollment year, so two same-field records from one earlier year can both
  be paid in a later year; measurement uncertainty is caller-declared; no tool
  enumerates programs or their terms. Runtime behavior is **not re-probed**.
- **Economic result:** with 40 acres, the carbon program yields
  `0.35 x 40 = 14` credits = 25,200c at the catalog price against a
  14,000c registry fee. Profitability of a full season is **not re-probed**;
  the double-payment path above is the material economic exposure.

## Gate summary

| Gate | Status | Basis |
|---|---|---|
| Exposed | Pass | six ecosystem tools registered once (four in `advanced-systems.ts`, two in `programs.ts`); closed schemas |
| Reachable | Pass with hidden state | programs are not enumerable; ids must be known |
| Executed | Pass | real handlers, real Night hook |
| Effective | Partial | caller-declared uncertainty, status gate absent, stacking key |
| Observable and recoverable | Partial | `get_ecosystem_markets` shows records, NAV and pending clawback; no program catalog terms |
| Settled and durable | Pass with notes | ledger postings and NAV bucket; manual settle stamps only a note |
| Repeatable and economical | Partial | per-year verification gate repeats; auto-settle is beyond a 365-day horizon |

## Findings

Counts: **Critical 0 - High 1 - Medium 4 - Low 4** (9 findings).
See [findings-and-fixes.md](findings-and-fixes.md).

## Files

- `stage-01-catalog-identity.md`
- `stage-02-enrollment.md`
- `stage-03-evidence-authority.md`
- `stage-04-payment.md`
- `stage-05-clawback-and-nav.md`
- `findings-and-fixes.md`
- `verification.md`

# `eco-carbon-cover` program entity audit

- Prompt: `prompts/plan-prompt/program-03-eco-carbon-cover.md`
- Evidence frame: seed 1, `standard` ruleset, default opening scenario, 365-day horizon. Source-only audit; no dispatcher probe authorized or run, so no claim is `runtime-probed`.
- Claims are `source-verified` against the current tree; prior audit text is `historical`.

## Overall verdict

**Partially functional** — enrollment, state-backed verification, one-keyed settlement, Night expiry and a clawback tool all exist, but duplicate record ids crash the next invariant sweep, a field-year can be paid through two records, and a cancelled record can be re-verified.

- Technical support: core loop is present, with one Critical state-corruption path and two High economic defects.
- Economic result: not established; the one-season contract is 1 acre × 0.35 tCO2e × 1,800c ≈ 630c gross against 350c/acre registry fee, and no fixed-seed run was executed.

## Stage index

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Catalog identity | Pass | [stage-1-catalog-identity.md](stage-1-catalog-identity.md) |
| 2 | Enrollment | Partial | [stage-2-enrollment.md](stage-2-enrollment.md) |
| 3 | Evidence authority | Partial | [stage-3-evidence-authority.md](stage-3-evidence-authority.md) |
| 4 | Payment | Partial | [stage-4-payment.md](stage-4-payment.md) |
| 5 | Clawback and NAV | Partial | [stage-5-clawback-and-nav.md](stage-5-clawback-and-nav.md) |

Findings: [findings-and-fixes.md](findings-and-fixes.md) · Verification record: [verification.md](verification.md)

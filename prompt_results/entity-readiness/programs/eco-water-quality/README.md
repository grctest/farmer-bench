# `eco-water-quality` program entity audit

- Prompt: `prompts/plan-prompt/program-04-eco-water-quality.md`
- Evidence frame: seed 1, `standard` ruleset, default opening scenario, 365-day horizon. Source-only; no dispatcher probe was authorized or run, so no claim is `runtime-probed`.
- Claims are `source-verified`; prior audit text is `historical`.

## Overall verdict

**Partially functional** — the catalog row, exact-practice eligibility, soil-test evidence gate, settlement and clawback exist, but the in-season enrollment tool shortens the 3-year contract to 1 year, the unrestricted enrollment tool omits duplicate/id guards, and one field-year can be paid through two records.

- Technical support: shared ecosystem machinery (see the `eco-carbon-cover` audit) plus the soil-test gate.
- Economic result: not established; 1 acre × 12 lb-N × 900c = 10,800c credit against a 250c/acre fee is a projection, not a run result.

## Stage index

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Catalog identity | Pass | [stage-1-catalog-identity.md](stage-1-catalog-identity.md) |
| 2 | Eligibility | Pass | [stage-2-eligibility.md](stage-2-eligibility.md) |
| 3 | Enrollment | Partial | [stage-3-enrollment.md](stage-3-enrollment.md) |
| 4 | Evidence authority | Partial | [stage-4-evidence-authority.md](stage-4-evidence-authority.md) |
| 5 | Payment, permanence and stacking | Partial | [stage-5-payment-permanence-and-stacking.md](stage-5-payment-permanence-and-stacking.md) |

Findings: [findings-and-fixes.md](findings-and-fixes.md) · Verification record: [verification.md](verification.md)

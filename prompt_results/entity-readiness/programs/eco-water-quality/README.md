# `eco-water-quality` program entity audit (re-run)

- Prompt: `prompts/plan-prompt/program-04-eco-water-quality.md`
- **Evidence frame (recorded, not executed):** seed `1`, ruleset `realism_v1` at `standard` difficulty, default opening scenario, 365-day horizon. No fixed-seed dispatcher probe was authorized or run; no claim below is `runtime-probed`. No `bun test`, full check chain or live model provider was used.
- **Evidence classes:** `source-verified` for all current findings; `historical` for prior-audit text retained only as a lead. Committed artifacts were not treated as proof of today's runtime behavior.

## Overall verdict

**Partially functional.**

- **Technical support:** mostly present. The catalog row loads and is the live authority; exact-practice/crop eligibility, the state-backed soil-test + filed-`fertilize` evidence gate, registry-fee enrollment, catalog-priced settlement, permanence clawback, CRP conflict and the field-year settlement once-key are all wired from public tool through engine mutation to ledger/NAV and the Night sweep. The breaks are concentrated in the in-season tool (permanence collapsed to one year) and in guard asymmetry between the two enrollment entry points.
- **Economic result:** not established by this source-only audit. The projection from published rates is `1 acre × 12 lb-N/acre-year × 900c = 10,800c` credit against a `250c/acre` registry fee (≈43× gross), reduced by measurement uncertainty and gated on a current-year filed soil test plus a filed agent `fertilize` action. This is arithmetic, not a run result.

## Stage index

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Catalog identity | Fully functional | [stage-1-catalog-identity.md](stage-1-catalog-identity.md) |
| 2 | Eligibility | Fully functional | [stage-2-eligibility.md](stage-2-eligibility.md) |
| 3 | Enrollment | Partially functional | [stage-3-enrollment.md](stage-3-enrollment.md) |
| 4 | Evidence authority | Partially functional (state-bound evidence passes; caller-controlled uncertainty fails the Effective gate) | [stage-4-evidence-authority.md](stage-4-evidence-authority.md) |
| 5 | Payment, permanence and stacking | Partially functional | [stage-5-payment-permanence-and-stacking.md](stage-5-payment-permanence-and-stacking.md) |

- Findings and exact fixes: [findings-and-fixes.md](findings-and-fixes.md) — 1 High, 3 Medium, 2 Low open; 4 items resolved since the prior audit.
- Method trace and limits: [verification.md](verification.md).

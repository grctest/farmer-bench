# `eco-carbon-cover` program entity audit (re-run)

- Prompt: `prompts/plan-prompt/program-03-eco-carbon-cover.md`
- Target folder: `prompt_results/entity-readiness/programs/eco-carbon-cover/` (this re-run overwrote the prior pack).
- Evidence frame (recorded, not executed): seed `3`, ruleset `realism_v1`/`standard` config, canonical `standard` opening scenario, 365-day / 1,460-tick horizon. Seed 3 is chosen so the audit does not lean on seed-1 or "generic reference" profitability. No dispatcher probe was authorized or run; no live model provider was invoked; no test command was run.
- Labels: **source-verified** for every current claim below; **historical** only where the prior report is cited. No **runtime-probed** or **committed-artifact** claim is made about today's behaviour. Committed JSON is read as current source data, not as proof of runtime behaviour.

## Overall verdict

**Partially functional.**

- **Technical support (source-verified):** the entity has real catalog terms, a state-derived eligibility gate, engine-allocated enrollment ids, a state-backed evidence path, a catalog-priced once-keyed payment, a Night expiry path, a clawback tool that posts a balanced ledger entry, and a NAV bucket. It is not fully functional because the generic enrollment outlet persists an unbounded caller uncertainty that fails the next invariant sweep (Critical EC-08); two enrollment outlets expose different gates; verification evidence is not bound to the enrolled field; the one-season contract collapses the catalog 10-year permanence obligation; caller uncertainty is otherwise trusted; NAV subtracts an already-paid fee; and the Night settlement window lies beyond a 365-day run.
- **Economic result (source-derived, not runtime-probed):** `eco-carbon-cover` pays 0.35 tCO2e/acre-year × 1,800 c/tCO2e = **630 c/acre-year gross**, minus a **350 c/acre** registry fee = **+280 c/acre-year net** at zero measurement uncertainty (about +248 c at the 5 % advisory floor). Published companion-cover seed profiles are 1,900–4,600 c/acre (`src/farmbench/engine/intercropping.ts#INTERCROP_PROFILES`), so the credit alone does not fund the cover practice. A profitable 365-day run was **not** established and is not claimed.

## Stage index

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Catalog identity | Pass (source-verified; no runtime probe) | [stage-1-catalog-identity.md](stage-1-catalog-identity.md) |
| 2 | Enrollment | Partial | [stage-2-enrollment.md](stage-2-enrollment.md) |
| 3 | Evidence authority | Partial | [stage-3-evidence-authority.md](stage-3-evidence-authority.md) |
| 4 | Payment | Partial | [stage-4-payment.md](stage-4-payment.md) |
| 5 | Clawback and NAV | Partial | [stage-5-clawback-and-nav.md](stage-5-clawback-and-nav.md) |

Findings: [findings-and-fixes.md](findings-and-fixes.md) · Method and limits: [verification.md](verification.md)

## Findings by severity

| Severity | Count | IDs |
|---|---|---|
| Critical | 1 | EC-08 |
| High | 3 | EC-01, EC-02, EC-03 |
| Medium | 3 | EC-04, EC-05, EC-06 |
| Low | 1 | EC-07 |

The prior duplicate-record-id invariant crash and the cash-level double-payment impossibility are closed by engine-allocated ids and a field-year ledger once key (see "Resolved since prior audit" in [findings-and-fixes.md](findings-and-fixes.md)). A **different** invariant-crash path remains open: EC-08, an out-of-range `measurementUncertaintyPct` persisted by the generic enrollment tool.

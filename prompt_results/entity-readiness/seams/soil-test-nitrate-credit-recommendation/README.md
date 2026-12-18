# Soil test → nitrate credit → N recommendation seam audit

- Prompt: `prompts/plan-prompt/seams-04-soil-test-nitrate-credit-recommendation.md`
- Scope: the three-entity seam in which a soil test's measured nitrate becomes a freshness-weighted credit, then an authoritative N recommendation, then a fertiliser application and finally crop quality.
- Evidence frame (recorded, not executed): seed 1, `standard` ruleset, default opening scenario, 365-day horizon. No fixed-seed dispatcher probe was authorized or run; runtime behavior was **not re-probed**.
- Method: source-first static audit of the current tree. Material claims are labelled **source-verified**; prior-report text is **historical**. No **runtime-probed** or **committed-artifact** claim is made.

## Overall verdict

**Partially functional.**

The public surface is exposed and reachable, the result is state-bound and fails closed while pending, the settlement function stamps a one-shot marker, and the credited N demonstrably reaches sufficiency/quality/grade. But the seam cannot prove the same measured nitrate is not counted multiple times: Night settlement tops the soil pool back up to its own measurement (phantom N) and neither the advice nor the order path checks the settlement stamp, so the same measurement is also subtracted from the N rate. The "authoritative" credit authority is split three ways — advice uses a 30-day, growth-gated freshness factor on the weighted credit; the fertilizer work order uses the raw measured value with a separate 60-day decay and no growth gate; settlement uses the 30-day factor gated on the field stand.

- **Technical support:** 1 Critical, 2 High, 2 Medium, 1 Low source-verified findings. The one-shot settlement stamp itself works; the consumers of the credit do not honour it.
- **Economic result:** not established. No 365-day run was executed, so no NAV, profit, or input-cost claim is made. The audit establishes arithmetic defects/impossibilities only, not runtime success.

## Stage index (one document per prompt §3 stage)

| # | Seam-specific stage | Verdict | Document |
|---|---|---|---|
| 1 | Measurement authority | Pass (with caveat) | [stage-1-measurement-authority.md](stage-1-measurement-authority.md) |
| 2 | One-shot credit | Partial | [stage-2-one-shot-credit.md](stage-2-one-shot-credit.md) |
| 3 | Recommendation authority | Fail | [stage-3-recommendation-authority.md](stage-3-recommendation-authority.md) |
| 4 | Application | Partial | [stage-4-application.md](stage-4-application.md) |
| 5 | Quality and grade | Partial | [stage-5-quality-and-grade.md](stage-5-quality-and-grade.md) |

Supporting documents: [findings-and-fixes.md](findings-and-fixes.md) (severity-ranked findings, exact file/symbol fixes, positive/negative regression scenarios, and "Resolved since prior audit") · [verification.md](verification.md) (what was checked, labels, and limits).

## Applicable-gate summary (prompt §3 gate list)

| Gate | Status | Basis (source-verified) |
|---|---|---|
| Exposed | Pass | `soil_test`, `get_soil_report`, `get_corn_mrtn_n_rate_band`, `fertilise_field` are registered, phase-appropriate, schema-bearing and not `placeholder`/`agentSafe:false`. |
| Reachable | Pass | Real field + cash; `soilTestTurnaroundDays` → 1/2/3 business days via `addSoilTestBusinessDays` (weekends skipped). |
| Executed | Partial | Result written to `field.soilTests`; cash + ledger posted. No work order binds sampling labour; labour is optional (F-05). |
| Effective | Fail | Credit is freshness-weighted but the settlement top-up and the split credit authority break effect correctness (F-01, F-02, F-03). |
| Observable and recoverable | Pass | Credit disclosed on `get_soil_report`/`soil_test`; pending results fail closed (`soilTestResultAvailable`). |
| Settled and durable | Partial | `nitrateCreditSettlement` stamp is one-shot per record and invariant-checked, but a second test can re-credit the same nitrate (F-01). |
| Repeatable and economical | Partial | Work order is idempotent and posts expense once, but repeated tests can re-top-up the pool (F-01); sampling labour skippable (F-05). |

# Verification — government direct credit re-run

Direct reads of current `src/farmbench/**` and permitted `lat.md/**` docs on 2026-11-28. No `bun test`, check chain, provider or dispatcher probe (no operator authorization). Persona/evidence basis: fixed seed recorded (credit surfaces and Night seeding require a run seed); ruleset `standard`; canonical opening; horizon 365 days. All claims **source-verified**; intent docs **committed-artifact**; runtime **not re-probed**.

| Check | Result | Source |
|---|---|---|
| Single application tool | Pass (one `request_credit`; `get_credit_status` what-if is read-only) | `tools/registry/finance-credit.ts:137-479`, `tools/registry/finance.ts:935-1055` |
| State-derived cap/rate | Pass | `credit.ts#CREDIT_PRODUCT_CAPS_CENTS:87-99`, `creditRatePct:186-205`, `calibrated-finance.ts#CALIBRATED_LENDERS` |
| Denial gate | Pass (with GOV-02 caveat) | `credit.ts#creditDecision:231-268`, `finance-credit.ts:223-281` |
| Plan/cash-flow evidence state-bound | Pass | `finance-credit.ts:196-210`, `ignoredArgs:180-195` |
| One disbursement after lag | Fail (GOV-01) | `finance-credit.ts:308-451`, `finance.ts#settleDueCreditDisbursements:668-753` |
| Caller-forged denial non-authoritative | Pass | `finance-credit.ts#record_credit_denial:632-673` |
| Debt persists / NAV reconciles | Pass (source) | `finance.ts#issueTermLoan:373-424`, `scoring.ts#scoreFarmRun` |
| Duplicate protection | Fail (GOV-01) | no pending-item guard in `request_credit` |
| 14-day fallback pays | Fail (GOV-03) | adverse decision returns `CREDIT_DENIED` only |
| Horizon reachability | Fail for late application (GOV-04) | `finance-credit.ts:308-325` |

## Limits

Source-derived arithmetic establishes the duplicate-disbursement defect, the advisory-only fallback and the horizon impossibility, but cannot prove that a dispatcher path succeeds. Economic viability is therefore **not verifiable** here. No prior pack existed at this path, so there are no now-fixed items.

## Renewal verification

Renewal on 2026-11-30 used direct reads of current `src/farmbench` for every cited symbol: `src/farmbench/engine/credit.ts#lenderStandingTermFactor`. The post-remediation notes in the prompt were used as leads; each cited symbol was confirmed present in the named source file. No live model provider, fixed-seed public dispatcher probe, `bun test` run or full check chain was executed; all claims are **source-verified** or **committed-artifact** only. Verdict after renewal: **Partially functional** — GOV-01 duplicate approved request still stacks a loan (money-mint risk); GOV-02..05 remain.

# The ecosystem credit sale farmer — agentic readiness audit (v2)

**Verdict: settlement live and NAV-scored, orientation broken.** Evidence-gated verification, manual and automatic cash posting, clawback and expiry are real; the no-scored-NAV-bucket premise is stale. The decisive defect is an observation slice that hard-codes payment quote and evidence count to zero.

## Scope and method
## Evidence standard
- Source-verified = exact src/farmbench/...:line symbol plus a live-caller chain.
- Committed baseline = docs/reference/scripted-year-baseline.json lensCounterfactuals (seed 3), read only as committed evidence.
- Runtime probe: NOT RUN (no bun binary; Node cannot load the TS CLI; intermittent EIO on src/). No dispatcher output is claimed as observed.
- No live model provider was invoked.

Read root README.md and all non-test lat.md/ docs (no plans/, deferred/, lat.md/tests/**, lat.md/.cache/**), then traced every stage and named section-4 symbol to definition and all callers in src/farmbench/. Stale prompt premises are recorded, not repeated as defects.

- `settle_ecosystem_credits` / `verify_ecosystem_credits` at `src/farmbench/tools/registry/advanced-systems.ts:1596,1514`; auto paths at `src/farmbench/engine/financial-lifecycle.ts:242-296` and `src/farmbench/engine/ecosystem-markets.ts:477-540`.

## Document index
| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Records listed but payment quote and evidence count hard-coded 0. |
| 2. Evidence gate | [stage-2-evidence-gate.md](stage-2-evidence-gate.md) | State-backed verification rejects unsubstantiated evidence. |
| 3. Payment | [stage-3-payment.md](stage-3-payment.md) | Manual settlement posts quote to cash/other_income. |
| 4. Two paths | [stage-4-two-settlement-paths.md](stage-4-two-settlement-paths.md) | Dedup by note string; divergent price sources. |
| 5. Clawback | [stage-5-clawback.md](stage-5-clawback.md) | Cancellation debits fines/cash and hits standing. |
| 6. Expiry | [stage-6-expiry.md](stage-6-expiry.md) | Night sweep expires records and auto-posts. |
| 7. NAV visibility | [stage-7-nav-visibility.md](stage-7-nav-visibility.md) | A scored `ecosystemCredits` bucket exists and reconciles. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Committed lens is a shared proxy; no probe run. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked with exact file/symbol fixes. |

## Top findings
- F-01 (High): observation hard-codes `settlementQuoteCents: 0` and `evidenceLogged: 0`.
- F-02 (Medium): two settlement authorities with different price sources.
- F-03 (Info): prompt "no scored NAV bucket" premise is stale.
- F-04 (Medium): committed lens is a shared proxy.

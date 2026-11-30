# Stage 9 — Profit, invariants and repeatability

**Entity:** `operating line` · **Verdict: Partial (OL-05 open)**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified** / **committed-artifact**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Cash flows / settlement | `finance.ts`, `finance/lending-night.ts`, `ledger.ts#postLedgerEntry` | source-verified |
| NAV | `scoring.ts#computeNav` (liabilities) | source-verified |
| Invariants | `invariants.ts#assertStateInvariants` | source-verified |
| Tick / year boundary | `tick.ts#runTick` | source-verified |
| Reference economics | `README.md:3-5`, `docs/reference/scripted-year-baseline.json` | committed-artifact |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Ledger balanced across flows | `ledger.ts` | source-verified | Settled | PASS |
| Debt/NAV survive tick and year | `scoring.ts`, `tick.ts` | source-verified | Durable | PASS |
| Guard paths fail safely | stages 2/3/4/8 | source-verified | Repeatable | PASS |
| Per-entity interest figure published | `README.md:3-5` | committed-artifact | Economic | NOT VERIFIABLE (OL-05) |

**Gates:** technical Repeatable/Durable PASS; economic NOT VERIFIABLE.

**Findings:** OL-05 (Medium) open. No runtime season run; no instrument profit claim.

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. OL-05 economics not evidenced; TL-06 refinancing bypasses the duplicate-id guard. Post-remediation context: OL-02 — `credit.ts#lenderStandingTermFactor` is applied at `finance/lending-night.ts#interestAccrualNight` and `finance.ts#issueTermLoan`. Current authoritative symbols: `src/farmbench/engine/credit.ts#lenderStandingTermFactor`, `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight`, `src/farmbench/engine/finance.ts#issueTermLoan`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.

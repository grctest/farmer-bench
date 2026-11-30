# Stage 7 — Observation and alerts

**Entity:** `operating line` · **Verdict: Functional (OL-01 resolved)**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `get_credit_status` (`tools/registry/finance.ts:938`) | source-verified |
| Handler | state-derived flags + `whatIf` overrides (`:950-1030`) | source-verified |
| Observation payload | `recordedRating`, `denialOnRecord`, `primePct`, `rateBps`, `nextDue`, `ignoredArgs` (`:1034-1051`) | source-verified |
| Alert / next step | `enablingTool: 'request_credit'` (`:1050`) | source-verified |
| `buildObservation` | `observe.ts` surfaces credit lines from state | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Observation discloses terms and next enabling tool | `finance.ts:1044-1050` | source-verified | Observable | PASS |
| Forged filing/rate flags are ignored, not believed | `finance.ts:1008-1022,1051` | source-verified | Reachable | PASS (OL-01 resolved) |
| Hidden covenant breach disclosed | `get_lender_status` / `upcomingObligationItems` | source-verified | Observable | PASS |

**Gates:** all PASS.

**Findings:** None open. OL-01 (was Medium) is **resolved** — `ignoredArgs` echoes rejected overrides.

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. OL-05 economics not evidenced; TL-06 refinancing bypasses the duplicate-id guard. Post-remediation context: OL-02 — `credit.ts#lenderStandingTermFactor` is applied at `finance/lending-night.ts#interestAccrualNight` and `finance.ts#issueTermLoan`. Current authoritative symbols: `src/farmbench/engine/credit.ts#lenderStandingTermFactor`, `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight`, `src/farmbench/engine/finance.ts#issueTermLoan`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.

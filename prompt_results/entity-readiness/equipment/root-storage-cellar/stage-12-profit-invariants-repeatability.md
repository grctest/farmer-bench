# Stage 12 — Profit, invariants and repeatability

**Entity:** `ROOT-STORAGE-n` · **Verdict: Technical partial / economic not verifiable**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**; no economic claim.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Season clock / ledger / scoring / observation | `tick.ts:80`; `ledger.ts:141`; `scoring.ts:968`; `observe.ts:2377` | source-verified |
| Invariants | `invariants.ts` at `tick.ts:103` | source-verified |
| Cost/quality inputs (source-owned) | build cost (`operations.ts:489`), loading labour, 1–12%/30d cwt loss (`crop-quality.ts:153-164`), grade (`crop-quality.ts:1863`), resale (`machinery.ts:477`) | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Store, root lots and receivables survive tick/year | `runTick:80` + invariant + `scoreFarmRun` | source-verified | Settled | PASS |
| Guard paths fail safely (overfill, grain into root store, freeze, failed cellar) | `storage.ts:372`, `crop-quality.ts:1005`, `infrastructure-assets.ts:751` | source-verified | Recoverable | PASS (RC-04 partial) |
| Second-year cure/storability/condition/frost memory durable | persisted lot day + condition | source-verified | Repeatable | PASS (source-only) |
| Fixed-seed 365-day run reaches terminal state | not probed | runtime-probed | Repeatable | NOT VERIFIED |
| Root-storage profitability | not probed | runtime-probed | Economical | NOT VERIFIED |

**Gates:** Effective PARTIAL (RC-03/RC-04) · other source gates PASS · Repeatable PASS (source) / not verified (runtime).

**Findings:** RC-01, RC-03, RC-04 carry. Technical support partial; economic viability **not verifiable** from source-only.

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.

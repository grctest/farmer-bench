# Stage 12 — Profit, invariants and repeatability

**Entity:** `grain_bin_hopper` / `grain_bin` / `silo` · **Verdict: Technical partial / economic not verifiable**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**; no economic claim.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Season clock / ledger / scoring / observation | `tick.ts:80`; `ledger.ts:141`; `scoring.ts:968`; `observe.ts:2377` | source-verified |
| Invariants | `invariants.ts` at `tick.ts:103` | source-verified |
| Cost/quality inputs (source-owned) | prep cost (`registry/storage.ts`), shrink `storage-logistics.ts:557`, spoilage `:276,776`, heating `market-system.ts:411`, grade `crop-quality.ts:1863` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Structures, lots, receivables survive tick/year | `runTick:80` + invariant + `scoreFarmRun` | source-verified | Settled | PASS |
| Guard paths fail safely (overfill, wet lot, failed bin, unsafe entry) | `storage.ts`, `drying.ts:1000`, `infrastructure-assets.ts:700` | source-verified | Recoverable | PASS |
| Second-year prep/condition/failure/quality memory durable | persisted prep day + condition + lot grade | source-verified | Repeatable | PASS (source-only) |
| Fixed-seed 365-day run reaches terminal state | not probed | runtime-probed | Repeatable | NOT VERIFIED |
| Storage profitability | not probed | runtime-probed | Economical | NOT VERIFIED |

**Gates:** Observable PARTIAL (GB-02) · other source gates PASS · Repeatable PASS (source) / not verified (runtime).

**Findings:** GB-02, GB-03 carry. Technical support partial; economic viability **not verifiable** from source-only.

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.

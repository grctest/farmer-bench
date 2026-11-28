# Stage 12 — Profit, invariants and repeatability

**Entity:** `barn` / `machine_shed` · **Verdict: Technical partial / economic not verifiable**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**; no economic claim.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Season clock / ledger / scoring / observation | `tick.ts:80`; `ledger.ts:141`; `scoring.ts:968`; `observe.ts:2377` | source-verified |
| Invariants | `invariants.ts` at `tick.ts:103` | source-verified |
| Cost inputs (source-owned) | construction `scenario.ts:83-99`; repair `infrastructure-assets.ts:509`; storm/flood `:751,1070`; capacity loss `:675`; resale `machinery.ts:477` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Structures, housed head, stored machines, receivables survive tick/year | `runTick:80` + invariant + `scoreFarmRun` | source-verified | Settled | PASS |
| Guard paths fail safely (overstock, storm, flood, broken structure) | `housing.ts`, `infrastructure-assets.ts:751,1070`, repair | source-verified | Recoverable | PASS |
| Second-year condition/storm/capacity-failure memory durable | persisted structure condition + stamps | source-verified | Repeatable | PASS (source-only) |
| Fixed-seed 365-day run reaches terminal state | not probed | runtime-probed | Repeatable | NOT VERIFIED |
| Structure profitability | not probed | runtime-probed | Economical | NOT VERIFIED |

**Gates:** Effective PARTIAL (BS-01) · other source gates PASS · Repeatable PASS (source) / not verified (runtime).

**Findings:** BS-01, BS-03 carry. Technical support partial; economic viability **not verifiable** from source-only.

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.

# Stage 12 — Profit, invariants and repeatability

**Entity:** `fuel_tank` / `water_system` · **Verdict: Technical partial / economic not verifiable**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**; no economic claim.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Season clock / ledger / scoring / observation | `tick.ts:80`; `ledger.ts:141`; `scoring.ts:968`; `observe.ts:2377` | source-verified |
| Invariants | `invariants.ts` at `tick.ts:103` | source-verified |
| Cost inputs (source-owned) | price tiers `fuel-pricing.ts:4-24`; premium `machinery.ts:1118`; burn `:1280`; heated trough/grazing; storm/flood `infrastructure-assets.ts:751,1070`; resale `:477` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Tank, water system and receivables survive tick/year | `runTick:80` + invariant + `scoreFarmRun` | source-verified | Settled | PASS |
| Guard paths fail safely (empty tank, frozen water, flood, broken pump) | `machinery.ts:1232`, `livestock-reserves.ts:100`, `infrastructure-assets.ts:1070` | source-verified | Recoverable | PASS |
| Second-year price/freeze/condition/reserve memory durable | persisted tank/water/structure state | source-verified | Repeatable | PASS (source-only) |
| Fixed-seed 365-day run reaches terminal state | not probed | runtime-probed | Repeatable | NOT VERIFIED |
| Utility profitability | not probed | runtime-probed | Economical | NOT VERIFIED |

**Gates:** Observable PARTIAL (FW-02/03) · other source gates PASS · Repeatable PASS (source) / not verified (runtime).

**Findings:** FW-02, FW-03, FW-05 carry. Technical support partial; economic viability **not verifiable** from source-only.

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.

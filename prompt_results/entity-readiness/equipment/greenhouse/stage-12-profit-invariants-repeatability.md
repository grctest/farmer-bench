# Stage 12 — Profit, invariants and repeatability

**Entity:** greenhouse seam / protected structures · **Verdict: Technical partial / economic not verifiable**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**; no economic claim.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Season clock / ledger / scoring / observation | `tick.ts:80`; `ledger.ts:141`; `scoring.ts:968`; `observe.ts:2377` | source-verified |
| Invariants | `invariants-extra.ts:1008`; `invariants.ts` at `tick.ts:103` | source-verified |
| Cost/quality inputs (source-owned) | energy `greenhouseEnergyFactorForDay:275+`; water `water-operations.ts:201`; scout/beneficial labour `greenhouse.ts:112,177`; disease `agronomy.ts:1174`; storm/flood `infrastructure-assets.ts:751,1070`; structure resale `machinery.ts:477` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Seam, crops, energy ledger entries, receivables survive tick/year | `runTick:80` + invariant + `scoreFarmRun` | source-verified | Settled | PASS |
| Guard paths fail safely (cold night, faulted controller, flood, invalid release) | cited gates | source-verified | Recoverable | PASS |
| Second-cycle climate/disease/beneficial memory durable | persisted `field.greenhouseClimate` | source-verified | Repeatable | PASS (source-only) |
| Fixed-seed 365-day run reaches terminal state | not probed | runtime-probed | Repeatable | NOT VERIFIED |
| Greenhouse profitability | not probed | runtime-probed | Economical | NOT VERIFIED |

**Gates:** Observable PARTIAL (G2-01/02) · other source gates PASS · Repeatable PASS (source) / not verified (runtime).

**Findings:** G2-01, G2-02 carry. Technical support partial; economic viability **not verifiable** from source-only.

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.

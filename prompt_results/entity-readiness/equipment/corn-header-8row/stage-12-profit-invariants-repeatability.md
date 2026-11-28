# Stage 12 — Profit, invariants and repeatability

**Entity:** `corn_header_8row` · **Verdict: Technical partial / economic not verifiable**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**; no economic claim.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Season clock / systems | `tick.ts#runTick:80` | source-verified |
| Ledger / scoring / invariant / observation | `ledger.ts:141`; `scoring.ts#scoreFarmRun:968`; `invariants.ts` at `tick.ts:103`; `observe.ts:2377` | source-verified |
| Cost inputs (source-owned) | prices `equipment.json:816-818`; fuel `machinery.ts:1280`; switch `:636`; repair `:824`; mismatch loss `harvest.ts:347` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Header, loss history, receivable survive tick/year | `runTick:80` + `assertStateInvariants` + `scoreFarmRun` | source-verified | Settled | PASS |
| Guard paths fail safely (lodged stand, soybeans, broken header, full bin) | `harvest.ts`, `capacity.ts`, `drying.ts:1000` | source-verified | Recoverable | PASS |
| Second-season wear/condition/resale durability | `withRecomputedResale:453` | source-verified | Repeatable | PASS (source-only) |
| Fixed-seed 365-day run reaches terminal state | not probed | runtime-probed | Repeatable | NOT VERIFIED |
| Header profitability | not probed | runtime-probed | Economical | NOT VERIFIED |

**Gates:** Effective PARTIAL (CH-01/03/04/06) · other source gates PASS · Repeatable PASS (source) / not verified (runtime).

**Findings:** CH-01, CH-03, CH-04, CH-06 carry. Technical support partial; economic viability **not verifiable** from source-only, not inferred from the reference or one seed.

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.

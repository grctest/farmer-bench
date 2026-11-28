# Stage 12 — Profit, invariants and repeatability

**Entity:** `grain_header_20ft` · **Verdict: Technical partial / economic not verifiable**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence is **source-verified**; no economic claim is made.

## Full trace

| Trace element | Source symbol / location | Class |
|---|---|---|
| Season clock / systems | `tick.ts#runTick:80` (4 phases, 1460 ticks) | source-verified |
| Transaction posting | `ledger.ts#postLedgerEntry:141` | source-verified |
| Scoring / NAV | `scoring.ts#scoreFarmRun:968` | source-verified |
| Invariants | `invariants.ts#assertStateInvariants` at `tick.ts:103` | source-verified |
| Observation | `observe.ts#buildObservation:2377` | source-verified |
| Cost inputs (source-owned) | acquisition/lease `equipment.json:782-784`; fuel `machinery.ts:1280`; switch `machinery.ts:636`; repair `machinery.ts:824`; loss `harvest.ts:248,347` | source-verified |

## Evidence matrix

| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Header, condition, loss history and receivable survive next tick | `runTick:80` + `assertStateInvariants` + `scoreFarmRun:968` | source-verified | Settled | PASS |
| Guard paths fail safely (wet field, wrong crop, broken header, full bin) | gates in `harvest.ts`, `scheduler/capacity.ts`, `drying.ts:1000` | source-verified | Recoverable | PASS |
| Second-season wear / resale decay / storage memory durable | `withRecomputedResale:453`, persisted condition | source-verified | Repeatable | PASS (source-only) |
| Fixed-seed 365-day run reaches terminal state without harness faults | not probed | runtime-probed | Repeatable | NOT VERIFIED |
| Header profitability | not probed | runtime-probed | Economical | NOT VERIFIED |

**Gates:** Exposed PASS · Reachable PASS · Executed PASS · Effective PARTIAL (GH-01/03/04) · Observable PASS · Settled PASS · Repeatable PASS (source) / not verified (runtime).

**Findings:** GH-01, GH-03, GH-04 carry. Technical support is partial; economic viability is **not verifiable** from source-only and is not inferred from the scripted reference or any single seed.

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.

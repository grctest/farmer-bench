# Stage 10 — NAV and resale

Verdict: **Not functional** for the line. NAV counts structures generically, but there is no flower line structure, no resale/auction path and no disposal invariant to verify.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail (entity) | Generic sale tools; no line target |
| Reachable | Fail | No owned line |
| Executed | Fail | No sale call |
| Effective | Fail | No condition-driven value |
| Observable and recoverable | Fail | No line valuation |
| Settled and durable | Fail | No cash/inventory post |
| Repeatable and economical | Fail | No keep-vs-sell path |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| NAV is live | `src/farmbench/engine/scoring.ts#computeNav:757`, `#computeDetailedNav:1484` | Structures/value-added buckets; no flower line | source-verified |
| Line build appends structure | `src/farmbench/engine/value-added-processing.ts#buildProcessingLine:427` | For known lines only | source-verified |
| Ledger is authority | `src/farmbench/engine/ledger.ts#postLedgerEntry:141` | No flower line sale row | source-verified |
| Invariant covers value-added | `src/farmbench/engine/state/invariants-extra.ts#assertValueAddedState:863` | Known lines/batches only | source-verified |
| Design intent requires NAV | `lat.md/scoring.md:9`, `lat.md/crop-operations.md:58` | Generic NAV/line docs | committed-artifact |

## Full trace

1. **Public tool/action + schema.** Generic sale tools; no flower line id.
2. **Registration / availability.** `TOOL_REGISTRY:578`; no flower predicate.
3. **Handler.** No flower line sale handler.
4. **Engine mutation.** No disposal mutation.
5. **Scheduler / Night caller.** No auction settlement.
6. **Persisted state + invariants.** No flower line state.
7. **Observation / alert.** No valuation.
8. **Ledger / NAV settlement.** `computeNav:757` cannot count an absent line.
9. **Exact symbols / evidence class.** Source rows **source-verified**, doc rows **committed-artifact**.

## Findings

FGRD-09 (Medium). Fix: once the line exists, ensure `computeDetailedNav:1484` counts it once and `assertValueAddedState:863` holds across disposal; price any resale from persisted condition without double-counting proceeds. See `findings-and-fixes.md`.

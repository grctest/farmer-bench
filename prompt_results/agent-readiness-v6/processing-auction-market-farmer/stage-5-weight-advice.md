# Stage 5 — Weight advice (partially functional)

Weight guidance is correctly advisory and cannot invent a price or bypass a gate, but no live production decision consumes it.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `marketRhythmToolEntries` (`tools/registry/market-rhythm.ts`), `manage_markets action=weight` |
| Reachable | Pass | source-verified | phase M/A/E |
| Executed | Pass | source-verified | `weightClassAdvice(weightKg, species)` (`tools/registry/market-rhythm.ts:93`) |
| Effective | Fail | source-verified | no sale/cull handler imports `weightClassAdvice`; it returns advice only |
| Observable | Pass | source-verified | advice surfaced through the tool |
| Settled | N/A | — | advisory only |
| Repeatable | Pass | source-verified | deterministic |

## Trace

Repo-wide search found `weightClassAdvice` only in `engine/market-rhythm.ts:155` and the tool registry (`tools/registry/market-rhythm.ts:8,93`). The Night pass `advanceMarketRhythmNight` (`market-rhythm.ts:83`) is a separate system. The advice cannot change a sale price or gate — which is correct — but the persona's "weight-class timing" edge has no realized effect.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Advisory-only, no timing caller | source-verified | grep result above |

Finding: PA-02. No runtime probe.

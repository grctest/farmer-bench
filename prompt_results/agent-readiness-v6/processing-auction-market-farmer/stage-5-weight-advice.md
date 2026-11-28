# Stage 5 — Weight advice (Partially functional)

`manage_markets action=weight` supports species aliases and `weightKg`, but the advice is advisory-only.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `marketRhythmToolEntries` (`tools/registry/market-rhythm.ts`), `manage_markets action=weight` |
| Executed | Pass | source-verified | `weightClassAdvice(weightKg,species)` (`market-rhythm.ts:155`, tool :93) |
| Effective | Fail | source-verified | no live sale/cull timing caller of the advice (PA-02); cannot invent a price or bypass a gate |

## Trace

`weightClassAdvice` returns weight-class timing guidance for cattle/hog aliases. `market-rhythm.ts#advanceMarketRhythmNight` runs the rhythm, but advice is not consumed by a delivery/cull tool. Mislabeling risk is limited because it cannot affect price or gates.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Advice advisory only | source-verified | `market-rhythm.ts:155`, `tools/registry/market-rhythm.ts:93` |

Finding PA-02 (low). No runtime probe.

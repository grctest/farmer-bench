# Stage 3 — Source catalog

Trace `PUBLISHED_ADVICE_SOURCES`; is every catalogued source's hidden truth withheld before it reaches the tool layer?

## Evidence matrix

| Check | Result | Evidence |
| --- | --- | --- |
| Eight sources catalogued | Yes | `src/farmbench/engine/info-network.ts:54-135` |
| Catalog exposes only accuracy, bias, cost, lag, hours, conflict | Yes | `AdviceSource` fields `info-network.ts:25-44` |
| Hidden truth field exists only on the observation input, not output | Yes | `adviceObservation` takes `truth` but `AdviceObservation` (`info-network.ts:405-418`) has no truth field |
| Catalog is surfaced to the tool layer | Yes | `info-advice.ts:361-377`, `info-economy.ts:574` |

## Trace

- Tool/schema: `adviceSource(sourceId)` resolves the catalog (`info-network.ts:138`).
- Registration/availability: catalog is exported publicly (`src/farmbench/public/engine.ts:676`) but contains no truth.
- Handler: each read resolves one source (`info-advice.ts:435-444`).
- Persisted state/invariants: the source catalog carries no truth, but `AdviceRead` does persist `minTempC` (`info-advice.ts:621-623`), which equals the advice truth for weather/cold/frost topics (corrected in the enhancement pass; see F1).
- Evidence class: source-verified.

Verdict: Stage functional. Every catalogued source is redacted before the tool layer sees it.

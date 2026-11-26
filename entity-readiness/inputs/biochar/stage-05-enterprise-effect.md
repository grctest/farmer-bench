# Stage 5 — Interaction with the enterprise — `biochar`

Biochar effects reach quality and water through persisted amendment records read by agronomy; no caller label is trusted. There is no N-credit path because the profile N is 0.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| Uptake factor multiplies crop quality | source-verified | PASS | src/farmbench/engine/agronomy.ts:1164 |
| Water factor prices holding capacity | source-verified | PASS | src/farmbench/engine/agronomy.ts:1399 |
| No N credit path (profile N=0) | source-verified | PASS | src/farmbench/engine/soil-amendments.ts:30; crop-nutrients.ts:42-44 |
| Harvest settlement consumes cumulative quality | source-verified | PASS | src/farmbench/engine/crop-completion.ts:1392 |

## Full trace

- **Public tool/action + exact schema.** No separate enterprise tool.
- **Registration/availability.** As prior stages.
- **Handler.** Records persisted at application; agronomy reads them.
- **Engine mutation.** Quality/water paths above.
- **Scheduler/Night caller.** `agronomy.ts#createAgronomySystem` in `runTick`.
- **Persisted state/invariants.** `field.amendments`, `stand.cumulativeQuality`.
- **Observation/alert.** `get_amendment_status`.
- **Ledger/NAV.** Crop value from persisted quality.
- **Exact source symbols.** `agronomy.ts:1164,1399`; `crop-completion.ts:1392`; `soil-amendments.ts:24-32`.
- **Evidence class.** Source-verified.

## Gate notes

Exposed n/a. Reachable PASS. Executed PASS. Effective PASS. Observable PARTIAL. Settled/durable PASS. Repeatable PASS.

## Stage verdict

**Partially functional** — effect chain source-complete; no runtime delta.

# Stage 5 — Interaction with the enterprise — `mycorrhizal_inoculant / seed_treatment`

Biological uptake reaches crop quality through persisted records read by agronomy; no caller label is trusted. There is no water or N path because both profiles publish zero for those effects.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| Uptake factor multiplies crop quality | source-verified | PASS | src/farmbench/engine/agronomy.ts:1164 |
| Water/N paths neutral for both profiles | source-verified | PASS | src/farmbench/engine/soil-amendments.ts:38-39, :47-48 |
| Harvest settlement consumes cumulative quality | source-verified | PASS | src/farmbench/engine/crop-completion.ts:1392 |

## Full trace

- **Public tool/action + exact schema.** No separate enterprise tool.
- **Registration/availability.** As prior stages.
- **Handler.** Records persisted at application; agronomy reads them.
- **Engine mutation.** Quality path above.
- **Scheduler/Night caller.** `agronomy.ts#createAgronomySystem` in `runTick`.
- **Persisted state/invariants.** `field.amendments`, `stand.cumulativeQuality`.
- **Observation/alert.** `get_amendment_status`.
- **Ledger/NAV.** Crop value from persisted quality.
- **Exact source symbols.** `agronomy.ts:1164`; `crop-completion.ts:1392`; `soil-amendments.ts:33-50`.
- **Evidence class.** Source-verified.

## Gate notes

Exposed n/a. Reachable PASS. Executed PASS. Effective PASS. Observable PARTIAL. Settled/durable PASS. Repeatable PASS.

## Stage verdict

**Partially functional** — effect chain source-complete; no runtime delta.

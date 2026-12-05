# Stage 7 — Profit

**Gate verdict: not verifiable.**

Run parameters: no run executed; ruleset single mode `realism_v1`; opening `standard`; horizon 365 days.

| Trace element | Evidence | Class |
|---|---|---|
| Scoring | `scoreFarmRun` (`src/farmbench/engine/scoring.ts:1033`), `computeNav` (`:782`), dual holding/forced bases | source-verified |
| Terminal gate | `bankruptcyReason` is the single terminal authority (`lat.md/finance.md#Obligations, tax, and bankruptcy`) | source-verified |
| Reference economics | `README.md:3`: scripted reference unprofitable on seeds 1–3 (−23,045,970 / −27,508,202 / −16,597,981 cents) | committed-artifact |
| Persona margin | No harvest-logistics persona run exists; the reference driver is a mixed crop-and-layer script | historical |
| Repeatability | A second harvest cycle was not executed | historical |

## Assessment

- **Technical support:** the contractor market loop (book → Night settle → field effect → standing) is live in source; carts and straw are record-only (V33-01, V33-03) and crew records lack lifecycle handling (V33-05).
- **Economic viability:** not established. Coordination costs are real and priced (capacity-bounded contractor rates, 25% cancellation, reputation-scaled capacity), but whether coordinated harvests out-earn a baseline at any fixed seed is unmeasured. The unprofitable reference farm is not evidence about this persona.

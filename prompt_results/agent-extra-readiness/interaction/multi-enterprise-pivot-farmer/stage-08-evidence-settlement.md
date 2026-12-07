# Stage 8 — Evidence and settlement

Does the fixed-seed probe show domain growth, a fixed system set and a clean re-baseline at settlement, or is the pivot cosmetic?

## Verdict: Not verifiable in this environment (runtime not re-probed); source shows the pivot is real but the land domain is not tracked.

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | season loop |
| Registration/availability | 365-day horizon |
| Handler | purchase tools, `record_farm_plan`, `endPhase` |
| Engine mutation | herds, colonies, machines, parcels, plan revisions |
| Scheduler/Night caller | `runTick` |
| Persisted state/invariants | as stages 4-7 |
| Observation/alert | domains/capabilities, plan alerts |
| Ledger/NAV | purchase settlements |
| Source symbol | `src/farmbench/engine/active-domains.ts:11-35` |
| Evidence class | source-verified; runtime not re-probed |

## Trace and limits

The purchases are real mutations (stage 3), the system set is state-independent so invariant (stage 5), and re-baselining works (stage 7). But `buy_land` cannot be observed as a domain change (stage 4). No seeded 365-day probe was run, so the end-to-end result at settlement is not measured. Evidence label: **source-verified**; runtime **not re-probed**.

# Stage 8 — Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that the guard holds and capped calls settle real cash, or is the mechanic cosmetic?

## Verdict: Not verifiable in this environment (runtime not re-probed); source says the mechanic is real but the guard is not global.

## Evidence matrix

| Field | Value |
|---|---|
| Tool/schema | season loop + four-phase clock |
| Registration/availability | 365-day horizon (`lat.md/simulation.md`) |
| Handler | `record_ancillary_income`, `acceptCustomJob` |
| Engine mutation | ledger + ancillary seam |
| Scheduler/Night caller | Night composer (`finance-system.ts`) |
| Persisted state/invariants | `state.extendedSystems.ancillary`, `customJobs.settled` |
| Observation/alert | customHire slice, notices |
| Ledger/NAV | cash / custom_work |
| Source symbol | `src/farmbench/engine/finance-system.ts:61` |
| Evidence class | source-verified; runtime not re-probed |

## Trace and limits

Source arithmetic shows the capped-settlement mechanic is real (stage 5) and that caps are not rejections (stages 6-7). It also shows the guard is not one global authority: `record_ancillary_income` and `acceptCustomJob` maintain independent season counters and only the former has a cumulative phase counter (stage 4). Because no dispatcher probe is authorized in this environment, I cannot show a seeded 365-day run where the guard holds; the conclusion is source arithmetic, not a probe.

Evidence label: **source-verified**; runtime **not re-probed**.

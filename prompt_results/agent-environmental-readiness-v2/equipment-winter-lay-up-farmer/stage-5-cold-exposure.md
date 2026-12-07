# Stage 5 — Cold exposure (machines left out)

Unstored machines must realistically degrade and break down.

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Night pass | `applyMachineColdExposure`, Night only | `src/farmbench/engine/machinery-system.ts:2534-2552` |
| Weather | Regional mean of `tMinC`/`tMaxC` | `:2540-2551` |
| Eligibility | Fuel tank or `winterExposureEligible` | `:2557-2562` |
| Once per machine/day | Year+day stamp | `:2564-2569` |
| Loss formula | Cap 8 points, decay `max(0.1, 1/(1+0.25n))` | `src/farmbench/engine/machinery.ts:1525-1542`; `machinery-system.ts:2574-2582` |
| Consequence | Condition + resale recomputed, stamps, notice | `machinery-system.ts:2583-2609` |
| Breakdown coupling | None directly; grounded threshold can follow | `src/farmbench/engine/machinery.ts:704-707` |
| Evidence class | source-verified | |

## Per-stage trace

- **Tool/schema:** no direct tool; observed through `condition`, `coldStartRiskPct`.
- **Registration/availability:** always in the standard machinery system.
- **Handler:** pure loss formula applied in the Night map.
- **Engine mutation:** condition and resale reduction; `lastColdExposure*`, `coldExposureCount`.
- **Scheduler/Night caller:** machinery Night pass (`:679-681`).
- **Persisted state/invariants:** condition clamped at 0.
- **Observation/alert:** `MACHINE_COLD_EXPOSURE` notice; cold-exposure comparator notice
  (`src/farmbench/engine/observe.ts:3132-3157`).
- **Ledger/NAV:** NAV falls with resale; no cash post.
- **Source symbol file:line:** `src/farmbench/engine/machinery-system.ts:2534-2611`.
- **Evidence class:** source-verified.

## Verdict

**Functional, but bounded.** Exposure is real and weather-driven and lay-up avoids it. Per-night loss is capped
and decays, so prolonged neglect does not compound into failure (F5).

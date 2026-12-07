# Stage 7 — Profit (fixed-seed 365-day reward)

A cold-ready farm must be rewarded and a neglectful one punished over a year.

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Driver id / seeds / horizon | `cold_start`, seeds `1,2,3`, horizon `365` | `src/farmbench/runner/lifecycle-drivers-environmental.ts:1949-1953` |
| Arms | `laid_up_winter` vs `exposed_summer` | `:1955-1959` |
| Transform | Directly sets condition `>=95` / `<=35`, `laidUp`, `winterDiesel`, `outOfService` | `:1961-2003` |
| Steps | **One** `end_phase` | `:2005-2013` |
| Result shape | condition, downtime, repair cash, NAV per arm | `:2020-2049` |
| Runtime | Not re-probed | brief constraint |
| Evidence class | source-verified | |

## Per-stage trace

- **Tool/schema:** internal counterfactual driver, not an agent tool.
- **Registration/availability:** published in `COLD_START_LENSES` / `COUNTERFACTUAL_LENSES`.
- **Handler:** `coldStartFleetTransform` stamps the arm state and runs a single phase step.
- **Engine mutation:** condition/laidUp/outOfService are set by the transform rather than emerging from cold
  weather, wear or breakdown rolls.
- **Scheduler/Night caller:** one `end_phase` step, so no 365-day Night sequence.
- **Persisted state/invariants:** the transform writes valid machine state via `withRecomputedResale`.
- **Observation/alert:** row output only.
- **Ledger/NAV:** `navCents` compared, but from a one-phase proxy, not a season.
- **Source symbol file:line:** `src/farmbench/runner/lifecycle-drivers-environmental.ts:2005-2014`.
- **Evidence class:** source-verified.

## Verdict

**Not functional as a 365-day proof.** `horizonDays` is 365 but `steps` contains only one `end_phase`, and the
arm difference is a pre-stamped condition/downtime proxy. It cannot demonstrate that a year of cold readiness
out-earns neglect. Finding F1.

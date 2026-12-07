# Stage 7 — Profit (fixed-seed 365-day reward)

The year must reward proper lay-up and punish neglect.

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Lay-up-specific counterfactual | None found in `src/farmbench/runner` | `rg 'lay_up|layUp' src/farmbench/runner` |
| Nearest published lens | `cold_start` (laid_up_winter vs exposed_summer) | `src/farmbench/runner/lifecycle-drivers-environmental.ts:2005-2014` |
| Lens steps | One `end_phase` despite 365-day horizon | `:2012-2013` |
| Season horizon | 365 | `lat.md/season-workflows.md:13-15` |
| Runtime | Not re-probed | brief constraint |
| Evidence class | source-verified | |

## Per-stage trace

- **Tool/schema:** internal counterfactual drivers.
- **Registration/availability:** `COLD_START_LENSES` is published; no lay-up-specific one.
- **Handler:** the cold-start transform pre-stamps condition rather than storing/unstoring through the Night pass.
- **Engine mutation:** transform writes machine state directly.
- **Scheduler/Night caller:** single phase step.
- **Persisted state/invariants:** valid machine state.
- **Observation/alert:** result rows only.
- **Ledger/NAV:** NAV delta from a proxy.
- **Source symbol file:line:** `src/farmbench/runner/lifecycle-drivers-environmental.ts:2005-2014`.
- **Evidence class:** source-verified.

## Verdict

**Not verifiable.** No committed artifact or lens actually runs a 365-day lay-up-versus-neglect comparison; the
nearest lens is a one-phase proxy. Source arithmetic shows storage is economically favourable (avoided resale
loss far exceeds 8,500c), but that is not a measured season reward.

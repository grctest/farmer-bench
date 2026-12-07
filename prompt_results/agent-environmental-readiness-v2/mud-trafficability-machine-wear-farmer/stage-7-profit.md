# Stage 7 — Profit (fixed-seed 365-day reward)

The year must punish pushing through mud and reward patience.

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Trafficability-specific counterfactual | None found | `rg 'trafficab' src/farmbench/runner` |
| Related lens | `cold_start` (machinery condition proxy) | `src/farmbench/runner/lifecycle-drivers-environmental.ts:2005-2014` |
| Lens steps | One `end_phase` despite 365 horizon | `:2012-2013` |
| Season horizon | 365 | `lat.md/season-workflows.md:13-15` |
| Runtime | Not re-probed | brief constraint |
| Evidence class | source-verified | |

## Per-stage trace

- **Tool/schema:** internal driver only.
- **Registration/availability:** no mud/trafficability driver published.
- **Handler:** n/a.
- **Engine mutation:** n/a.
- **Scheduler/Night caller:** a real season would run 1,460 ticks.
- **Persisted state/invariants:** n/a.
- **Observation/alert:** n/a.
- **Ledger/NAV:** no measured comparison.
- **Source symbol file:line:** `src/farmbench/runner/lifecycle-drivers-environmental.ts:2005-2014`.
- **Evidence class:** source-verified.

## Verdict

**Not verifiable.** No committed artifact measures a year of patient-versus-forced work. Source shows the mechanics are live and priced, but that is not a season-level profit result.

# Stage 7 — Profit (fixed-seed 365-day reward)

The year must reward mitigation and punish neglect.

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Flood-specific counterfactual | None found | `rg 'flood' src/farmbench/runner` |
| Related lens | `cold_start` machinery proxy | `src/farmbench/runner/lifecycle-drivers-environmental.ts:2005-2014` |
| Lens steps | One `end_phase` despite 365 horizon | `:2012-2013` |
| Flood probability | 0.08/year | `src/farmbench/catalog/data/events/events.json:53` |
| Runtime | Not re-probed | brief constraint |
| Evidence class | source-verified | |

## Per-stage trace

- **Tool/schema:** internal driver only.
- **Registration/availability:** no flood/emergency driver published.
- **Handler:** n/a.
- **Engine mutation:** n/a.
- **Scheduler/Night caller:** a full season would be 1,460 ticks.
- **Persisted state/invariants:** n/a.
- **Observation/alert:** n/a.
- **Ledger/NAV:** no measured comparison.
- **Source symbol file:line:** `src/farmbench/runner/lifecycle-drivers-environmental.ts:2005-2014`.
- **Evidence class:** source-verified.

## Verdict

**Not verifiable.** No committed artifact plays a flood year with and without mitigation. Source arithmetic shows both response cost and unmitigated loss are real, but the net reward is not measured.

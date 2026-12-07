# Gate 3 — Progressive and bounded

**Verdict: Fully functional (source-verified).**

Pressure, mortality, withdrawal and quarantine progress under published clamps with no instant reset.

## Trace tuple
| Element | Evidence |
|---|---|
| Public tool/action + schema | `manage_livestock`, `husbandry_task` |
| Registration / availability predicate | `TOOL_REGISTRY` |
| Handler | `invokeToolCore` |
| Engine mutation | `livestock-tick-helpers.ts#diseasePenalties`, `#settleMortality`; `livestock-health.ts#withdrawalTicksRemaining` |
| Scheduler / Night caller | `runTick` |
| Persisted state | `disease.severity`, `daysRemaining`, treatment `startedTick`/`withdrawalTicks` |
| Observation / alert | `cohortStatus`, withdrawal countdown |
| Recovery action | treatment, diagnostic, cull |
| Buyer / disposal gate | withdrawal block |
| Ledger / NAV settlement | `computeNav` |
| Exact source symbol | `src/farmbench/engine/livestock-health.ts#withdrawalTicksRemaining` |
| Evidence class | source-verified |

## Notes
- `diseasePenalties` bounds severity effects (`severity * 2` health, `severity * 0.05 / 365` mortality; confined outbreak clamped to `CONFINED_OUTBREAK_MORTALITY_PER_DAY`) (`livestock-tick-helpers.ts:104-122`).
- `withdrawalTicksRemaining` is `max(0, started + withdrawal - current)` (`livestock-health.ts:174-182`), so it cannot go negative or be shortened by a caller.
- Mortality is integer-settled through the debt clamp (`settleMortality`).

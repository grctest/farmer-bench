# Stage 5 — Cold chain (preventive herd-health farmer)

**Stage verdict: Partially functional.** Night fridge warming, excursion counting and efficacy decay are live, with alerts. The seam is synthetic until a power event, so a programme-only farm observes a perfect fridge without materialized state. No runtime probe; source-verified.

**Recorded context (not probed):** seed `1` example, `standard` ruleset, horizon 365 days.

## Evidence matrix

| Public tool/action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `advanceHerdWorkNight` | engine Night helper | private `runNightDomainPasses` caller `src/farmbench/engine/labor-system.ts:700` | warms fridge on outage/excursion, counts `fridgeExcursions` (`src/farmbench/engine/herd-work.ts:438-451`) | Night-only | `herdWorkAlerts` :454 | source-verified |
| `herdWorkFor` | engine helper | `herd-work.ts:86` | returns synthetic `{fridgeTempC: target, fridgeExcursions: 0}` when no seam | — | status view | source-verified |
| `vaccineEfficacy` | engine helper | `vaccine-efficacy.ts:6` | decay per excursion | consumed by vaccination | — | source-verified |

## Complete trace

`advanceHerdWorkNight` deliberately returns unchanged state when `extendedSystems.herdWork` is absent and power is available; the comment at :437 states the fridge is created on first cold-chain risk, not by booking. `checkVaccineFridge` then raises temperature by 4°C on outage noise, counts excursions at `VACCINE_FRIDGE_EXCURSION_C`, and `vaccineEfficacy` reduces protection by 0.1 per excursion. Recovery after power returns follows the same deterministic rule; `herdWorkAlerts` emits a `herdwork:fridge` excursion notice but with no `enablingTool`.

PHH-8: because `herdWorkFor` fabricates a zero-excursion fridge and Night does not materialize a seam while power holds, a programme-only farmer sees a permanently perfect cold chain without any recorded state. This is an observation/materialization gap, not a broken decay rule.

## Findings raised in this stage

- **PHH-8 (Low):** synthetic fridge; materialize on programme scheduling or disclose the seam's unsigned status.

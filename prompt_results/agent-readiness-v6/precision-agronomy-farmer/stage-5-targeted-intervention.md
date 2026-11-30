# Stage 5 — Targeted intervention

**Verdict:** Fully functional as a mechanic. Beneficial releases, wildlife control and label/REI checks are live and change damage/yield through state-bound factors; rejected treatments keep a retry path.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Beneficial release/effect | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`; `src/farmbench/engine/beneficials.ts#releaseBeneficials`, `#beneficialFieldFactor` | source-verified | pass |
| Wildlife scout/control/status | `src/farmbench/tools/registry/wildlife.ts#wildlifeToolEntries`; `src/farmbench/engine/wildlife.ts#installWildlifeControl`, `#wildlifeFieldFactor` | source-verified | pass |
| Pest pressure progression | `src/farmbench/engine/pests.ts#advancePestPressure` | source-verified | pass |
| Label/REI rejection | `src/farmbench/engine/application-constraints.ts#checkApplicationLabel` | source-verified | pass |

## Complete trace

- **Exposed:** one entry per action; no shadowing; schema admits order ids/quantities.
- **Reachable:** requires eligible field, cash and available control product; label gate precedes application.
- **Executed:** release/install handlers mutate persisted control records; bounded efficacy decay in field factors; Night pressure consumes persisted state.
- **Effective:** `beneficialFieldFactor` and `wildlifeFieldFactor` change live damage/yield inputs, not just notices.
- **Observable/recoverable:** `get_wildlife_status` and scouting observations disclose pressure; label rejection is specific and non-destructive with a retry path.
- **Settled/durable:** control costs post once; records survive ticks with bounded ids/efficacy.
- **Repeatable/economical:** repeat cycles work; guard paths fail safely.
- No open finding; this stage confirms paid controls are live (contrast F08-02 advisory information spend).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/strip-trials.ts#stripTrialAlerts`, `src/farmbench/engine/strip-trials.ts#stripTrialYearReady`, `src/farmbench/engine/application-constraints.ts#sprayDriftDecision`, `src/farmbench/engine/info-sensors.ts#publishedSensorNoiseMultiplier`. Historical stage analysis above is retained; no runtime probe was run.

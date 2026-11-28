# Stage 5 — Targeted intervention

**Verdict:** Fully functional as a mechanic. Beneficial releases, wildlife control and label/REI checks are live and change damage/yield through state-bound factors; rejected treatments keep a retry path.

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Beneficial release tool/effect | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries:1294`; `src/farmbench/engine/beneficials.ts#releaseBeneficials:119`, `#beneficialFieldFactor:268` | source-verified | pass |
| Wildlife scouting/control/status | `src/farmbench/tools/registry/wildlife.ts#wildlifeToolEntries:104`; `src/farmbench/engine/wildlife.ts#installWildlifeControl:570`, `#wildlifeFieldFactor:430` | source-verified | pass |
| Pest pressure progression | `src/farmbench/engine/pests.ts#advancePestPressure:23` | source-verified | pass |
| Label / REI rejection | `src/farmbench/engine/application-constraints.ts#checkApplicationLabel:343` | source-verified | pass |

## Complete trace

- **Exposed:** one entry per action; no shadowing; schema admits order ids/quantities.
- **Reachable:** requires an eligible field, cash and an available control product; label gate precedes application.
- **Executed:** release/install handlers mutate persisted control records; bounded efficacy decay is applied in the field factors; Night `advancePestPressure` consumes persisted pressure.
- **Effective:** `beneficialFieldFactor` and `wildlifeFieldFactor` change live damage/yield inputs, not just notices; controls are bounded records with decay.
- **Observable/recoverable:** `get_wildlife_status` and scouting observations disclose pressure; `checkApplicationLabel` rejects with a specific code and no state mutation, leaving a retry path.
- **Settled/durable:** control costs post once; records survive ticks with bounded ids/efficacy.
- **Repeatable/economical:** repeat cycles work; guard paths fail safely.
- No open finding in this stage; this stage confirms paid controls are live (contrast with the advisory-only information spend in F08-02).

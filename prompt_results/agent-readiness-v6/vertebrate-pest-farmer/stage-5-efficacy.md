# Stage 5: Efficacy — vertebrate-pest-farmer

## Stage verdict

Partially functional (source-verified), with Medium M-62-1.

## Scope

Trace control decay and stage-weighted damage through crop quality and harvest; verify a control suppresses only existing loss and never creates damage.

## Evidence matrix

| Gate | Current source | Evidence |
|---|---|---|
| Exposed | Field quality factor and control efficacy published | source-verified |
| Reachable | Wildlife seam active for damage | source-verified |
| Executed | `createAgronomySystem` calls `wildlifeFieldFactor(field, clock, seed)` | source-verified |
| Effective | Decay/habituation reduce damage; factor bounded `<= 1`; no-seam factor exactly 1 | source-verified |
| Observable | Efficacy and pressure disclosed | source-verified |
| Settled | Quality feeds sale gates | source-verified |
| Repeatable | Stage/vulnerability windows are day/year aware | source-verified |

## Positive path

An installed efficacious control reduces stage-weighted damage relative to an unprotected field.

## Negative / guard path

Controls never create damage (factor never > 1). **M-62-1:** scouting alone activates seeded damage before a control exists, so observation changes yield.

## Exact source citations

- src/farmbench/engine/wildlife.ts#wildlifeFieldFactor#controlEfficacy#wildlifePressure#wildlifeDamageRemainingForSpecies
- src/farmbench/engine/agronomy.ts#createAgronomySystem#fieldPestQuality

## Evidence labels

**source-verified** throughout; no **runtime-probed** claim.

## Stage-specific finding

- **M-62-1 (Medium):** observation-only fields are not neutral.

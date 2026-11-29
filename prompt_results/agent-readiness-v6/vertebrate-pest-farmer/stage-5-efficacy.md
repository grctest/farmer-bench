# Stage 5: Efficacy — vertebrate-pest-farmer

## Stage verdict

Partially functional (Medium M-62-1)

## Scope and gates

| Gate | Current status | Evidence class |
|---|---|---|
| Exposed | Control decay + damage factor | source-verified |
| Reachable | Seam present after scouting | source-verified |
| Executed | `wildlifeFieldFactor` multiplies `fieldPestQuality` in settlement | source-verified |
| Effective | Stage-weighted damage via `controlEfficacy`; no control creates damage | source-verified |
| Observable | Factor + alerts disclosed | source-verified |
| Settled | Quality feeds sale gates | source-verified |
| Repeatable | Habituation decay year-aware | source-verified |

## Trace (source-verified)

`wildlifeFieldFactor` reduces quality only on vulnerable days with above-threshold seeded pressure, and an installed efficacious control reduces remaining damage; it never creates damage. But the seam itself is created by paid scouting, so observation alone activates latent loss (M-62-1).

## Positive path

An installed targeted control cuts damage from the same seeded pressure.

## Negative / guard path

A field with no seam stays at factor 1; an uncontroled scouted field still suffers latent damage.

## Exact source symbols

- `engine/wildlife.ts#wildlifeFieldFactor#controlEfficacy#wildlifeDamageRemainingForSpecies`
- `agronomy.ts#fieldPestQuality#createAgronomySystem`

## Stage finding

**M-62-1 (Medium):** observation-only fields are not neutral.

## Evidence labels

All claims above are **source-verified** from a direct current-source read. No **runtime-probed** claim is made; no fixed-seed dispatcher probe was authorized.

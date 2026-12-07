# Stage 5 — Interaction with the enterprise

Goal: seed/variety effects reach yield/quality at the right stage from persisted truth.

## Evidence matrix

| Effect | Symbol (file:line) | Evidence |
|---|---|---|
| Variety traits → stand | `crop-completion.ts:418-456` | source-verified |
| Variety yield factor | `crop-completion.ts:1049` | source-verified |
| Population → yield potential | `crop-completion.ts:1035-1043` `yieldPopulationFactor` | source-verified |
| Final stand target (canola) | `crop-completion.ts:1029-1034` | source-verified |
| Germination factor | `engine/varieties.ts:360-375` | source-verified |

## Trace

At planting completion the stand is built from persisted seed-lot quality and the resolved variety traits; yield potential reads the population factor and variety yield factor. Dependent reads use the persisted stand, not the caller's claim.

## Assessment

The effect reaches yield through persisted state. The weakness is observability of the raw population (SV-02). Stage verdict: **partially functional**.

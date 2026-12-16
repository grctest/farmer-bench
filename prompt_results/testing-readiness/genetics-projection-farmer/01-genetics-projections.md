# Genetics projections

Covers `lat.md/livestock-systems.md#Genetics and breeding` (committed-artifact) against
source (source-verified).

## Shape

- `projectHerdStructure` (`src/farmbench/engine/livestock-genetics.ts:386`) takes cohorts,
  an annual cull rate and years, validates the rate to 0..1, and returns a series of
  projected cohorts. It reads no farm state and writes none.
- `selectMatings` (`src/farmbench/engine/livestock-genetics.ts:294`) ranks candidate sires and
  dams by a selection goal, rejects dams under a year old or below condition 2.5, and returns
  recommendations with an optional inbreeding callback.

## Callers

`projectHerdStructure` has no caller outside its module in this checkout.
`selectMatings` is called only by the read-only genetics status tool
(`src/farmbench/tools/livestock/registry-livestock-depth.ts:1019`), which returns the
ranking to the agent. Neither is referenced from `tick.ts`, `livestock-tick.ts` or any
Night system.

## Observed outcome

Extreme inputs can only change the returned advisory arrays. They cannot post a birth, cull,
replacement or death, and they cannot change inventory or cash. This is the "documented
helper is not an implemented mechanic" rule from `lat.md/design-decisions.md#Evidence over
claims`.

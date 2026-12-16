# Findings and fixes — genetics-projection farmer

Source-verified; none runtime-probed.

## G-1 (Low) — advisory helpers share the public barrel with settlement authorities

- **Where:** `src/farmbench/engine/livestock.ts:5` re-exports `cohortSurvivorProjection`
  (alias of `survivorsAfterDays`), and `src/farmbench/public/engine-livestock.ts` publishes
  the genetics helpers.
- **What:** reachability through a barrel says nothing about authority. An agent or script
  can import the projection exactly like a settlement helper, and the doc pages must carry
  the advisory caveat (they do). There is no runtime label on the return value marking it
  advisory.
- **Fix:** return a tagged object (`{ advisory: true, survivors }`) or rename the export to
  `projectSurvivorsAdvisory` at the barrel; keep the engine-internal name unchanged.
- **Why it matters:** the test's "evidence class" item asks that no claim be inferred from a
  helper; a tagged return would make the class machine-readable.

## G-2 (Low) — `projectHerdStructure` has no consumer at all

- **Where:** `src/farmbench/engine/livestock-genetics.ts:386`.
- **What:** no tool or tick calls it, so it is dead public surface (exported only). Dead
  advisory code is harmless but can mislead readers into thinking structure projection is
  live.
- **Fix:** either expose it through the read-only genetics status tool with an explicit
  `projection` label, or remove it from the barrel and keep it module-private.

## Confirmed-strong behaviours

- No projection is called from any tick or Night system.
- Only recorded, paid reproduction interventions change herd composition.
- The survivor projection cannot overwrite the calibrated growth curve or the settlement
  mortality authority.

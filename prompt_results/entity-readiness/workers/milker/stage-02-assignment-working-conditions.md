# Stage 2 - Best and worst assignment and working conditions

Stage verdict: **Partially functional**.

The 0.5 floor is enforced at assignment, a missing specialty blocks the parlor with a specific
code, and fatigue is tracked on the underlying worker. The parlor session accounting does not match
what is actually milked.

## Trace

| Concern | Evidence (source-verified) |
|---|---|
| Skill floor at assignment | `setWorkerSpecialty` `SKILL_TOO_LOW` (workforce.ts:959-980). |
| Missing specialty blocks | `operatorQualifiedForOperation` returns false for `milking` without the specialty (scheduler/index.ts:339-372); the parlor returns `SPECIALTY_REQUIRED` with `manage_workforce action=specialty` (registry-livestock.ts:1355-1440). |
| Sub-0.5 worker | Cannot be assigned the specialty; the collect filter re-checks `skill >= minSkill` (registry-livestock.ts:1347-1352). |
| Fatigue | [[src/farmbench/engine/labor.ts#updateWorkerDay]] (158-190); the collect path charges parlor hours to the daily seam (registry-livestock.ts:1820-1836). |
| Missed milkings | Tracked per herd and priced: `missedMilkingFactor` (dairy-operations.ts:770-810; livestock-tick-helpers.ts:490-530), mastitis risk from missed sessions (dairy-operations.ts:1032-1045). |
| Parlor session | `requestedCows` defaults to 1 or `animalIds.length`, compared with stalls; `sessionCows` accumulates per day (registry-livestock.ts:1310-1360). |

## Findings

- **MILK-03 (Low)** - the stall/session gate counts 1 cow (or the listed ids) per call while the
  call draws the entire herd milk bucket and charges whole-herd hours; with a 6-stall parlor and
  40 cows the gate is effectively inert.

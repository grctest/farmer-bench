# Stage 4 — Husbandry (welfare-premium farmer)

**Stage verdict: Fully functional (technical).** Breeding/assistance/parturition, routine procedures and shearing are live with state-derived operator skill, Night dystocia, paid complications and an annual wool-clip guard. No runtime probe; source-verified.

**Recorded context (not probed):** seed `1` example, `standard` ruleset, horizon 365 days.

## Evidence matrix

| Public tool/action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `manage_livestock breed\|assist_birth\|parturition` | action aliases | husbandry layer | `dystociaRisk` `livestock-ration.ts`; immediate assistance | `dystociaAtCalving` `livestock-husbandry.ts` at Night | notices | source-verified |
| `husbandry_task task=shear` | task | `animalCareToolEntries` | `shearingYield`, `shearReliefActive` | annual clip guard | care status | source-verified |
| `applyRoutineProcedure` | engine helper | `routine-husbandry.ts` | state-derived operator skill (`routineOperatorSkill`), fee postings | Night | no double-credit | source-verified |

## Complete trace

`routineOperatorSkill` derives skill from state, so a caller cannot lower-cost their way past a skill gate (v4 remediation). `dystociaAtCalving` applies the Night consequence while `dystociaRisk` is the immediate assistance input; the two paths share one authority so a complication is not double-charged. `woolLastShearYearIndex` is shared between the two shearing paths, so one annual clip cannot be credited twice.

## Findings raised in this stage

- None.

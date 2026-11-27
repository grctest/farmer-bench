# Stage 3 — Breeding windows (breeding and genetics farmer)

**Stage verdict: Fully functional (technical).** Natural/AI breeding, pregnancy checks and parturition are live with species windows, rebreeding delay, gestation units and a Night gestation caller. No runtime probe; source-verified.

**Recorded context (not probed):** seed `1` example, `standard` ruleset, horizon 365 days.

## Evidence matrix

| Public tool/action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `manage_livestock action=breed method=natural/ai` | aliases in `MANAGE_LIVESTOCK_ACTIONS` | `manageLivestockHusbandry` `src/farmbench/tools/livestock/registry-livestock-husbandry.ts` | `breedingReady` `src/farmbench/engine/livestock-breeding.ts:44` gates species/window; conception costs and scheduled birth ids persisted | `advanceHerdGestation` :233 | herd status due dates | source-verified |
| `manage_livestock action=pregnancy_check/parturition` | action strings | same layer | due checks and birth resolution | Night gestation advances | notices | source-verified |

## Complete trace

`breedingReady` validates species, age, condition and rebreeding delay before any conception roll; the handler does not trust a caller-supplied gestation length. `advanceHerdGestation` is the Night owner of due-date progress and scheduled birth identity, so a birth scheduled near a year boundary keeps its `yearIndex`. Semen/tank costs are charged on AI through state-derived profiles. The husbandry layer hands unclaimed actions down to depth/follow-up layers by returning `null`, so alias coverage is wider than the small handler table without duplicating mutations.

## Findings raised in this stage

- None.

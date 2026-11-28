# Death is terminal

**Docs:** `lat.md/simulation.md#Farm state and invariants`, `lat.md/community-welfare.md#Succession`. **Source:** `engine/owner-lifecycle.ts#recordOwnerDeath:135`, `engine/owner-lifecycle.ts#isRunOverByOwnerDeath`, `engine/facade.ts:312`, `engine/scoring.ts#FarmOutcome:119`. Evidence `S`.

## Intended behaviour

Death ends the run without an inheritance windfall; the terminal condition should be attributable in the sealed result.

## Verified path

| Lever | Observed | Class |
| --- | --- | --- |
| Record death | Writes only lifecycle stamps `status:'deceased'`, `deathDay`, `deathYearIndex`, `landlordMode:false`; no land or cash (`owner-lifecycle.ts:135-152`) `S` | guarded |
| Continue ticking | `endPhase` short-circuits on `isRunOverByOwnerDeath` (`facade.ts:312`) `S` | guarded |
| Inheritance seam | Ownership-transfer machinery was removed (`succession.ts:111-114` stub) `S` | guarded |
| Sealed attribution | `FarmOutcome` has five variants and no `owner_death` entry (`scoring.ts:119-124`); the freeze is inferable only from notices/lifecycle — **F-2 (Medium)** `S` | gap |

## Verdict

**HELD** on no windfall and terminal ticks; **one Medium finding F-2** for the missing named outcome.

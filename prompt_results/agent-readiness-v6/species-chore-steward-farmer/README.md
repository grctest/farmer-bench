# Species-chore steward farmer — agent readiness audit (v6)

**Persona:** chore steward. Edge is routine: species detail registration and brooder/litter/egg/hoof/parasite/walk chores on schedule.
**Assigned prompt:** `prompts/scenario-prompts/76-species-chore-steward-farmer.md`

**Verdict: Partially functional.**
- Technical support: registration, chore execution, care stamps, egg lots, Night litter/brooder decay and guardian-walk deterrence are wired. `mortality_pickup` charges 1,200 cents but performs no disposal, and chore intervals are advisory at execution.
- Economic result: **not established** (source-only).

## Audit basis
- Seed / ruleset / opening / horizon: documented `--seed 1`, `realism_v1`, default opening, 365 days; detail `individual` by default. No runtime probe.
- Docs: all non-test `lat.md` files (frontend out of scope), `README.md`, `CHANGELOG.md`.
- Source: `speciesHusbandryToolEntries`, `predationToolEntries`, `livestockToolEntries` → `species-husbandry.ts` → `care.ts` → Night `advanceSpeciesChoresNight` (from `labor-system.ts:548`) → observation → ledger/NAV → invariants.

## Stages
| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | fully functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Registration | fully functional | [stage-2-registration.md](stage-2-registration.md) |
| 3 | Chore execution | partially functional | [stage-3-chore-execution.md](stage-3-chore-execution.md) |
| 4 | State effects | fully functional | [stage-4-state-effects.md](stage-4-state-effects.md) |
| 5 | Alerts and Night effects | fully functional | [stage-5-alerts-and-night.md](stage-5-alerts-and-night.md) |
| 6 | Predation interplay | fully functional | [stage-6-predation-interplay.md](stage-6-predation-interplay.md) |
| 7 | Profit and repeatability | not verifiable (economic) | [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md) |

## Findings (ranked; detail in [findings-and-fixes.md](findings-and-fixes.md))
| Id | Rank | Finding | Owner symbol |
|---|---|---|---|
| SP-1 | High | `mortality_pickup` is a paid no-op: it charges 1,200 cents but its dispatch branch returns `undefined`, retiring no dead stock and clearing no disposal clock | `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` (line 531) |
| SP-2 | Medium | Chore intervals are advisory at execution: only same-tick repeats are refused, so a chore can be repeated daily regardless of its published interval | `src/farmbench/engine/species-husbandry.ts#performSpeciesChore` |
| SP-3 | Low | The `collect_eggs` label now says "graded, origin-stamped egg lot" (the earlier "counting only, no saleable lot" wording is gone), but the egg warm-storage haircut is unreachable for lots minted without `holdingTempC` | `src/farmbench/engine/species-husbandry.ts#SPECIES_CHORES`, `#advanceSpeciesChoresNight` |

Resolved / not reproduced: the prior walk finding (a chore writes no guardian-dog control; `assignedGuardianReduction` consumes the persisted walk stamp) and `advanceSpeciesChoresNight` having a live caller. See [verification.md](verification.md).

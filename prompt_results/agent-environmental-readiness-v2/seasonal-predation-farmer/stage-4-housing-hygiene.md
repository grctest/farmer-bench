# Stage 4 — Housing and hygiene

Do `checkBarnHygiene`, night shelter and guarding actions really mutate state?

## What works

- **Hygiene is a paid, state-mutating round.** `manage_predation action: 'hygiene'` calls `checkBarnHygiene`, which requires cash, posts a real ledger payment (`BARN_HYGIENE_COST_CENTS + bedding + clean` care costs), records bedding/clean care tasks, and writes a new predation state with `beddingConditionPct: 95`, a fresh `pestCount` and `lastHygieneDay` (`src/farmbench/engine/predation.ts#checkBarnHygiene`, `src/farmbench/tools/registry/predation.ts`).
- **Hygiene decays nightly, so the loop stays live.** `advancePredationNight` lowers bedding by 1.5/night (floor 40) and may add pests, so a single hygiene round is not permanent (`src/farmbench/engine/predation.ts#advancePredationNight`).
- **Guarding actions mutate state.** `installPredatorControl` (priced controls, permit gate for trapping), `assignGuardian` (links a guardian_dog herd) and `chooseDisposalMethod` all return updated state and are reachable through `manage_predation`.
- **Shelter/proofing is separate and reachable** through `manage_livestock` `shelter` / `microclimate` (`predatorProofed`), which `applyFoxRaid` honours.

## What is broken or missing for an AI agent

- **`checkBarnHygiene` does not necessarily reduce pests.** `pestCount` is overwritten with `floor(pestDraw * 6)` from a seeded uniform, so a clean barn can be assigned *more* pests than it had. The action is paid and mutates bedding reliably, but the pest outcome is a fresh random draw rather than a reduction. (Medium.)
- **Controls installed through the seam do not protect against `fox_raid`.** See stage 3; the agent must reason about two disjoint protection systems.
- **No explicit "night penning at the herd level" action** besides the `night_penning` control; housing mode (`confined`/`range`) is set at purchase and by `manage_livestock`, not by a predation-specific action.

## Key references

- `lat.md/community-welfare.md`, `lat.md/livestock.md`
- `src/farmbench/engine/predation.ts#checkBarnHygiene`, `#advancePredationNight`, `#installPredatorControl`
- `src/farmbench/tools/registry/predation.ts`

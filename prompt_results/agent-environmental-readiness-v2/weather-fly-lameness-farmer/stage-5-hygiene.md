# Stage 5 — Hygiene

**Question:** does barn hygiene mutate state and settle penalties?

**Design intent:** `lat.md/livestock-systems.md#Predation and barn hygiene` says a paid hygiene round restores bedding to 95 and re-rolls pests, feeding the disease multiplier.

**Source-verified mechanics (`src/farmbench/engine/predation.ts`):**
- `checkBarnHygiene` (`:554-589`): requires a registered `herd.predation` seam (`NOT_FOUND` otherwise), charges `BARN_HYGIENE_COST_CENTS = 1,200` plus bedding+clean care-task costs, posts a ledger entry, records both care tasks, sets `beddingConditionPct = 95`, re-rolls `pestCount` from the seed, stamps `lastHygieneDay`. Real mutation.
- `advancePredationNight` (`:595-623`): bedding decays 1.5 points/night to a floor of 40; pest count rises on ~30% of nights, capped at 8 — so hygiene must be repeated.
- `predationIntroductionMultiplier` (`:718-737`) folds poor bedding/pests/carcasses into disease introduction; consumed at `livestock-tick.ts:906`.
- Tool exposure: `src/farmbench/tools/registry/predation.ts:131` routes `manage_predation action=barn_hygiene` to `checkBarnHygiene`; `predationRiskView` at `:126` exposes seasonal risk.

**Assessment:** Exposed, reachable, functional, and settled (cost + disease effect). The gap is scope: hygiene does **not** affect `programmePenalties` lameness (see stage 3). The prompt's "does hygiene feed into husbandry and lameness penalties" answer is source-verified **no**.

**Fix (MEDIUM):** let `programmePenalties` read a bounded `hygieneFactor` (e.g. `(beddingConditionPct ?? 90)/90`) so the wet-month lameness term rewards hygiene, using the same stamp `checkBarnHygiene` writes.

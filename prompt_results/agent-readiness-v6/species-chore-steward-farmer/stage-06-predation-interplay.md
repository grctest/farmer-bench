# Stage 6 — Predation interplay

**Stage verdict: fully functional as a separate opt-in, source-verified.** Guardian walks change predation risk only through a persisted freshness stamp consumed by the risk authority. A chore neither registers nor services predation controls automatically, matching the prompt's caution.

## Complete trace

| Gate | Current truth | Evidence class | Exact symbol |
|---|---|---|---|
| Public tool / action | `manage_predation` (domain `livestock`, phase `M/A/E`, order 95.4) with actions `register`, `assign_guardian`, `install`, `dispose`, `risk`, `hygiene`, `status`; `controlId` ∈ {`electric_fence`,`night_penning`,`lighting`,`trap`}; `guardian_dog` explicitly not installable. | source-verified | `tools/registry/predation.ts:23-171`, description at `:32` |
| Availability predicate | Registered, agent-admitted, M/A/E; not in `LIVESTOCK_ONLY_TOOLS`, so available before a herd exists (handler returns `UNKNOWN_HERD`/`NOT_FOUND`). | source-verified | `tools/registry.ts#availableToolsForState:1054-1088` |
| Handler / engine mutation | `registerPredation` creates an empty seam free; `installPredatorControl` requires seam + valid control + permit for trap + cash, posts repairs/cash and appends a bounded control record; `assignGuardian` links a live, healthy, freshly walked dog; `checkBarnHygiene` and `chooseDisposalMethod` are paid/opt-in. | source-verified | `predation.ts#registerPredation:237-266`, `#installPredatorControl:696-744`, `#assignGuardian:301-350` |
| Scheduler/Night caller | `advancePredationNight(next, seed)` is invoked from `runNightDomainPasses` (`labor-system.ts:539`), reached on every Night via `createLaborSystem` — same unconditional owner-only/hired-crew path as stage 5. | source-verified | `labor-system.ts:539,1174`; `predation.ts#advancePredationNight:880-1053` |
| Persisted state / invariants | `HerdPredationState.events`, `controls`, `beddingConditionPct`, `pestCount`, `guardianHerdIds`, `guardianWalkYearIndex/Day`. Invariants: ≤`MAX_PREDATOR_CONTROLS`, ≤`MAX_GUARDIAN_HERDS` unique ids, no walk stamp on an empty herd. | source-verified | `predation.ts:118-125`; `invariants-livestock.ts:441-460` |
| Observation / alert | `predationRiskView`/`predationRiskBand`, `predationAlerts`, `manage_predation action=status`, and merged observation alerts (`observe-views.ts:5066`). `predationRecoveryPath` lists disposal/protection/hygiene/treatment/paid restock with `freeRestock:false`. | source-verified | `predation.ts#predationRiskView:661-694`, `#predationAlerts:1076-`; `lat.md/livestock.md:131` |
| Ledger / NAV settlement | Control install posts `repairs`/cash; hygiene and disposal post their published costs through `pay()`; predation *losses* remove head/value through the live livestock write-down path. Chore walk posts only its labour/cash chore cost. | source-verified | `predation.ts#pay:214-235`; `lat.md/livestock-systems.md#Predation and barn hygiene` |

## Walk → risk is persisted-state-only

`walk_guardian_dogs` writes `guardianWalkYearIndex/Day` on `herd.predation` and on `speciesDetail` (`species-husbandry.ts:472-490`). It writes **no** `guardian_dog` control record — confirmed by the absence of any `guardian_dog` write in `performSpeciesChore` and by `predationRisk` explicitly filtering legacy `guardian_dog` controls (`predation.ts:405-410`). The sole deterrence authority is:

`guardianWalkReduction(dog, clock)` (`species-husbandry.ts:602-643`) → `assignedGuardianReduction(state, herd, clock)` (`predation.ts:272-294`) → `predationRisk` product (`predation.ts:415-422`) → Night draw (`advancePredationNight`).

`guardianWalkReduction` fail-closes on dead/ill (health <40) dogs, stale walks (>30d), and unsecured/unshaded/waterless yards; a fresh walk refreshes control condition to 100 only in the sense that the persisted stamp restores full freshness (`lat.md/livestock-systems.md#Species-specific husbandry`). This is **source-verified**.

## Opt-in boundary

- A guardian-dog chore does **not** call `registerPredation`, `installPredatorControl`, or `assignGuardian`; it only stamps the walk. The agent must separately buy a dog, register the species detail (or implicitly by walking), walk it, run `manage_predation action=register` on the protected herd, and `assign_guardian`. All steps have public tools and specific rejection codes (`GUARDIAN_WALK_STALE`, `GUARDIAN_UNHEALTHY`, `GUARDIAN_NOT_LIVE`, `NOT_A_GUARDIAN_DOG`). **Source-verified.**
- `advancePredationNight` is a live Night caller; the prior "dead caller" concern does not apply to predation (nor to species chores — stage 5).

## Evidence matrix

| Claim | Class | Basis |
|---|---|---|
| Separate opt-in register/install/assign surface | source-verified | `predationToolEntries`, `registerPredation`, `installPredatorControl` |
| Walk changes risk only via persisted stamp | source-verified | `species-husbandry.ts:472-490`; `predation.ts:272-294,405-422` |
| Night risk draw has live caller | source-verified | `labor-system.ts:539,1174` |
| Predation control IDs and permit gate | source-verified | `predationToolEntries:32`; `installPredatorControl:708-714` |
| Seeded predation outcome over 365 days | not probed | no dispatcher probe |

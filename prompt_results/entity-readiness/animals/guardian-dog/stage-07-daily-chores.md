# Stage 7 — Daily chores (best and worst)

**Verdict:** Partially functional (source-verified; no runtime probe).

## Evidence matrix

| Gate | Detail | Source symbol | Evidence |
|---|---|---|---|
| Chore spec | `SPECIES_CHORES.walk_guardian_dogs = { label: 'Exercise and check guardian dogs', species: 'working_dog', costCents: 800, intervalDays: 7, healthDelta: 1 }` | `engine/species-husbandry.ts#SPECIES_CHORES` | source-verified, committed-artifact |
| Yard chores | `repair_yard` (12,000¢/30d), `water_yard` (400¢/1d) also in `SPECIES_CHORES` | same | source-verified |
| Tool surface | `perform_species_chore{ herdId, choreId | chore, operatorId }`, phase `M/A/E`; `register_species_detail`; `get_species_status` | `tools/registry/species-husbandry.ts` | source-verified |
| Worker binding | Requires `stockOperatorQualified(state, operatorId)` else `OPERATOR_NOT_QUALIFIED`; charges `labor`/`cash` 800¢ once per phase | `registry/species-husbandry.ts`; `species-husbandry.ts#performSpeciesChore` | source-verified |
| Species gate | `detailKindFor('guardian_dog') = 'working_dog'`; wrong species → `WRONG_SPECIES` | `species-husbandry.ts#detailKindFor` | source-verified |
| Idempotency | Same chore same phase → `PRECONDITION_FAILED` (no double pay) | `species-husbandry.ts#performSpeciesChore` | source-verified |
| Dead-dog guard | `walk_guardian_dogs` with `head <= 0` → `PRECONDITION_FAILED` with `no live guard to walk`, no payment | same | source-verified |
| Persisted mutator | Writes `speciesDetail.lastGuardianWalk*`; writes `predation.guardianWalkYearIndex/Day` **only if the dog herd has a predation seam** | same | source-verified |
| Effect | `guardianWalkReduction` = 0.55 × freshness(30d) × headFactor × healthFactor, gated on yard siting + 2-day water-care freshness | `species-husbandry.ts#guardianWalkReduction` | source-verified |
| Alert | `speciesChoreAlerts` emits due/missed chore alerts and `yard_siting` alerts | `species-husbandry.ts#speciesChoreAlerts` | source-verified, committed-artifact |
| Night caller | `advanceSpeciesChoresNight` runs in `runNightDomainPasses` and posts `SPECIES_CHORE_MISSED` | `engine/labor-system.ts#runNightDomainPasses`; `species-husbandry.ts#advanceSpeciesChoresNight` | source-verified |
| Blocked-chore recovery | Failed chore returns a code and no charge; `PRECONDITION_FAILED`/`OPERATOR_NOT_QUALIFIED`/`INSUFFICIENT_FUNDS` are specific | `performSpeciesChore` | source-verified |

## Trace

`perform_species_chore choreId=walk_guardian_dogs` → qualified-operator check →
species gate → same-phase idempotency → cash check → head>0 check → writes walk
stamp (speciesDetail, plus predation seam) → charges `labor` 800¢ / `cash` 800¢ →
`healthPct += 1` (bounded 100) → returns `{ herdId, costCents }`.
`guardianWalkReduction` then computes the dog's contribution, consumed by
`predationRisk` (via `assignedGuardianReduction`).

Worst practice (never walking): freshness decays linearly to 0 over 30 days, so
`assignedGuardianReduction` → 0 and `predationRisk` returns to the unprotected
baseline. Best practice (walk within the freshness window, keep yard sited and
water fresh) produces the full 0.55 ceiling.

## Gaps

- **GD-04 (Medium):** the walk stamp only reaches `guardianWalkReduction` when the
  dog herd has been registered for predation; the chore otherwise records only a
  `speciesDetail` stamp that the predation seam ignores. Agents are not told to
  register the dog.
- **GD-06 (Medium):** `headFactor` saturates at 1, so walking a 4-dog herd gives the
  same 0.55 utility as one dog.
- **GD-11 (Low):** the `perform_species_chore` description omits `repair_yard` and
  `water_yard` even though they are required yard-readiness chores.

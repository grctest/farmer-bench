# Stage 6: Predation interplay — species-chore steward farmer

Evidence class policy: every claim below is **source-verified** (traced in current `src/` on 2026-11-27) or **committed-artifact** (prior report, lead only). No fixed-seed dispatcher probe was authorized or run; runtime behavior is **not re-probed**. Seed/ruleset/opening scenario/horizon of the design are recorded where documented (365-day horizon, four-phase day), but no run evidence is claimed. No `bun test`/check chain/provider was run.

## Verdict
Technical support: **Partially functional** — predation opt-in, controls, guardian assignment and Night risk are live, but the walk chore's control refresh is dead for the walked herd's own risk product.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Separate opt-in | `registerPredation` `engine/predation.ts:229-258`; `manage_predation` `tools/registry/predation.ts:23+` | source-verified | pass |
| `guardian_dog` control installation | `installPredatorControl` `predation.ts:468+` | source-verified | pass |
| Night risk product | `predationRisk` `predation.ts:364-422`; called by `advancePredationNight` `:628` and `predationRiskView` `:447` | source-verified | pass |
| Night caller | `advancePredationNight` from `runNightDomainPasses` `labor-system.ts:696` | source-verified | pass |
| Walk changes risk only through persisted state | `guardianWalkReduction` `species-husbandry.ts:387-427` → `assignedGuardianReduction` `predation.ts:268-290` → `predationRisk` `:406-413` | source-verified | pass for *assigned* dogs |
| Legacy guardian control ignored at risk | `controls.filter(c=>c.controlId!=='guardian_dog')` `predation.ts:399-401` | source-verified | **conflict** with walk comment `species-husbandry.ts:299-301` (F1) |
| Assignment requires fresh walk / live / healthy dog | `assignGuardian` `predation.ts:300-341` (`GUARDIAN_WALK_STALE`, `GUARDIAN_NOT_LIVE`, `GUARDIAN_UNHEALTHY`) | source-verified | pass |
| Yard siting fails closed | `guardianWalkReduction` `species-husbandry.ts:408-416`; alert enabling tool `:484-491` | source-verified | pass |
| Alarm/notice ids bounded | `MAX_PREDATION_EVENTS` `:625`; `uniqueNoticeId` `:704` | source-verified | pass |

## Complete trace
- **Tools**: `manage_predation` (`tools/registry/predation.ts`) with `install/assign/...` actions; `manage_livestock`/`buy_livestock` for dog acquisition; no chore silently registers predation (verified: `performSpeciesChore` never calls `registerPredation`).
- **Engine mutation**: `predation.events`, `controls`, `guardianHerdIds`, `beddingConditionPct`, `pestCount`; hygiene decay `:608-623`; head/injury loss `:653-695`.
- **Night caller**: `labor-system.ts:696`, both farm shapes (stage 5 evidence).
- **Observation**: `predationRiskView` `:440-465` and `predationAlerts` `:740+` projected into `observe-views.ts:2892`; `guardianWalkEfficacyPct` `:459`.
- **Ledger/NAV**: no cash from walks beyond the chore cost; predation deaths use `appendHerdMovement` `:672-678` and reduce head — NAV via herd valuation.
- **Finding**: F1 (High).

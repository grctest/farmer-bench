# Stage 4 — Injury state

## Question

Does an owner-injury seam or an `ill` lifecycle status mark the owner unavailable — and does that state reach the ancillary-income path?

## Intended contract (docs)

`lat.md/community-welfare.md#Owner wellbeing:43-47` says `isOwnerUnavailable` treats illness as lost owner labor; `#Owner work capacity:49-53` says an injury records severity/kind/cause/recovery/blocked capabilities, `ownerStatusPayload` publishes condition/capacity to `get_owner_status`, and the dispatcher blocks owner-only tools while the owner is unavailable. `lat.md/community-welfare.md#Succession:25-29` notes `recordOwnerIllness` drives labor availability and that the standard opening has no owner-lifecycle seam. `src/farmbench/engine/wellbeing-system.ts:304-337` defines the additive `OwnerInjurySeam`; `src/farmbench/engine/owner-lifecycle.ts:87-116` defines `recordOwnerIllness`.

## What works

- The helper is correct for both inputs: `src/farmbench/engine/wellbeing-system.ts#isOwnerUnavailable:417-424` returns true when `seam?.unavailable === true` **or** `lifecycle?.status === 'ill'`. Probe: `injured.helperIsOwnerUnavailable: true` and `illLifecycle.helperIsOwnerUnavailable: true`.
- The injury seam has live callers that really change behavior: `src/farmbench/engine/labor-system.ts#advanceOwnerWellbeingTick:271-275` and `#applyHouseholdNight:487-490`; `src/farmbench/engine/scheduler/index.ts:190,359,1020`; `src/farmbench/tools/registry-work-order-activation.ts:160`; `src/farmbench/tools/registry/labor.ts:257,450` (urgency premium, `rest_until_fit` availability). `isOwnerUnavailable` is demonstrably not a dead seam.
- The Night roll is real: `labor-system.ts:299-349` rolls `ownerInjuryProbability` (with exposure multiplier and PPE) and writes `unavailable:true`, severity and cause; recovery at 351-369 is deterministic from `OWNER_RECOVERY_DAYS`/`OWNER_IMMOBILE_DAYS` (`wellbeing-system.ts:365-377`).
- `ill` onset is real but rare on a standard opening: `src/farmbench/engine/owner-lifecycle.ts#advanceOwnerIllnessNight:177-307` is invoked by `labor-system.ts#runNightDomainPasses:542`; a standard opening has no lifecycle seam, so it is only reached after the Night `owner.illness` draw (0.002/day) or severe-injury escalation (0.02).

## What is broken or missing for an AI agent

- **The `ill` branch of `isOwnerUnavailable` never reaches the ancillary-income tool.** `src/farmbench/tools/registry/finance.ts:1806-1807` computes availability with a hand-written check `state.extendedSystems?.ownerInjury?.unavailable !== true`; it neither imports nor calls `isOwnerUnavailable`, and never reads `ownerLifecycle`. Live-caller chain that *should* exist: `dispatcher.ts#invokeTool:1308` → `finance.ts#record_ancillary_income:1723` → `isOwnerUnavailable(seam, lifecycle)` → `ownerAvailable` → conflict + wage. The actual chain stops at the hand-written check.
- **Observable consequence (`--seed 1`, ill lifecycle, no injury seam):** `illLifecycle.observationOwner.status:'ill'`, `unavailable:true`, but `record_ancillary_income` returns `OK`, `recordedCents:6000`, and cash rises 10,000,000 → 10,006,000. The same probe's `helperIsOwnerUnavailable` is `true`. This is the headline defect (finding F1).
- **The status tools disagree about the same state.** `get_owner_status` returned `{unavailable:false, condition:'fit', capacityMultiplier:1}` while `get_observation.owner` returned `unavailable:true` for the identical ill state; both call `ownerStatusPayload`, but the observation layer supplies no lifecycle (stage 2/3 findings in `findings-and-fixes.md` F2).
- **Illness severity is inert.** `ownerLifecycle.illnessSeverityPct` (50–100, `owner-lifecycle.ts:41-48,87-116`) is never read by production code: `ownerLaborFactor:154-161` and `requiredHiredCoverageShare:164-168` have no callers outside their own module (grep over `src/farmbench/**`).

## Fix

1. Import `isOwnerUnavailable` in `src/farmbench/tools/registry/finance.ts` and replace lines 1806-1807 with `const ownerAvailable = !isOwnerUnavailable(state.extendedSystems?.ownerInjury, state.extendedSystems?.ownerLifecycle);`.
2. Thread the same helper into `ownerStatusPayload` and `ownerRecoveryGuidance` (`wellbeing-system.ts:433,494`) and pass `state.extendedSystems?.ownerLifecycle` from `observe.ts:1193-1196,1311-1314,1305`, `scheduler.ts:232-234`, and `dispatcher.ts:1264,1283`.
3. Wire `ownerLaborFactor` into the observation, capacity and ancillary-hour calculations (or delete it and correct the 50–100% claim in the docs); add `--seed 1` tests for `ill` + `record_ancillary_income` and for `get_owner_status` under illness.

## Evidence citations

`src/farmbench/engine/wellbeing-system.ts#isOwnerUnavailable:417-424`, `#ownerStatusPayload:433-491`, `#ownerRecoveryGuidance:493-520`; `src/farmbench/engine/owner-lifecycle.ts#recordOwnerIllness:87-116`, `#advanceOwnerIllnessNight:177-307`, `#ownerLaborFactor:154-168`; `src/farmbench/tools/registry/finance.ts:1806-1827`; `src/farmbench/engine/labor-system.ts:271-275,299-349,487-490,542`; `src/farmbench/tools/registry/observe.ts:1190-1196,1308-1315`; `--seed 1` probes `injured` and `illLifecycle`; `lat.md/community-welfare.md#Owner wellbeing:43-47`, `#Owner work capacity:49-53`.

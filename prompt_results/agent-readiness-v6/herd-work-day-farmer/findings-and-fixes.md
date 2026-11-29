# Findings and fixes — Herd-work-day farmer

Ranking: Critical (core-loop blocker, state corruption, harness crash, money mint); High (advertised capability dead, materially misleading, economically exploitable, major compliance gap); Medium (partial mechanic, hidden state, material agent friction); Low (localized schema/document/helper drift). Every open finding carries an exact file/symbol fix plus a positive and negative regression scenario.

Status re-derived from current source on 2026-11-29. RESOLVED items no longer reproduce and are not carried forward. Source-first re-run against current src/ and lat.md/ on 2026-11-29. Labels: **source-verified** (current code read this session), **committed-artifact** (dated committed doc/reference, not proof of today's runtime), **historical** (prior folder text, status never inherited), **runtime-probed** (none: no dispatcher probe, bun test, check chain, or live model was authorized). Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds.

## Open findings

| ID | Sev | Stage(s) | Current-source finding | Source path / symbol | Fix | Positive regression | Negative regression |
|---|---|---|---|---|---|---|---|
| HW-01 | Medium | 2 | scheduleHerdWorkDay posts cost and appends a session; the registry schedule case never calls a work-order or scheduler API, so a booked session has no queue/activation path. | engine/herd-work.ts#scheduleHerdWorkDay (:141); tools/registry/herd-work.ts#invoke (:130-152) | Create a queued work order with an actionable activation path in the schedule case, or rename the action/text to 'record session' so no scheduler execution is implied. | A scheduled trim appears as a queued work order with a discoverable activation tool and runs at the next tick. | A scheduled but uncompleted session stays incomplete and emits a due-session alert without charging twice. |
| HW-02 | Medium | 2,3,4 | ignoredOperatorArgs is built from input skill/operatorSkill but included only in the OPERATOR_NOT_QUALIFIED return; a successful mutating call returns no ignoredArgs for a caller-supplied skill never used for qualification. | tools/registry/herd-work.ts#invoke (:106-126 rejection branch; success :145-151 omits ignoredArgs) | Always include ignoredArgs for skill/operatorSkill on mutating herd-work actions, not only on failure. | A call with skill=99 returns OK with ignoredArgs naming skill; qualification comes from worker state. | An unqualified operator returns OPERATOR_NOT_QUALIFIED with enablingTool manage_workforce. |
| HW-03 | Low | 4 | runDrenchDecision sets withdrawalTicks = Math.round(14*4) for every product while TREATMENT_PRODUCT_RULES is consulted only for species compatibility, so product-specific withdrawal never reaches the sale gate. | engine/herd-work.ts#runDrenchDecision (:333-338 species check; :367 fixed 56 ticks) | Source withdrawalTicks from the matched TREATMENT_PRODUCT_RULES entry and expose a product-specific value in the result. | A long-withdrawal product yields a longer sale gate than a short-withdrawal product. | An unknown product is rejected before any treatment is recorded. |

## Now resolved since the prior v6 audit (source-verified, not open)

| ID | Prior sev | Current-source observation | Evidence class |
|---|---|---|---|
| HW-04 | Low | feedHazardLotNotice calls feedHazardTrigger and is invoked by advanceHerdForTick with uniqueNoticeId; the helper-only concern no longer reproduces. | source-verified |
| HW-05 | Low | Species-specific DEFAULT_CULL_WEIGHT_KG is used by runWeighSession, vaccineEfficacy is re-exported by herd-work.ts, and advanceHerdWorkNight is called from createLaborSystem. | source-verified |

Continuity: each resolved item was re-read this session and removed from the open set rather than silently dropped.

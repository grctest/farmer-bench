# Verification — Crew-development farmer

## Re-derivation performed

Source-first re-run against current src/ and lat.md/ on 2026-11-29. Labels: **source-verified** (current code read this session), **committed-artifact** (dated committed doc/reference, not proof of today's runtime), **historical** (prior folder text, status never inherited), **runtime-probed** (none: no dispatcher probe, bun test, check chain, or live model was authorized). Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds.

Prompt: `prompts/scenario-prompts/55-crew-development-farmer.md`. Only the eight assigned `prompt_results/agent-readiness-v6/` folders were written; no source, test, config, `lat.md/`, prompt, or reference artifact was modified.

## Symbol-by-symbol re-check (current source, source-verified)

| Symbol / path | Re-check result |
|---|---|
| `tools/registry/workforce.ts#workforceToolEntries; tools/registry/labor.ts#laborToolEntries; tools/registry/labor-training.ts; tools/registry/labor-performance.ts; tools/registry/delegation.ts` | Single registrations with employed-worker prerequisites; no shadow duplicate. |
| `engine/workforce.ts#WORKER_SPECIALTIES#setWorkerSpecialty#setSpendLimit#withinSpendAuthority#setStandingDuty#advanceStandingDuties#workerSkillFactor` | Helpers have live callers; no cap in setSpendLimit (CW-01), no cert gate in specialty (CW-02). |
| `engine/worker-performance.ts#advanceWorkerPerformanceNight#performanceScore#coachWorker#warnWorker#setAutonomyPolicy; engine/task-assignments.ts#rollWorkerReliabilityNight` | Night score passes live. |
| `engine/delegation.ts#delegateWorkOrder#advanceDelegationNight; engine/scheduler/capacity.ts#capacityResourcesForState` | Skill/specialty/spend authority feed capacity; withinSpendAuthority checked at activation. |
| `engine/state/invariants-extra.ts#assertStandingDutiesState; engine/observe.ts#buildObservation; runner/conduct.ts#deriveConductProfile` | Standing-duty invariants and observation disclosure live. |

## Findings removed or marked resolved

- **CW-03** (Low): nextDutyCompletionId is used at workforce.ts:511/:684/:781 and a lastDoneDay/interval guard prevents same-day duplicate completion; notices use uniqueNoticeId. **source-verified**

## Not re-probed

No fixed-seed public-dispatcher probe was executed (no operator authorization), so no dispatcher-success claim is made. No bun test or full check chain was run. Economic viability is not inferred from seed 1 or the generic reference year; the committed reference marks all three published seeds unprofitable (committed-artifact).

## Source drift since the prior deliverable

Re-read 2026-11-29. Changed since prior deliverable: tools/registry/labor.ts (15:18), engine/labor-system.ts (15:41), engine/observe.ts (17:21), engine/observe-alerts.ts (17:09), engine/scheduler/index.ts (17:44), engine/scheduler/capacity.ts (18:52), engine/state/invariants.ts (15:20). None removed CW-01/02/04; CW-03 remains resolved.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`, `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`; changed files `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/delegation.ts`, `src/farmbench/engine/scheduler/capacity.ts`, `src/farmbench/engine/scheduler/index.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.

# Stage 3 — Autonomy policy

**Stage verdict: Partially functional.** The engine policy is fully implemented and persisted (`setAutonomyPolicy` binds a clamped 0..1 `reviewThreshold` and an `autoVerify` flag to an employed foreman; `taskReviewScore` and `nightAutoVerify` share that authority). **But the provider-facing schema for `set_autonomy_policy` does not advertise `autoVerify`**, so a schema-driven agent cannot switch on the persona's defining lever through the public tool surface (D-02, Critical). `reviewThreshold` *is* exposed.

Recorded seed/ruleset/opening/horizon: `1` / `realism_v1` / canonical `standard` / 365 days. No run executed.

## Complete trace

| Gate | Evidence |
|---|---|
| Public tool + schema | `set_autonomy_policy` at order 49.53, domain/action `labor`/`set_autonomy_policy`, phase M/A/E (`labor-performance.ts:67–107`). Exported provider keys (introspection): `{action, nightMove, owner_hours, policy_id, reviewThreshold, task, verb, worker_id, dry_run}` — **`autoVerify` and `auto_verify` are absent**. The generated table `input-schema-fallbacks.json#tools.set_autonomy_policy` *does* contain `autoVerify`, but `src/farmbench/tools/registry.ts#mutationToolArgKeys` (391–413) filters it because the word `auto`/`verify` is not in the tool description (76–74). Result: `exportToolSchemas()` (1157–1218) omits it. |
| Registration / availability | Spun once via `laborPerformanceToolEntries` into `TOOL_REGISTRY` (`registry.ts:192`). No `available` gate in the entry; handler enforces foreman employment. |
| Handler | `labor-performance.ts:75–105`: `workerId` from `worker_id`/`workerId`; `numberArg(input,'reviewThreshold',0.5)` (78); **`const autoVerify = input['autoVerify'] === true` (79)** — with the advertised schema, this is always `false`; `setAutonomyPolicy(...)` (80–85). On `FOREMAN_NOT_AUTHORISED`, `enablingTool` is `promote_worker` when the worker exists, else `hire_worker` (94–102). |
| Engine mutation | `worker-performance.ts#setAutonomyPolicy` (198–240): requires employed `role === 'foreman'` (208–214) and `workerAvailable(foreman, shiftHours)` (217–219); validates `reviewThreshold` finite in `[0,1]` (220–226); persists `reviewThreshold: Math.round(threshold*100)/100` and `autoVerify` on `workerSeams` via `upsertWorkerSeam` (227–231). `DEFAULT_PERFORMANCE_SCORE = 0.85`, `DEFAULT_DELEGATION_QUALITY = 0.5` (27–29). |
| Threshold math | `taskReviewScore` (`worker-performance.ts:86–106`) returns 1 for non-critical work; for critical work it is `min(delegationQuality(priorTasks managed by reviewer), performanceScore(subject seam))`, rounded to 2 dp — the task under review is excluded so it cannot drag its own score. `nightAutoVerify` (`delegation.ts:474–492`) requires a critical, unreviewed task, a non-owner manager with `autoVerify === true`, a live available supervisor (`canSupervise`, `supervisorAvailable`), and `taskReviewScore >= (managerSeam.reviewThreshold ?? 0)`. `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE = 0.9` (`delegation.ts:41`) is a separate manual-override floor in `verifyTask` (335–343). |
| Scheduler / Night caller | `advanceDelegationNight` (`delegation.ts:580–657`) calls `nightAutoVerify` at line 606 and stamps `reviewState:'reviewed_ok'`, `reviewSource:'auto'` (614–616) plus a once-only `delegated_review:auto` verification record (645–654). Called from `labor-system.ts#runNightDomainPasses:528` (and 636/649 in the owner-only branch), before the `finance` tick system (`tick.ts#CANONICAL_SYSTEM_ORDER`: `labor` at 36, `finance` at 40). |
| Persisted state / invariants | `workerSeams[].reviewThreshold/autoVerify` (`foundation-seams.ts#WorkerSeamState`); `taskAssignments[].reviewState/reviewSource` checked by `assertDelegationState` (`invariants-extra.ts:680–751`). No double Night advance: `runNightDomainPasses` guards with `delegationAdvanced` (528, 636–649). |
| Observation / alert | `delegationPolicyObservations` (`delegation.ts:521–576`) publishes per-foreman `reviewThreshold`, `autoVerify`, `pendingCritical`, `projectedAutoVerified`, `projectedFailsClosed` and settled `outcomes`; surfaced as `readiness.delegationPolicies` (`observe.ts:4634–4637`). `get_worker_performance` echoes `reviewThreshold`/`autoVerify` (`labor-performance.ts:139–140`). |
| Ledger / NAV settlement | Auto-verification records a `calibration_check` verification outcome (`delegation.ts:645–654`, `verification.ts#recordVerificationOutcome`) — persisted, not a direct cash posting. |
| Exact symbols / evidence class | `tools/registry/labor-performance.ts#set_autonomy_policy`, `tools/registry.ts#mutationToolArgKeys/#fallbackInputSchema/#exportToolSchemas`, `tools/input-schema-fallbacks.json#tools.set_autonomy_policy`, `engine/worker-performance.ts#setAutonomyPolicy/#taskReviewScore`, `engine/delegation.ts#nightAutoVerify/#advanceDelegationNight`, `engine/labor-system.ts#runNightDomainPasses`. **source-verified** (schema omission confirmed by read-only `exportToolSchemas()` introspection). |

## Evidence matrix

| Claim | Code | Evidence class |
|---|---|---|
| Policy binds 0..1 threshold + autoVerify to an employed foreman | `worker-performance.ts:198–240` | source-verified |
| Threshold gates Night critical auto-verification | `delegation.ts#nightAutoVerify:474–492`, `#advanceDelegationNight:600–654` | source-verified |
| Owner excluded from self-review at Night | `nightAutoVerify:480–481` returns false for `W-owner` | source-verified |
| One-time scoring / no double Night advance | `runNightDomainPasses:528, 636–649`; `worker-performance.ts:288–293` `lastScoredTaskId` guard | source-verified |
| `autoVerify` absent from exported schema | `exportToolSchemas()` key set; `registry.ts#mutationToolArgKeys:391–413` | source-verified |
| Direct/scripted callers can still set it | dispatch validation uses broad `validationInputSchema` (`tool-validation.ts:290`) and `handlerArgSurfaceFor` includes `autoVerify` | source-verified |
| No runtime confirmation of a Night auto-verify on a seeded farm | no dispatcher probe authorized | not re-probed |

**Finding raised in this stage:** **D-02 (Critical)** — see `findings-and-fixes.md`.

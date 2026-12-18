# Stage 9 — Failure modes and recovery

**Stage verdict: Fully functional.** Evidence class: **source-verified**. No runtime probe. Every enumerated failure has a specific code and a non-destructive retry/recovery path; one lien hint is misdirected (FRK-LIEN-HINT, Low) but the sale itself is non-destructive.

| Failure | Code / symbol | Source | Recovery |
|---|---|---|---|
| Missing attachment | `UNKNOWN_MACHINE` + `enablingTool: buy_machine` from `resolveFleetBinding`; `NO_CAPABLE_EQUIPMENT` / `IMPLEMENT_INCOMPATIBLE` from `machineCapabilityVerdict` | `machinery-configure.ts:54–60`; `machine-capability.ts:360–424` | `buy_machine` for `skid_loader_forks`, then `configure_machine`; no state mutated on refusal |
| Mismatched job | `WRONG_ATTACHMENT` (`application-constraints.ts#constructAttachmentGate` line 2001–2021) at configure; `IMPLEMENT_INCOMPATIBLE` for `requiredAttachmentId`/`attachmentKind` at activation | `machinery-configure.ts:896–912`; `machine-capability.ts:385–424` | `configure_machine` with correct attachment; `misuseOverride` accepts +25% hours; note sub-task gate gap FRK-SUBTASK-GATE |
| Grounded site | `FIELD_NOT_TRAFFICABLE` at order creation; `FROZEN_GROUND` notice at Night; `MACHINE_GROUNDED` when condition < `GROUNDED_CONDITION = 40` | `registry-work-order-*.ts`; `machinery-system.ts:626–648`; `machinery.ts#machineGrounded` line 722 | `get_field_status`, wait for trafficability or `trafficOverride`; `repair_machine`/`schedule_maintenance` for grounded machine |
| Empty tank | `FUEL_EMPTY` (tank ≤ `FUEL_TANK_RESERVE_L = 5`) + `enablingTool: refuel`; Night dry pause `machine refuel — tank dry`; low-reserve notice | `machine-capability.ts:290–305`; `machinery-system.ts:588–600, 411–420` | `refuel` with diesel grade (winter/summer); order stays paused, not cancelled |
| Breakdown | `rollBreakdown`/`machineBreakdownProbability` → `outOfService`, `readyTick`, `repairTimeDays`; order paused `machine breakdown` with notices naming recovery | `machinery.ts:301–335, 446–463`; `machinery-system.ts:476–505, 559–570, 638–661` | `repair_machine`; `completeReadyRepairs` resumes `repairResumeWorkOrderIds` or scheduler breakdown recovery |
| Cold-start refusal | `COLD_START_REFUSED` + `enablingTool: refuel` for a fuelled machine with summer diesel in freezing weather; cold-soak loss for laid-up-exempt machines | `machine-capability.ts:266–289`; `machinery.ts#coldStartFailureRisk` line 1589; `machinery-system.ts:367–373, 2617+` | `refuel` with winter grade or `lay_up_machine`; no state mutation on refusal |
| Lien-blocked sale | `SALE_REQUIRES_LIEN_RELEASE` from `lienSaleGuard`; `paid_off` vs release-aware code from `lienSaleDecision` | `sell_machine` line 1489–1503; `machinery-auction.ts:192–206`; `lender.ts:844–870` | `pay_off_lien` then `release_lien`; sale is non-destructive; hint hard-coded to `release_lien` in two handlers (FRK-LIEN-HINT) |

All refusals return the original `state` and a structured `data` object; `dispatcher.ts#invokeToolCore` classifies thrown agent input as `VALIDATION_ERROR` (`harness: false`) and true faults as `HARNESS_ERROR`, and runs `assertStateInvariants` on post-invoke state (line 1620). Rejection codes are registered in `tools/tool-codes.ts#TOOL_RESULT_CODES` / `DOMAIN_REJECTION_CODES`, so they are not reclassified as harness faults; enabling-tool references are validated by `enabling-tool-integrity.ts#validateRegisteredToolReference` against `providerVisibleTools()`.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | all recovery tools (`refuel`, `repair_machine`, `lay_up_machine`, `unlay_machine`, `pay_off_lien`, `release_lien`, `configure_machine`, `buy_machine`) registered provider-visible |
| Reachable | PASS | codes emitted from state-derived predicates; no caller-forged gate |
| Executed | PASS | handlers return unchanged state on refusal; Night passes pause rather than cancel |
| Effective | PASS | specific code, reason and enabling tool published; recovery mutates the blocking seam |
| Observable and recoverable | PASS | notices/alerts carry enabling tools; one lien hint wrong but code correct |
| Settled and durable | PASS | no partial posting on rejection; once-keys prevent double settlement on retry |
| Repeatable and economical | NOT VERIFIED | source-only; no fixed-seed run |

## Trace

`invokeTool` → guard chain → handler refusal (`code`+`data.enablingTool`) → unchanged `state` → `assertStateInvariants` → observation notice/alert → recovery tool → engine mutation → next tick. Evidence class: **source-verified**.

Back to the [pack index](README.md).

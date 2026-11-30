# Verification — movement-certificate farmer

## Evidence classes used

- **source-verified**: read directly from current `src/` on 2026-11-29 (HEAD `b170effb`); all stage claims use this class.
- **committed-artifact**: published 120-lens counterfactual set (no movement-compliance lens); dated evidence.
- **historical**: prior MV-03 and rollover concerns used as leads and explicitly resolved/refuted.
- **runtime-probed**: none. No operator authorization; no `bun test`, check chain, CLI, provider or probe. Runtime behavior **not re-probed**.

## Run parameters (for any future authorized probe)

Seed `--seed 1`; ruleset default `standard`; opening: default livestock opening; horizon 365 days. No probe executed.

## Dispatcher / shared-infrastructure chain (source-verified)

`TOOL_REGISTRY:579` → `providerVisibleTools:741` / `exportToolSchemas:807` → `availableToolsForState:715` → `validateToolArgs` `runner/tool-validation.ts:43` / `normalizeToolArgKeys` `tools/registry-types.ts:357` → `invokeTool` `runner/dispatcher.ts:901` → handler → engine → `buildObservation:2702` → `postLedgerEntry:141` → `scoreFarmRun:968` → `assertStateInvariants:115`.

## Symbols directly confirmed present

`appendHerdMovement:109`, `HERD_MOVEMENT_CAP:39`, `HERD_MOVEMENT_PAGE:41`, `movementPage:377`, `issueMovementCertificate:238`, `certificateForHerd:408`, `movementEvasionFromHerd:453`, `IGNORED_MOVEMENT_CLEAR_FLAGS:68`, `ignoredMovementArgs:81` (`livestock-movements.ts`); `MOVEMENT_RECORD_CAP:69`, `saleGateForHerd`, `ANIMAL_PAGE_LIMIT:67` (`livestock-cohorts.ts`); `arrivalStandstill:1266` (`livestock-husbandry.ts`); `orderStandstill:201`, `standstillStatus:285`, `REPORTABLE_STANDSTILL_DAYS:48`, `insideControlZone:139` (`livestock-reportable.ts`); `livestockSaleGate` (`livestock-sale-gate.ts`); `manageLivestockFollowups:76` (`registry-livestock-followups.ts`), aliases `:1367-1373`, certificate ignore `:149-150`; `livestockToolEntries:81`; `foundationToolEntries:1021`, `get_chain_audit` `:144,903`; `recordChainAudit:115`, `chainAuditReport:37` (`chain-audit.ts`); `evaluateVerificationCheck:253` (`verification.ts`); `buildObservation:2702`, `observe-views.ts`, `observe-alerts.ts`; `assertStateInvariants:115`, `assertLivestock`, `assertCareLedgers`.

## Repo-wide caller searches performed

`MOVEMENT_RECORD_CAP` → only declaration at `livestock-cohorts.ts:69`; `HERD_MOVEMENT_CAP` → `livestock-movements.ts:147,160,467` (grounds MV-01). `evaluateVerificationCheck` → sole tool caller `scheduler.ts:738` (grounds MV-02). `ignoredMovementArgs`/`certificateId` → single ignore list `livestock-movements.ts:68-81` plus handler ignore `followups.ts:149-150` (resolves MV-03). `get_chain_audit` → `foundation.ts:144,903-904` (resolved).

## Limits

No claims about unread regions. No horizon-impossibility arithmetic needed. No runtime success claimed.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: engine/livestock-cohorts.ts#MOVEMENT_RECORD_CAP re-export; engine/verification.ts#evaluateVerificationCheck tool callers. New/relevant symbols: `src/farmbench/engine/livestock-cohorts.ts#MOVEMENT_RECORD_CAP`, `src/farmbench/engine/livestock-movements.ts#HERD_MOVEMENT_CAP`.
Changed files: `src/farmbench/engine/livestock-cohorts.ts`, `src/farmbench/engine/livestock-sale-gate.ts`, `src/farmbench/engine/livestock-tick.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.

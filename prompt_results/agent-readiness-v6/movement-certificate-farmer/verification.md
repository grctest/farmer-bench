# Verification — movement-certificate farmer

## Evidence classes used

- **source-verified**: read directly from current `src/` symbol on 2026-11-28; all stage claims use this class.
- **committed-artifact**: `README.md:3`; published baseline lens set (no compliance lens); dated evidence.
- **historical**: prior MV-03 and rollover concerns used as leads and explicitly resolved/refuted.
- **runtime-probed**: none. No operator authorization; no `bun test`, check chain, CLI, provider or probe. Runtime behavior **not re-probed**.

## Run parameters (for any future authorized probe)

Seed `--seed 1`; ruleset default `standard`; opening: default benchmark livestock opening; horizon 365 days. No probe executed.

## Symbols directly confirmed present

`appendHerdMovement`/`HERD_MOVEMENT_CAP:25`/`movementPage`/`issueMovementCertificate:224`/`certificateForHerd`/`IGNORED_MOVEMENT_CLEAR_FLAGS:54`/`ignoredMovementArgs:67` (`engine/livestock-movements.ts`); `MOVEMENT_RECORD_CAP:70`/`saleGateForHerd`/`ANIMAL_PAGE_LIMIT` (`engine/livestock-cohorts.ts`); `arrivalStandstill` (`livestock-husbandry.ts`); `orderStandstill`/`standstillStatus`/`REPORTABLE_STANDSTILL_DAYS` (`livestock-reportable.ts`); `livestockSaleGate` (`livestock-sale-gate.ts`); `manageLivestockFollowups` (`tools/livestock/registry-livestock-followups.ts`, aliases :1367-1373, certificate ignore :149-150); `livestockToolEntries` (`livestock.ts`); `foundationToolEntries`/`get_chain_audit` (`tools/registry/foundation.ts:144,903`); `recordChainAudit`/`chainAuditReport:37` (`engine/chain-audit.ts`); `evaluateVerificationCheck:253` (`engine/verification.ts`); `buildObservation`/`observe-views.ts`/`observe-alerts.ts`; `assertStateInvariants`, `assertLivestock`, `assertCareLedgers`.

## Repo-wide caller searches performed

`MOVEMENT_RECORD_CAP` → only declaration at `livestock-cohorts.ts:70`; `HERD_MOVEMENT_CAP` → `livestock-movements.ts:133,146,432` (grounds MV-01). `evaluateVerificationCheck` → sole tool caller `scheduler.ts:738` (grounds MV-02). `ignoredMovementArgs`/`certificateId` → single ignore list in `livestock-movements.ts:54-71` plus handler ignore at `followups.ts:149-150` (resolves MV-03). `get_chain_audit` → `foundation.ts:144,903-904` (resolved).

## Limits

No claims about unread regions. No horizon-impossibility arithmetic needed. No runtime success claimed.

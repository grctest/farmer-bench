# Verification — movement-certificate farmer

## Evidence classes

- **source-verified**: all stage claims, read from current files/symbols.
- **committed-artifact**: `README.md:3` reference seeds 1–3 unprofitable; dated evidence only.
- **historical**: prior audit findings used as leads only.
- **runtime-probed**: none. No `--seed 1` dispatcher probe, `bun test`, check chain, CLI, season run or provider. Runtime behavior **not re-probed**.

## Run parameters for any future authorized probe

Seed `--seed 1`; `standard` and `realism_v1` (cohort/individual animal scope) tested separately; default opening with a tradable herd; horizon 365 days. No probe executed.

## Symbols directly confirmed present

`HERD_MOVEMENT_CAP`/`HERD_MOVEMENT_PAGE` (`engine/livestock-movements.ts:25`), `appendHerdMovement` (:95), `issueMovementCertificate` (:224), `movementPage` (:352), `certificateForHerd` (:383), `IGNORED_MOVEMENT_CLEAR_FLAGS`, `MOVEMENT_RECORD_CAP`/`ANIMAL_PAGE_LIMIT` (`engine/livestock-cohorts.ts:68,70`), `saleGateForHerd` (`engine/livestock-cohorts.ts`), `arrivalStandstill` (`engine/livestock-husbandry.ts`), `orderStandstill`/`standstillStatus`/`REPORTABLE_STANDSTILL_DAYS` (`engine/livestock-reportable.ts`), `livestockSaleGate` (`engine/livestock-sale-gate.ts`), `manageLivestockFollowups` (`tools/livestock/registry-livestock-followups.ts`), `livestockToolEntries` (`tools/livestock/livestock.ts:85`), `foundationToolEntries` (`tools/registry/foundation.ts`), `recordChainAudit`/`chainAuditReport` (`engine/chain-audit.ts:115,37`), `evaluateVerificationCheck` (`engine/verification.ts:251`, caller `tools/registry/scheduler.ts:731`), `buildObservation` (`engine/observe.ts`), `assertStateInvariants` (`engine/state/invariants.ts`), `assertLivestock` (`engine/state/invariants-livestock.ts`), `assertCareLedgers` (`engine/state/invariants-community.ts`).

## Searches performed

`HERD_MOVEMENT_CAP|MOVEMENT_RECORD_CAP|ANIMAL_PAGE_LIMIT` → live vs legacy caps (grounds MV-01). `evaluateVerificationCheck` → only `scheduler.ts:731`, work-order grading (grounds MV-02). `chainAuditReport` → live consumers in community/verification/conduct (stage 5). `appendHerdMovement` cap rollover → earliest purchase retained (refutes rollover concern).

## Limits

Intermittent filesystem I/O errors occurred during parallel-audit activity; every recorded claim rests on a read or grep that succeeded. No claims are made about unread regions. No runtime success is claimed.

# Gate 1 - Triggerable and reachable

**Verdict: PASS**

- Evidence class: source-verified.
- Infection can start through public paths: livestock purchase (`src/farmbench/tools/livestock/registry-livestock-sales.ts#buyLivestock`), movements (`src/farmbench/engine/livestock-movements.ts`), contaminated material transfer (`#transferMaterialVectorExposure`), and the Night disease draw (`src/farmbench/engine/livestock-disease.ts#advanceHerdDisease`, called from `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`).
- Movement controls: `src/farmbench/engine/livestock-reportable.ts#orderStandstill`, `#standstillStatus`; certificates `src/farmbench/engine/livestock-movements.ts#issueMovementCertificate`.
- Registry admission: `src/farmbench/tools/registry.ts#availableToolsForState`; livestock mutations gated on `hasDomain(state,'livestock')`.
- Treatment/withdrawal: `src/farmbench/engine/livestock-health.ts#recordTreatment`, `#checkLivestockSaleAllowed`.
- Disposal: `src/farmbench/engine/waste-system.ts#chargeWasteDuty`, `src/farmbench/engine/predation.ts#chooseDisposalMethod`.

Every audited trigger is a live tool or Night path, not prose.

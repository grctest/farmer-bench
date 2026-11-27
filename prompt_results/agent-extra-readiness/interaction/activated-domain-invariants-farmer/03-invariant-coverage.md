# Stage 3 — Invariant coverage

Persona step: confirm `assertStateInvariants` validates newly active domains rather than skipping them.

## Source-verified hub

`src/farmbench/engine/state/invariants.ts#assertStateInvariants:104-178` calls, in fixed order: `assertClock`, `assertUniqueIds`, `assertMachineInstallSeam`, `assertNonNegative`, `assertFinance`, `assertLand`, `assertCropAnimalCareState`, `assertDrainageState`, `assertDiversifiedState`, `assertLivestock`, `assertPoultry`, `assertPredation`, `assertApiaryContracts`, `assertStorageAssignments`, `assertStructureReferences`, `assertManureStorageState`, `assertComplianceState`, `assertSoils`, `assertCropStands`, `assertHerdWorkState`, `assertCareLedgers`, `assertSensingMarketingWaterState`, `assertFoundationSeams`, `assertAdvancedSystemsState`, `assertExpansionState`, `assertCoopState`, and more. Optional seams return early when absent, which keeps standard runs valid.

Domain mapping:
- farm → `assertSoils`, `assertCropStands`, `assertFieldChemicalState`, `assertLand`
- livestock → `assertLivestock`, `assertPoultry`, `assertPredation`, `assertHerdWorkState`, `assertCareLedgers`
- apiary/bees → `assertApiaryContracts`, apiary checks inside `assertLivestock`
- machinery → `assertMachineInstallSeam`, `assertShopState`, `assertNonNegative`
- storage → `assertStorageAssignments`, `assertStructureReferences`, `assertBinEntryState`
- manure → `assertManureStorageState`, `assertComplianceState`
- aquaculture → pond checks inline in `src/farmbench/engine/state/invariants-extra.ts#assertExpansionState:194-228` (unique pond ids, `healthPct`, `survivalPct`, `acres`, fingerling cap)

Live callers: `facade.ts#createRun:185`, `restoreRun:245`, `endPhase:306-309`, `tick.ts#runTick:102-104`.

## What works / what is broken

- **Works**: validators are unconditional hub calls; they do not depend on the initial active-domain set. Activating a domain later still routes its state through the same hub.
- **Broken / missing**: no dedicated `assertBees` validator is named in the hub — bee state is checked via apiary/herd validators. Coverage exists but is not domain-labelled, so a bee-specific corruption may be reported under an apiary/livestock code.
- **Fix**: extract pond checks from `assertExpansionState` into `assertAquacultureState` and bee checks into `assertBeesState`, and call both explicitly from the hub; this improves failure attribution without changing validation semantics.

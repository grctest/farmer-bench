# Stage 6 — Per-domain seam matrix

Persona step: for each real optional domain, record validator, opportunity and night-effect coverage. Evidence is source-verified unless noted.

| Domain | Activation source | Validator in `assertStateInvariants` | Opportunity lever(s) | Night effect |
|---|---|---|---|---|
| farm | always (`active-domains.ts:12`) | `assertSoils`, `assertCropStands`, `assertFieldChemicalState`, `assertLand` | `crop`, `forage`, `perennial`, `soil_test` | `createAgronomySystem` every tick; `irrigation_timer` in `runNightAutomations` proposes `irrigate_run` |
| livestock | `state.livestock.length > 0` | `assertLivestock`, `assertPoultry`, `assertPredation`, `assertHerdWorkState`, `assertCareLedgers` | `herd`, `dairy`, `poultry`, `livestock_processing`, `sell_cull` | `createLivestockSystem` (`systems.ts:192-194`); no `runNightAutomations` domain branch |
| apiary | `state.apiary.length > 0` | `assertApiaryContracts` + apiary checks in `assertLivestock` | `bees`, `pollination_contract` | `createApiarySystem` (`systems.ts:195-197`); no `runNightAutomations` domain branch |
| bees | same as apiary (`:17`) | none named `assertBees`; covered via apiary checks | `bees` (same lever) | same as apiary; no distinct capability row |
| machinery | `state.machinery.machines.length > 0` | `assertMachineInstallSeam`, `assertShopState`, `assertNonNegative` | `bootstrap_machine` (gated only on cash>0, bug) | `createMachinerySystem` (`systems.ts:199-202`), wear/breakdown/lay-up/notice passes |
| storage | `state.structures.length > 0` | `assertStorageAssignments`, `assertStructureReferences`, `assertBinEntryState` | `storage` | `advancePostharvestNight`, storage spoilage/quality ticks; no `runNightAutomations` branch |
| manure | MMP `initialFiledAt` | `assertManureStorageState`, `assertComplianceState` | `digester` (gated on herd/fields, not actual digester) | manure night passes in `manure-management`/`manure-storage`; no `runNightAutomations` branch |
| aquaculture | pond count | pond checks inline in `assertExpansionState:194-228` | `pond` (gated on fields+cash, not ponds) | `advanceAquacultureNight` (`systems.ts:122-132,198`) |

Runtime-probed (seed 1): only farm, livestock, apiary, bees, machinery and storage were active in the pivot probe; their `activeDomains` and observation slices matched. Manure/aquaculture rows are source-verified only — those domains were not activated in a probe.

## Interpretation

Every real domain has at least one validator and at least one opportunity lever, and most have a night effect from *some* tick system. The gap is that `runNightAutomations` itself is rule/asset-driven, so "standing night automation coverage" is not conditional on domain activation, and three domains (bees, machinery, manure/aquaculture opportunity gating) have label/gating defects. No domain is completely "stored but invisible" in the sense of having zero validator/opportunity/night effect.

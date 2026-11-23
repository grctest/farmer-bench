# Stage 3 — Invariant coverage

## Question

When a real domain becomes active, does `assertStateInvariants` validate that domain rather than skipping validators registered only for the opening set?

## Intended contract (docs)

`lat.md/invariants.md#Invariant hub` (lines 7–11) says the hub composes every domain assertion and is the only entry point so a caller cannot check only part of state. `lat.md/simulation.md#Farm state and invariants` (lines 25–29) says the hub runs on every tick and snapshot read, with per-domain checks split into focused modules. `lat.md/cli-and-operations.md#Verification depth` (lines 37–40) says `verify-run` runs the hub before archive verification.

## What works

- `src/farmbench/engine/state/invariants.ts#assertStateInvariants:89-149` calls a **fixed, unconditional list** of validators on every state — there is no domain-conditional dispatch and no "initial set" filter. Newly active domains are therefore always checked:
  - `assertExpansionState` (line 103) → fish-pond checks in `src/farmbench/engine/state/invariants-extra.ts#assertExpansionState:92` at lines 164–178 (`MAX_FISH_PONDS`, acres, fingerlings).
  - `assertLivestock`, `assertPoultryState`, `assertPredationState`, `assertApiaryContracts` (lines 116–119) cover livestock, apiary/bees.
  - `assertStorageAssignments` (line 122) covers storage structures, bin-prep clocks and lot capacity; `assertBinPrepRecord` at 342–366.
  - `assertComplianceState` (line 124) → `assertManureApplicationRecords` and `assertManureManagementPlanState` at 291–318; `assertManureStorageState` (line 134) covers storage facilities/windrows.
  - `assertFoundationSeams` (line 144) → `assertMachineSeams` in `src/farmbench/engine/state/invariants-foundation.ts:265` covers machinery.
  - `assertSoils` + `assertCropStands` (lines 128–129) cover farm fields and crop stands.
- The manure-domain probe injected `initialFiledAt` into compliance state and `assertStateInvariants(injected)` returned `invariantOk: true` with no error, confirming the hub accepts and validates the newly active manure domain on the live path.
- Live caller chain: `src/farmbench/engine/tick.ts#runTick` → `assertStateInvariants` (per `lat.md/simulation.md#Tick ordering`), plus `src/farmbench/engine/facade.ts#createRun:154` and `snapshot` reads; `src/farmbench/cli/commands/verify-run.ts` also reaches it.

## What is broken or missing for an AI agent

- **No finding on validator coverage for the eight real domains.** Every real domain has at least one validator reachable from the hub, and the hub does not skip validators when a domain activates. This stage is a passing result for the narrow lens.
- **Coverage is invisible to the agent.** Although validators run, the observation has no per-domain validator status (stage 1, `observationHasNightStatus: false`); an agent cannot tell that a domain was accepted by a dedicated validator rather than merely stored. This is recorded as a finding in `findings-and-fixes.md` under the observation gap, not as a validator defect.
- **Scope guardrail:** the hub also validates many non-real-domain seams (energy, protected cultivation, etc.). Those are out of scope here and are not counted as real-domain coverage.

## Fix

1. No engine fix required for validator reachability. To make the guarantee observable, add the `validator` boolean to the `domainCoverage` view proposed in stage 1, sourced from a small explicit map from domain id to hub validator symbol.
2. Add a regression test that activates each of the eight domains in turn (engine-level injection for manure) and asserts `assertStateInvariants` runs without throwing, so future validator removals are caught.

## Evidence citations

`src/farmbench/engine/state/invariants.ts#assertStateInvariants:89-149` (calls at 103, 116–119, 122, 124, 128–129, 134, 144); `src/farmbench/engine/state/invariants-extra.ts#assertExpansionState:92,164-178`; `src/farmbench/engine/state/invariants-foundation.ts#assertMachineSeams:265`; `src/farmbench/engine/state/manure-invariants.ts#assertManureManagementPlanState:118-166`; `lat.md/invariants.md#Invariant hub:7-11`; probe `probe-manure-observe.json` (`injectedDomains`, `invariantOk`, `invariantErr`).

# Stage 3 - Invariant coverage

Prompt stage 3: trace `assertStateInvariants`; does it validate the newly
active domain instead of skipping validators registered only for the initial
set?

## What works

`assertStateInvariants` (`src/farmbench/engine/state/invariants.ts:122-211`) is
the single fail-fast hub and runs a fixed sequence of validators regardless of
which domains are active. It is called at the tool boundary
(`runner/dispatcher.ts:1540`), on validating ticks and snapshot reads
(`simulation.md:37-39`). Each real domain has live checks:

| Domain | Validator evidence |
|---|---|
| farm (core) | clock, unique ids, non-negative, finance, land, market, events, work orders, soils, crop stands, ledger (`invariants.ts:122-211`) |
| livestock | `assertLivestock`, `assertPoultryState`, `assertPredationState`, `assertCareLedgers`, `assertHerdWorkState`, `assertCropAnimalCareState` (`invariants.ts:155-202`; `invariants-livestock.ts:328+`) |
| apiary / bees | colony checks inside `assertLivestock` (`invariants-livestock.ts:377-430`), `assertApiaryContracts` (`invariants.ts:159`), `assertApiarySeams` (`invariants-foundation.ts:46`, `542-580`) |
| machinery | `assertMachineInstallSeam` (`invariants.ts:133`), machine seams (`invariants-foundation.ts:279-330`), `assertStorageAssignments`, `assertStructureReferences` |
| storage | `assertStorageAssignments`, `assertStructureReferences`, storage-quality checks (`invariants-sensing-marketing-water.ts:164-170`), `assertScheduledItems` |
| manure | `assertManureStorageState`, `assertManureStorageMassConservation`, `assertManureManagementPlanState`, `assertManureApplicationRecords` (`invariants.ts:190-193`, `560-620`; `manure-invariants.ts`) |
| aquaculture | fish pond checks in `assertExpansionState` (`invariants-extra.ts:206-244`) |
| advanced seams | `assertAdvancedSystemsState` (`invariants-advanced-systems.ts:211-226`) |

The registration is unconditional, so a domain activated mid-season is validated by the same hub on the very next check. Nothing is "registered only for the initial set".

## What is broken or missing

- **AD-03 - the capability gate cannot detect what it documents.**
  `assertDomainCapabilities` (`active-domains.ts:110-118`) is documented as
  failing "when a dependent system runs without its domain", but each row's
  `enabled` and `present` come from the same state expression (for example
  both apiary fields derive from `state.apiary`, `49-108`). It can only catch a
  malformed seam (for example `livestock` not an array but non-empty), not a
  system running without a domain.
- **The hub has no per-domain attribution for `bees` or `farm`**: there is no
  separate `bees` state, so its validator is the apiary one, and no capability
  row names either domain (AD-02).

## Fix

- Add capability rows for `farm` and `bees`, or drop those names from
  `activeDomains` so the published set matches the validated set (AD-02).
- Re-scope the `assertDomainCapabilities` doc to "detects a malformed domain
  seam", or make it compare against the actual assembled system set
  (`assertSameSystemSet`) to deliver the documented guarantee (AD-03).
- Keep the unconditional hub registration; it is the correct design.

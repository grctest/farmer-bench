# Stage 3 — Invariant coverage

**Question (prompt §3.3, §4):** trace `assertStateInvariants`; does it validate
the newly active domain instead of skipping validators registered only for the
initial set?

**Verdict:** WORKS (hub) / BROKEN (capability guard)
**Evidence:** source-verified; runtime-probed: none.

## What works

`src/farmbench/engine/state/invariants.ts#assertStateInvariants` (:127–240) is
the single hub and is on the live path with real callers:

- `src/farmbench/engine/tick.ts:117` — every tick;
- `src/farmbench/runner/dispatcher.ts:1620` — every committing tool call;
- `src/farmbench/engine/scheduler/index.ts:1578` — scheduler commit;
- `src/farmbench/engine/effects.ts:115`, `src/farmbench/engine/facade.ts`
  (:218, :278, :333, :382), `src/farmbench/persistence/snapshot-storage.ts:354`,
  `src/farmbench/persistence/run-store.ts:1054`, `run-manifest.ts:114`,
  `cli/commands/verify-run.ts:28`.

Per-domain coverage at the hub (each delegated call is an unconditional line in
the hub, and each module returns early only when its optional seam is absent):

| Domain | Hub validators (call site in `invariants.ts`) |
|---|---|
| farm | `assertSoils` (:188), `assertFieldChemicalState` (:189), `assertCropStands` (:190), `assertLand`, `assertLeaseRentObligations`, `assertGridQualityState` (:231) |
| livestock | `assertLivestock` (:162), `assertPoultryState` (:163), `assertPredationState` (:164), `assertForageState` (:197), `assertCareLedgers` (:208), `assertHerdWorkState` (:207), `assertCommunityEquipmentLoans` (:192) |
| apiary / bees | `assertLivestock` (:162 — iterates `state.apiary` colonies and checks mite/queen/placement fields at `invariants-livestock.ts:566–613`), `assertApiaryContracts` (:165) |
| machinery | `assertUniqueIds` machines (:1357–1365), `assertMachineInstallSeam` (:133, defined :1487), `assertStructureReferences` (:171), `assertWorkOrders` (:177), `assertInfrastructureState` (:233) |
| storage | `assertStorageAssignments` (:170 — bin prep, wet-holding clock, capacity), `assertStructureReferences` (:171), `assertInfrastructureState` (:233) |
| manure | `assertComplianceState` (:173 → manure application records + MMP via `manure-invariants.ts`), `assertManureStorageState` (:200), `assertManureStorageMassConservation` (:201), `assertExtendedSubSeams` (:232 — `manureVariances`) |
| aquaculture | `assertExpansionState` (:148), which validates `extendedSystems.aquaculture.ponds` cap, unique ids and health/survival/growth bounds (`invariants-extra.ts:222–255`) |

This matches `lat.md/invariants.md#Invariant hub`: the hub is the only entry
point and optional seams return early, so standard openings stay valid.

## What is broken or missing

- **`assertDomainCapabilities` is a tautology** (finding **F4**). Its live
  callers are `facade.ts#createRun` (:220) and the other facade boundaries
  (:280, :334, :384). It throws only when
  `capability.enabled && !capability.present` (active-domains.ts:155–163), but
  `enabled` is `activeDomains(state).includes(domain)` (:52–53) and `present`
  is the *same* state predicate used by `activeDomains` — e.g. livestock
  `enabled = state.livestock.length > 0`, `present = Array.isArray(state.livestock)`
  (:56–59); manure and aquaculture use literally the same expression for both
  (:80–95). No reachable `FarmState` can satisfy `enabled && !present`, so the
  documented guard ("fails if a dependent system runs without its domain",
  `lat.md/state-model.md#Active domains`) cannot detect that failure. A newly
  active domain is therefore never checked for having an independent proving
  seam beyond the activation predicate itself.
- **No meta-coverage check.** Nothing asserts "every domain in
  `activeDomains(state)` has a validator that touched its seam". The hub's
  coverage is per seam, so a future domain that reuses an existing activation
  predicate with no validator would pass silently. This is preventive rather
  than a current failure — the current eight domains are all covered above.
- The capability guard is absent from the dispatcher commit path (dispatcher
  imports `activeDomains`/`hasDomain` but not `assertDomainCapabilities`,
  dispatcher.ts:15), so per-tick mutation boundaries rely on the hub alone.

## Fix pointers

- Give `domainCapabilityMap` an independent `present` signal (e.g. a distinct
  proving seam supplied by the dependent system, not derived from
  `activeDomains`) so `assertDomainCapabilities` can actually fail when a domain
  is enabled without configuration (F4).
- Add a hub-level meta-check: for each `activeDomains(state)` entry, assert at
  least one registered validator/module touched its seam, with an explicit
  exemption table for `farm`/`bees`.

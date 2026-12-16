# Stage 3 - Invariant coverage

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

`src/farmbench/engine/state/invariants.ts#assertStateInvariants` is the single hub and delegates per domain:

- **farm / cross-cutting**: schema version, clock/day/phase consistency, unique ids across twelve collections, non-negative safe integers, ledger cash equal to `finance.cashCents`, term loans, work-order coupling (`lat.md/invariants.md#Invariant hub`).
- **livestock / apiary**: `assertLivestock` and `assertApiaryContracts` (`src/farmbench/engine/state/invariants-livestock.ts`).
- **machinery / storage**: unique machine/operator ids and inventory seams (`assertInventorySeams` in `src/farmbench/engine/state/invariants-foundation.ts`), infrastructure (`assertInfrastructureState`).
- **manure**: `assertManureStorageState` and `assertManureStorageMassConservation` (`src/farmbench/engine/state/manure-invariants.ts`).
- **aquaculture**: pond checks inside the extended/diversified validators (`src/farmbench/engine/state/invariants-extra.ts`, ponds read at 206).
- **compliance / waste / water / advanced systems**: dedicated asserts (invariants.ts:123-201).

The hub runs on every Night close and on snapshot reads (`lat.md/simulation.md#Farm state and invariants`), and each module returns early when its optional seam is absent, so standard states stay valid.

## What is broken or missing

- Coverage is per seam, and the hub can only check shapes it knows: no check ties an active domain to the presence of its validator seam (for example `manure` is active on a filed MMP, but storage records are a different seam).
- The greenhouse validator is wired separately from advanced systems (correct), but that split is easy to miss when adding a domain.

## Fix

- Add a meta-check: for every domain in `activeDomains(state)`, assert at least one registered validator touched its seam (or a documented exemption), so a new domain cannot ship without validation.

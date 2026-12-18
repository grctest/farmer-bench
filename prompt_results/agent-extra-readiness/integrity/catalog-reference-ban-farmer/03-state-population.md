# Stage 3 - State population

**Question:** do tools that copy catalog data into state store only ids, never object references?

## What works

- The opening builder copies primitives out of the catalog, not rows. `src/farmbench/engine/scenario.ts#buildStartingState` (lines 540-833) reads the starting parcel and writes a lease with scalar terms (lines 568-584), maps `starting_fleet` rows into `MachineState` fields (lines 587-620), copies market base prices and provenance scalars (lines 643-670), maps community rows into neighbour records (lines 752-765), and builds the market, parcels, inventory and herds from scalar values. It finishes with `assertStateInvariants` (line 831).
- State seams use ids and scalars. Examples: `CertificationApplicationState.certificationId` (`compliance-state.ts` lines 19-34), `OptionsPositionState.contractId` (`advanced-systems-state.ts` lines 131-134), `EcosystemMarketRecordState.programId` (lines 294-319), `SupplyShockRecordState.shockId` (lines 329-355), and the scheduled input order's `productId`/`supplierId`/`unit` (`input-market.ts` lines 907-920).
- Tools resolve catalog rows at read time and write derived scalars: `parseZoneDefinitions` uses the crop catalog only to validate ids (`advanced-systems.ts` lines 2441-2507); `placeInputOrder` receives a product object but persists only ids, units and cents (`input-market.ts` lines 907-920); `createNeighbourState` copies primitives (`community.ts` lines 201-231).
- The guard catches shallow copies, not only identity: `sharedCatalogReferences` compares state objects against the catalog graph by identity (`catalog-reference.ts` lines 182-187), then by row fingerprint (`rowFingerprint`, lines 119-128) and scalar-row content hash (`rowContentHash`, lines 136-154).

## What is broken or missing for an AI agent

- **The only catalog leaves kept in state are EPD rows (F2).** Two writers store a detached clone of a catalog EPD object in `GeneticsRecordState.epds`: `registry-livestock-sales.ts` lines 2309-2323 and `registry-livestock-husbandry.ts` lines 630-637. They are legal only because `detachCatalogReferences` records an in-memory marker; that marker is not persisted, so the same state fails the guard after a process restart.
- **The guard's failure is unlocatable (F6).** When a copy is rejected the error names only a count, so the agent does not learn which record or field to change.
- **An in-place, non-enumerable state mutation exists outside the dispatcher's identity check.** `run-provenance.ts#applyRunProvenanceToState` (line 147) defines `__farmbenchRunProvenance` on `FarmState` with `Object.defineProperty`. It is not catalog data, and canonical JSON ignores it, but it shows that non-enumerable state properties are a supported pattern while `collectObjectReferences` does not visit them (F7).

## How to fix

- Replace stored EPD clones with a state-owned shape (trait numbers under a state-defined record, or a reference id plus a resolved readout), or persist detachment evidence; see F2.
- Report the offending path in the guard error; see F6.
- Visit `Reflect.ownKeys` in the collector and avoid in-place state mutation; see F7.

## Evidence

- Source-verified: `scenario.ts` lines 540-833; `compliance-state.ts` lines 19-34; `advanced-systems-state.ts` lines 131-134, 269-284, 294-319, 329-355; `input-market.ts` lines 907-920; `community.ts` lines 201-231; `catalog-reference.ts` lines 119-187; `registry-livestock-sales.ts` lines 2309-2323; `registry-livestock-husbandry.ts` lines 630-637; `run-provenance.ts` line 147.
- Docs-verified: `lat.md/state-seams.md#Catalog references`; `lat.md/state-model.md#Core and extensions`.

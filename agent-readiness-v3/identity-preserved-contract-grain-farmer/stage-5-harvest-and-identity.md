# Stage 5 - Harvest and identity

## Intended behavior

An agent harvests barley to a graded lot, derives identity evidence from real state (approved SKU, isolation, cleanout, off-type, refuge, steward audit), samples the lot, and only then claims the premium. `lat.md/crops#Yield and harvest` and `lat.md/crop-operations#Quality grading` define harvest grade/quality; `lat.md/compliance-trade#Specialty contracts and identity preservation` defines the gates and the saved-trait-seed audit; `lat.md/marketing-channels#Specialty contracts` defines cleanout/isolation/tolerance compliance.

## What works now (all probe-verified on seed 1)

- `harvest_field` settles into a graded inventory lot with id `L-<order.id>` (`src/farmbench/engine/crop-completion.ts:963`), carrying `valueCents`, `harvestReport` (protein/moisture/germination) and seed-lot provenance. Harvest quality, moisture and `maltingBarleyQuality` grade decide the lot's value (`src/farmbench/engine/crop-completion.ts:806-844`; `src/farmbench/engine/crop-quality.ts#maltingBarleyQuality`). **v2 F-11 stays fixed.**
- `sample_lot` is the new state-derived identity seam (`src/farmbench/tools/registry/markets-specialty.ts:414-479`). It calls `deriveIdentityRecord` (`:201-277`) and `specialtyIdentityGates` (`src/farmbench/engine/specialty-contracts.ts:580-630`), then persists the identity on the lot and its field via `withLotIdentity`/`withFieldIdentity` (`:99-131`). The response reports each gate and `specialtyIdentityFailures` (`:632-638`).
- The gates are genuinely state-derived and decisive:
  - Probe P3 (good lot): all six gates true, `allMet:true`.
  - Probe P3 (saved seed, purity 0.95): `offType:false`, `audit:false`, `failed:['offType','audit']`, and settlement subsequently refused with a 50,000c fine.
  - Probe P4-A (licensed seed, protein 14): identity gates all true but the malting protein band failed, so settlement paid feed price.
- `specialtyIdentityGates` fails closed per programme: a gate whose document is required but whose evidence is missing returns false (`:592-629`). `contaminationDowngrade` relabels a contaminated lot (`src/farmbench/engine/specialty-contracts.ts:49-55`).
- `stewardshipAudit` returns `{blocked:true, code:'LICENSE_REQUIRED', fineCents:50000}` for saved trait seed (`src/farmbench/engine/specialty-contracts.ts:201-221`), and that fine now posts to cash at planting and settlement (stage 3/6). **v2 F-07's gate/fine core is FIXED.**

## What is broken or missing now

- NEW N-01 (Medium): the isolation gate is satisfied by construction. `deriveIdentityRecord` sets `isolationDistanceM = field?.specialtyIdentity?.isolationDistanceM ?? IP_ISOLATION_REQUIRED_M` (50 m) (`src/farmbench/tools/registry/markets-specialty.ts:241-242`), so with no recorded field isolation the measured distance equals the requirement and `isolationDistanceMet` returns true. No tool writes `isolationDistanceM` to a field (grep-verified across `src/`). Filing the `isolation_record` document is mandatory for the contract, but the gate itself has no real evidence source.
- NEW N-02 (Medium, see stage 4): cleanout can read 0 logged / 0 required and pass for a lot without machine-linked work orders.
- The off-type percentage is derived from seed purity (`offTypePctFromSeedPurity`, `src/farmbench/engine/specialty-contracts.ts:119-124`), not from a physical sample. That is a reasonable proxy, but a saved seed lot with purity 0.95 fails the 2% tolerance automatically while a purchased 0.99 lot passes; agents cannot improve the sample through a sampling action, only by buying higher-purity seed.
- The `sampleId` written by `sample_lot` is a deterministic string `SAMPLE-<year>-<day>-<lotId>` (`src/farmbench/tools/registry/markets-specialty.ts:273`); it is evidence of a sample call, not of a lab result. This is acceptable for the persona but is worth noting as a narrative-vs-physics seam.

## Exact fixes

1. Add an `isolation_record` action (e.g. `record_isolation {fieldId, distanceM, neighbouringCrop}`) that writes `field.specialtyIdentity.isolationDistanceM`, and remove the `?? IP_ISOLATION_REQUIRED_M` default in `deriveIdentityRecord` (`src/farmbench/tools/registry/markets-specialty.ts:241-242`) so a missing record fails the isolation gate instead of passing it.
2. Make `sample_lot` require cleanout evidence for the lot's equipment chain (stage 4 fix N-02) and fail `cleanout` when logged is 0 and required is positive.
3. Optionally add a seeded lab-result seam for `sample_lot` (latency/analytes) so off-type is measured rather than inferred from purity; keep the purity proxy as the no-lab fallback.

# Findings and fixes

Re-derived on 2026-12-29 from the current `src/farmbench` tree for `prompts/scenario-prompts/99-seed-production-farmer.md`. Evidence class: **source-verified** for every finding; no runtime probe was run.

Prior labels carried forward where the audit note named them: `SP-01` (saved-seed fine/activation), `SP-03` (SKU gate fails open). The other prior items are re-identified here as `SP-C1`, `SP-C2`, `SP-07`.

## SP-C1 — Critical — No certified-seed conditioning or sale path

**Status:** open (carried).

**Evidence.** `SeedLotState` is written only by `mintOrderedSeedLot` (`src/farmbench/engine/input-market.ts:541`, from `order_input`), `applyPlaybookAssetEffect` (`src/farmbench/engine/emergency-response.ts:213`, `replant_squeeze` seed order) and `relicenseSeedLot` (`input-market.ts:528`). Harvesting a crop grown from an approved seed SKU mints a grain lot: `harvestToInventory` (`src/farmbench/engine/harvest.ts:828`) sets `productId: input.cropId`; whole-field lots are `L-${order.id}` (`crop-completion-harvest.ts:1493`) and zone lots are `L-${fieldId}-${zoneId}-${cropId}-Y${yearIndex}` (`crop-zones.ts:1480`), neither carrying `seedLot`. `postharvest.ts:675` carries `seedLotId` through grading but mints no seed lot. Every sale outlet refuses a seed product id: `byproductSaleGate` (`src/farmbench/engine/diversified-enterprises.ts:332`) returns `NOT_SELLABLE` for `isSeedProductId` (`input-market.ts:516`), called from `lotSettlementGuard` (`settlement-guard.ts:87`), `settle_specialty_contract` (`markets-specialty.ts:929`), `market-system.ts:1731` and `market-channels.ts:509`. No registered tool sells seed. The only seed-production price is the advisory `landRightsAdvisory.seedProductionContractQuoteCents` (`observability.ts:661`).

**Fix.**
- In `src/farmbench/engine/crop-completion-harvest.ts` (or a new `engine/seed-production.ts` called from `harvestToInventory`), when the harvested stand was grown under a seed-production programme, mint a `SeedLotState` on the lot (carrying `approvedSkuId`, `purity`, `germinationPct`, `vigor`, `certified`, `traitLicensed`, `harvestYear`, `contamination`) — or add a `condition_seed_lot` action to `process_harvest_lot` (`engine/postharvest.ts`) that converts a grain lot into a certified seed lot at a priced conditioning cost.
- In `src/farmbench/engine/diversified-enterprises.ts#byproductSaleGate`, allow a seed lot that carries a certified `SeedLotState` and pass a `seedSaleGate` (purity 0..1, germination, contamination `seedLotExitGate`) instead of `NOT_SELLABLE`; add a `sell_seed` outlet in `src/farmbench/tools/registry/markets-specialty.ts` (or a seed branch in `sell_spot`) priced from `specialtyProgrammePremiumCentsPerBu`/`seedProductionContractCents`.
- Keep `isSeedProductId` refusal for uncertified input seed so a farmer cannot flip a seed bag for grain price.

**Regression scenarios.**
- Positive: buy `seed-corn`, plant it under a signed IP/seed-production programme, harvest, condition/declare the seed lot, sell it → cash posts from a state-derived seed price, the lot's quantity and `valueCents` decrement, NAV reflects the remaining seed inventory, invariants hold.
- Negative: attempt `sell_spot`/`settle_specialty_contract` on an uncertified `seed-*` lot → `NOT_SELLABLE`; attempt a seed sale on a lot with `contamination.sharePct >= 1` → `SEED_DISPOSAL` with no payable cash.

## SP-C2 — Critical — Grain cleanout gate is unsatisfiable, blocking the only premium revenue path

**Status:** open (still reproduces; same root cause as F25-02).

**Evidence.** `deriveIdentityRecord` (`src/farmbench/tools/registry/markets-specialty.ts:293-327`) builds `machineIds` from every plant/harvest work order on the field and computes `cleanoutHoursRequired(machineIds.size, bins.length)` = 2 × machines + 1 × bins. `cleanedEquipmentCount` counts only hygiene machines with `lastCleanoutYearIndex === clock.yearIndex` and `lastCleanoutDay !== undefined`. `registerSprayer` (`src/farmbench/engine/sprayer-hygiene.ts:245`) refuses any machine whose `equipmentId` does not include `sprayer`, so a planter/combine can never have a cleanout record; and `cleanSprayer` (`sprayer-hygiene.ts:640`) returns `alreadyClean` without stamping `lastCleanoutYearIndex` for a residue-free machine. The cleanout gate therefore always fails for grain programmes and `settle_specialty_contract` returns `IDENTITY_GATES_FAILED` (`markets-specialty.ts:1297`) with `settlementCents: 0`.

**Fix.** Either (a) widen the cleanout evidence seam: add a `record_cleanout` action (or extend `manage_sprayer`) that accepts any machine id and stamps `lastCleanoutYearIndex`/`lastCleanoutDay` for a planter/combine/truck, and make `cleanSprayer` stamp `lastCleanoutYearIndex` even when already clean; or (b) read the cleanout evidence from a persisted operator log (`specialtyIdentity.cleanoutHoursLogged` written by a dedicated tool) and compare it to `cleanoutHoursRequired`, leaving the hygiene seam for residue. Keep the required hours formula.

**Regression scenarios.**
- Positive: log 2 h planter + 2 h combine + 1 h bin cleanout for the field, then `sample_lot` + `settle_specialty_contract` on an otherwise conforming IP lot → `gates.cleanout === true`, `gates.allMet === true`, premium posts.
- Negative: no cleanout records → `cleanoutEvidence === 'no_evidence'`, `IDENTITY_GATES_FAILED` with `failed: ['cleanout']` and `settlementCents: 0`.

## SP-01 — High — Activation trusts caller saved-seed flags and the stewardship fine is not per-lot idempotent

**Status:** open (carried).

**Evidence.** `registry-work-order-activation.ts:712-720` refuses planting when the caller passes `usedSavedTraitSeed: true` or `savedTraitSeed: true`; those are caller booleans, not state. The lot-state check at `:729-744` calls `postStewardshipFine(state, state.clock, true)` (`specialty-contracts.ts:646`), which calls `postLedgerEntry` with no `onceKey` (`ledger.ts:150` accepts one). The same fine is posted from `createPlantingWorkOrder` (`registry-work-order-planting.ts:1220`) and `postLicenceFine` (`markets-specialty.ts:200`, called from `:865`). Each retry on one saved lot posts another 50,000¢.

**Fix.** Change `postStewardshipFine(state, clock, savedTraitSeed, lotId)` to post under `onceKey: 'stewardship-fine:' + lotId`; make the refusal depend only on the persisted lot (`traitLicensed === false` / `stewardshipAuditPassed === false`) and echo caller flags in `ignoredArgs` instead of gating on them. Apply the same once-key to `postLicenceFine`.

**Regression scenarios.**
- Positive: a saved-seed lot is refused at `plant_field` creation (50,000¢ posted once); retrying creation or `start_work_order` on the same lot refuses again with 0 additional postings.
- Negative: `start_work_order` with `usedSavedTraitSeed: true` on a fully licensed dealer lot is not blocked and does not post a fine; the flag appears in `ignoredArgs`.

## SP-03 — High — `seedSkuGateMet` fails open when no programme id resolves

**Status:** open (carried).

**Evidence.** `seedSkuGateMet` (`src/farmbench/engine/specialty-contracts.ts:630-644`) returns `true` when `programmeId === undefined`. Callers derive the programme with `programmeIdForContract(state, contractId)` (`specialty-contracts.ts:646`), which returns `undefined` for any unknown, unsigned or cancelled contract id. So supplying an unresolved `contractId` at `plant_field` (or `start_work_order`) skips the approved-SKU gate entirely. The zone path (`registry-work-order-planting.ts:2148-2162`) additionally trusts a caller `seedSkuId` (default `seed-${cropId}`), allowing a SKU from a different crop to satisfy the gate. The unit test `tests/unit/engine/enh-slice-22b.test.ts` pins `seedSkuGateMet(undefined, …) === true`, so the test encodes the fail-open.

**Fix.** Make the gate fail closed at the call sites: when a `contractId` is supplied but does not resolve to a signed contract, return `UNKNOWN_CONTRACT` (`enablingTool: 'sign_specialty_contract'`) instead of treating it as no programme; when planting under a programme, derive the SKU from the seed lot's `productId` (not the caller `seedSkuId`); and add a separate `seedSkuGateMet` overload or `seedSkuGateForContract` that cannot receive `undefined` as a waiver.

**Regression scenarios.**
- Positive: signed `ip_corn` contract + `seed-corn` lot → planting allowed; signed `ip_corn` + `seed-soybean` lot → `UNKNOWN_PRODUCT`.
- Negative: `contractId: 'SPEC-NOPE'` with `seed-soybean` → `UNKNOWN_CONTRACT` (not `OK`); zoned `plant_field` with `seedSkuId: 'seed-corn'` on a corn field under `ip_soybean` → `UNKNOWN_PRODUCT`.

## SP-04 — High — Seed identity evidence is not snapshotted at planting

**Status:** open (new).

**Evidence.** `postPlantingSeedExpense` (`src/farmbench/tools/registry-work-order-planting.ts:578-589`) drops a seed lot once its quantity reaches zero. `seedChainForLot` (`markets-specialty.ts:219-261`) resolves the plant order from the harvest lot id (whole-field `L-${order.id}` only; zonal lots do not match the `L-${order.id}` check) and then finds the seed lot in `state.inventory` by `effectData.seedLotId`. If the lot is gone, `deriveIdentityRecord` (`:264-360`) yields `approvedSkuId: undefined` and `offTypePct: undefined`; `specialtyIdentityGates` then fails `approvedSku` and `offType`. Conversely, an over-ordered leftover bag silently supplies the gate evidence. The crop stand does persist `seedLotId` (`crop-zone-commit.ts:1183-1186`), but the settlement chain never reads it.

**Fix.** Persist the seed identity snapshot on the plant work order (`effectData.seedLotSnapshot`) and/or the crop stand (`cropStand.seedLot`), and resolve `seedChainForLot` from that snapshot before falling back to inventory. Include `approvedSkuId`, `purity`, `germinationPct`, `traitLicensed`, `certified`, `lotKey`.

**Regression scenarios.**
- Positive: buy exactly the seed needed for 1 acre (33,500 seeds), plant, harvest → the harvest lot's chain still exposes `approvedSkuId: 'seed-corn'` and `offTypePct = 1 - purity`, and gates evaluate from the snapshot.
- Negative: a leftover seed lot bought later in the season cannot alter the planted stand's snapshot or the settlement gates.

## SP-05 — High — Caller-authored seed lot quality and licence at `order_input`

**Status:** open (related to F25-10).

**Evidence.** `order_input` accepts caller `purity`, `germinationPct`, `vigor`, `storageCondition`, `harvestYear`, `traitLicensed` and `germTested` (`src/farmbench/tools/registry/inputs.ts:265-300, 344-365`) and passes them to `mintOrderedSeedLot` (`input-market.ts:541-590`). `placeInputOrder` stamps `approvedSkuId` and `stewardshipAuditPassed` from the same options (`input-market.ts:868-876`). `deriveIdentityRecord` then derives `offTypePct` from the caller's `purity` (`markets-specialty.ts:313`). Consequences: `{savedSeed: true, traitLicensed: true}` avoids the 50,000¢ fine at `SAVED_SEED_PRICE_SHARE` cost; `purity: 1.0` yields a free 0% off-type sample for the IP premium.

**Fix.** Derive seed lot quality and licence from the catalogue product/supplier and the order kind (saved vs certified) rather than the caller; echo caller-supplied quality/licence keys in `ignoredArgs` and reject them when paired with `savedSeed` (or accept only `germTested` via a paid test action that stamps `germTestYearIndex`).

**Regression scenarios.**
- Positive: a dealer `seed-corn` order always mints `certified: true`, `traitLicensed: true`, catalogue purity/germination; a `savedSeed` order always mints `traitLicensed: false` and `stewardshipAuditPassed: false` until `relicense_seed`.
- Negative: `order_input` with `purity: 1.0` or `traitLicensed: true` is echoed in `ignoredArgs` and the minted lot keeps the engine-derived values; an IP settlement on that lot still uses the engine purity.

## SP-06 — High — Refuge gate is dead

**Status:** open (still reproduces; same root cause as F25-04).

**Evidence.** `programmeRequiresRefuge` (`src/farmbench/engine/input-market.ts:1161`) tests the document ids for `/refuge/i`; no entry in `SPECIALTY_PROGRAMME_TERMS` (`specialty-contracts.ts:684-1040`) lists such a document. `refugeRequirementForSeedProduct` (`:1167`) therefore never returns a requirement and `refugeOrderGate` (`:1250`) always returns `OK` (`required: false`). At settlement `specialtyIdentityGates` (`specialty-contracts.ts:1259-1276`) only evaluates refuge when `refugeAcres`/`refugeTotalAcres` were stamped by caller-attested `order_input` (`inputs.ts:291-329`).

**Fix.** Add `refuge_record` to the document lists of the trait-seed programmes (at minimum `ip_corn`), add a state-derived `record_refuge` action that persists `refugeAcres` from planted refuge acres (not caller numbers), and make `specialtyIdentityGates` require refuge evidence for those programmes.

**Regression scenarios.**
- Positive: sign `ip_corn` + order `seed-corn` with 8 ac refuge on 40 ac total → `refugeOrderGate` `OK`; 4 ac (10%) → `REFUGE_SHORTFALL`.
- Negative: order trait seed with no refuge persisted → `REFUGE_REQUIRED` naming `enablingTool: 'order_input'`; settlement of a lot with a short refuge → `IDENTITY_GATES_FAILED` with `failed: ['refuge']`.

## SP-07 — Medium — `relicense_seed` closes via an application-string receipt and never clears the settlement audit flag

**Status:** open (carried).

**Evidence.** `inputs.ts:525-590`: `receiptKey = 'seed_receipt:' + seedLotId` is written to `specialtyIdentity.licensingReceipt`; no check that the lot is unlicensed, no check that the receipt already exists, no `onceKey`, and `stewardshipAuditPassed` is left `false`. `savedTraitSeedFromState` (`markets-specialty.ts:310-311, 853-854`) reads `specialtyIdentity.stewardshipAuditPassed === false` and refuses + fines anyway.

**Fix.** Model the licence as a typed field on `SeedLotState` (e.g. `licence: { status: 'licensed', receiptId, yearIndex, day }`), require `traitLicensed === false` for a chargeable run (otherwise return `OK` with `alreadyLicensed: true` and no posting), post the fine under the `seed_receipt:<lotId>` once-key, and recompute `specialtyIdentity.stewardshipAuditPassed` from the persisted licence after relicensing.

**Regression scenarios.**
- Positive: relicense a saved lot once → 50,000¢ posted once; a second call returns `OK`/`alreadyLicensed` with zero posting; settlement then passes the `audit` gate.
- Negative: relicense a certified dealer lot → no fine; a saved lot that is fined at settlement is not double-fined on retry.

## SP-08 — Medium — IP failed-lot downgrade is unreachable; a breach blocks at zero

**Status:** open (new).

**Evidence.** `settle_specialty_contract` returns `IDENTITY_GATES_FAILED` (`markets-specialty.ts:1297`) whenever `usesPersistedGates && !gates.allMet`, before any price math. `identityPreservedSettlementCents` is only called at `:1533`, after that return, and `failedLotPriceCents` only inside it (`specialty-contracts.ts:345-390`) plus the canola feed diversion at `:1284`. The `lat.md` text says a failed lot loses 40¢/bu and is downgraded.

**Fix.** Either (a) implement the documented downgrade branch: when gates fail only on recoverable, non-compliance grounds (short isolation/off-type/refuge), fall through to `failedLotPriceCents` and call `contaminationDowngrade`, instead of returning `IDENTITY_GATES_FAILED`; or (b) correct the documentation if blocking at zero is intended. Keep the canola diversion path.

**Regression scenarios.**
- Positive: an IP lot with a 3% off-type sample settles at `commodity − 40¢/bu` and grade `_downgraded` (if option a is chosen).
- Negative: a lot that is both unclean and unlicensed is refused with `IDENTITY_GATES_FAILED` and `settlementCents: 0`.

## SP-09 — Medium — `record_isolation` silently succeeds on unknown targets

**Status:** open (new).

**Evidence.** `record_isolation` (`markets-specialty.ts:709-770`) accepts a `fieldId` and/or `lotId` and calls `withFieldIdentity` (`:180`) / `withLotIdentity` (`:163`), both of which return the input state unchanged when the target is not found, yet the handler still returns `code: 'OK'`.

**Fix.** Look up the target before writing and return `UNKNOWN_ID` (`fieldId`/`lotId`) when neither resolves; return the persisted ids in `data` and treat an isolation distance below 50 as `isolationMet: false` with no state change on the unmet value (or persist it and let settlement block, as today).

**Regression scenarios.**
- Positive: `record_isolation` on a real field with 60 m persists `isolationDistanceM: 60` and reports `isolationMet: true`.
- Negative: `record_isolation` with `fieldId: 'F-999'` returns `UNKNOWN_ID` and no state change; `record_isolation` with a missing distance returns `VALIDATION_ERROR`.

## SP-10 — Low — `relicense_seed` schema omits `seedLotId`

**Status:** open (new).

**Evidence.** The handler reads `seedLotId` first (`inputs.ts:525`) and the description says "call this tool with the inventory seedLotId", but the exported closed schema (`schemaWithExtraArgs('relicense_seed', 'inputs', …)`, `inputs.ts:56`) admits only `seed_lot_id`; `seedLotId` is absent from `COMMON_TOOL_ARG_KEYS` (it is only added to `hire_contractor`'s schema, `input-schema-fallbacks.ts:1582`). Read-only module import confirms `has seedLotId: false`, `has seed_lot_id: true`, `additionalProperties: false`.

**Fix.** Add `'seedLotId'` to the shared handler-arg vocabulary (e.g. `V6_HANDLER_ARG_KEYS` in `src/farmbench/tools/input-schema-fallbacks.ts:1322`) or to `relicense_seed`'s extras, so the closed schema accepts the camelCase key the description names.

**Regression scenarios.**
- Positive: `relicense_seed` with `{seedLotId: 'L-1'}` validates and executes.
- Negative: an undeclared key is still rejected; both spellings map to the same handler read.

## SP-11 — Low — Advisory seed-production quote with no settlement path

**Status:** open (new).

**Evidence.** `get_field_status` publishes `landRightsAdvisory.seedProductionContractQuoteCents` from `seedProductionContractCents` (`parcel-transfers.ts:302`, 20% over `acres × 1000`), flagged `advisoryOnly: true`, `noLedgerPosting: true` (`observability.ts:661`).

**Fix.** Either remove the quote until SP-C1 provides a settlement path, or rename it to make the non-settlement explicit (e.g. `seedProductionContractUnsellableQuoteCents`) and add the enabling tool that would contract it once one exists.

**Regression scenarios.**
- Positive: with SP-C1 implemented, the quote matches the tool's contract price and the field readout names the enabling tool.
- Negative: before SP-C1, no readout presents the number as a realisable contract price.

## SP-12 — Low — No seed-production scenario or counterfactual lens

**Status:** open (new).

**Evidence.** `SCENARIOS` (`src/farmbench/runner/scenario-library.ts:67`) has no seed-production scenario; `COUNTERFACTUAL_LENSES` (`src/farmbench/runner/lifecycle-drivers-environmental.ts`) has no `99-seed-production-farmer` lens (the closest is `58-forage-seed-byproduct-farmer`), despite `lat.md/runner-scripts.md` being cited for a seed-production lens in the sweep.

**Fix.** Add a seed-production scenario entry (`seed: 'scenario-seed-production'`, `driverId` crops-only or a dedicated driver, `days: 365`) and a corresponding fixed-seed counterfactual lens/persona lane, or correct `lat.md/runner-scripts.md` to state the lens is not shipped.

**Regression scenarios.**
- Positive: `loadScenario('seed-production-year')` loads; `runLensCounterfactual` produces a strictly positive NAV/cash delta and differing terminal hashes.
- Negative: `assertScenarioLibrary` rejects a scenario attempting to encode rule changes.

# Findings and fixes - identity-preserved settlement

Verdict **NOT READY**: the premium settles real cash, but identity is not what gates it. Severity is
ranked by how directly a finding breaks the prompt's lens (conforming lots paid, failed lots
discounted, gates fail closed).

Evidence basis: `source-verified` = read in this checkout; `seed-1 probe` = fixed-seed dispatcher
session with no season executed (`probes/probe-specialty-loop.ts`); `pure probe` = fixed-input call
of an exported engine helper. No test suite was run.

---

## High

### H1 - IP premium is paid without a signed contract, documents or shortfall check

- **Where:** `src/farmbench/tools/registry/markets-specialty.ts#settle_specialty_contract`
  (`usesPersistedGates` lines 1150-1154; `passedSpec` line 1228; `ipBaseCents` line 1402).
  Chain: `specialty-contracts.ts#identityPreservedSettlementCents` <-
  `markets-specialty.ts#settle_specialty_contract` <- `registry.ts#TOOL_REGISTRY` <-
  `runner/dispatcher.ts#invokeTool`.
- **Why:** `usesPersistedGates` accepts a lot/field `specialtyIdentity` alone. All `contractId`-only
  checks - required documents, `ALREADY_SETTLED`, florist shortfall - are skipped when the id is
  omitted. Seed-1 probe: `signedSpecialtyContracts: null`, sample then settle, `+48,500 c` cash,
  `contractId: null`. A signed contract probe with no `contractId` paid identically.
- **Fix:** make `contractId` mandatory for any programme premium; resolve the programme only from
  that contract (plus the lot's persisted evidence); apply document and shortfall checks before
  pricing.
- **Evidence:** seed-1 probe; source-verified.

### H2 - Identity gates are vacuous for programmes without identity documents

- **Where:** `src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates` (waiver logic
  lines 1218-1252) over `SPECIALTY_PROGRAMME_TERMS` rows `ethanol_processor` (872) and
  `fresh_pumpkin` (887).
- **Why:** a programme with no `isolation_record`, `cleanout_log`, `off_type_sample`,
  `refuge_record` or `variety_record` returns every gate true on an empty record. Pure probe:
  `allMet: true` for both programmes with `{}`; seed-1 probe: `sample_lot` reports
  `cleanoutEvidence: 'no_evidence'` yet `allMet: true`, and the settlement pays the premium.
- **Fix:** require at least one persisted identity document for every premium programme (or mark
  such programmes `identityNotRequired: false` explicitly and exclude them from the IP premium
  path); never let an empty record satisfy the AND gate.
- **Evidence:** pure probe; seed-1 probe.

### H3 - Seed-lot evidence is stored in consumable inventory, so a conforming lot can dead-end

- **Where:** `markets-specialty.ts#seedChainForLot` (lines 212-252, especially
  `state.inventory.find((candidate) => candidate.id === seedLotId && candidate.seedLot !== undefined)`)
  and `src/farmbench/engine/input-market.ts#consumeSeedInventoryForPlantOrder` (line 1527 filters
  out lots at zero quantity). The plant order records only `seedLotId`
  (`engine/scheduler/work-orders.ts#WorkOrderEffectData`).
- **Why:** approved-SKU, off-type (purity), refuge and audit evidence all come from the live seed
  lot. Planting the whole lot deletes it, after which the gates can never pass for that field's
  lot, and buying new seed does not help because the plant order still points at the old id.
- **Fix:** stamp approved SKU, purity, refuge and audit evidence on the plant order effect or the
  harvested lot at planting/harvest; make `seedChainForLot` prefer that persisted stamp.
- **Evidence:** source-verified caller chain.

### H4 - Refuge gate fails open and can never be required by a contract

- **Where:** `specialty-contracts.ts#specialtyIdentityGates` (`refugeRequired` lines 1241-1249);
  `SPECIALTY_PROGRAMME_TERMS` (no row contains a refuge document);
  `src/farmbench/engine/input-market.ts#refugeRequirementForSeedProduct` (lines 1167-1206,
  requires a document matching `/refuge/`) and `#refugeOrderGate` (1253-1333);
  `markets-specialty.ts#file_specialty_document` (accepts only documents on the terms row).
- **Why:** absence of refuge evidence is a waiver. The only way to activate the gate is to
  volunteer refuge acres at `order_input`, which can then fail settlement. A trait programme with
  an unrecorded refuge is never blocked.
- **Fix:** add the refuge document to trait programme rows (or force the gate for them) and treat
  missing refuge evidence as a failure, not a waiver.
- **Evidence:** source-verified caller chain; `refugeComplianceMet` live callers are
  `specialtyIdentityGates` and `input-market.ts`.

### H5 - Programme crop and unit scope are not enforced; the premium cap is unit-blind

- **Where:** `markets-specialty.ts#settle_specialty_contract` (crop/unit check only inside the
  `isFloristProgramme || isFlowerLot` branch, lines 1091-1118; cap lines 1354-1359);
  `specialty-contracts.ts#specialtyProgrammeUnit` (returns `'bu'` unless the programme declares a
  unit); `#specialtyProgrammeAcceptsCrop`.
- **Why:** for every non-flower programme the lot's crop and unit are unchecked. `premium_alfalfa`
  publishes 800 c/tonne but settles `min(500, 800) = 500` per lot unit reported as `'bu'`; the same
  path can pay a per-bushel premium on a kg, L, cwt or tonne lot. `ware_potato` (cwt),
  `fresh_pumpkin` (lb) and `ethanol_processor` all report `settlementUnit: 'bu'`.
- **Fix:** enforce `specialtyProgrammeAcceptsCrop` for every programme, declare each programme's
  unit in `SPECIALTY_PROGRAMME_TERMS`, convert or refuse on mismatch, and move the 500 c/bu cap
  inside the per-unit premium authority.
- **Evidence:** seed-1 probe (`settlementUnit: 'bu'` for an ethanol programme); pure probe
  (`premium_alfalfa` premium 800); source-verified.

### H6 - The documented failed-lot discount is not applied on the settlement path

- **Where:** `specialty-contracts.ts#FAILED_LOT_DISCOUNT_CENTS_PER_BU` (328),
  `#failedLotPriceCents` (331-345), `#identityPreservedSettlementCents` (356-375); early return at
  `markets-specialty.ts` lines 1159-1227; `ipBaseCents` line 1402.
- **Why:** a failed gate returns `IDENTITY_GATES_FAILED` with zero settlement and leaves the lot
  intact, so the failed-lot price is never reached; when no persisted gates exist the failed price
  is computed and then discarded in favour of `amount`. The 40 c discount is live only in the
  canola feed diversion branch. Pure probe: the helper pays 460,000 c for a failed 1,000 bu lot vs
  1,000,000 c conforming, but the tool never settles that way.
- **Fix:** either settle failed lots through `failedLotPriceCents` (with the `_downgraded` grade),
  or make rejection explicit in the docs and stamp the lot so the spot fallback is visible.
- **Evidence:** pure probe; source-verified caller chain.

### H7 - The recurring florist programme is unpassable

- **Where:** `specialty-contracts.ts#specialtyIdentityGates` (`varietyMet` line 1202) ->
  `#floristVarietyRecordMet` (1121-1129); `markets-specialty.ts#deriveIdentityRecord` (variety from
  lot/field identity or seed product); flower harvest does not stamp variety
  (`engine/crop-completion.ts` flower `harvestToInventory` call lines 1591-1612;
  `engine/crop-zones.ts#harvestZone` lines 1394-1425).
- **Why:** `florist_recurring` requires `variety_record`, but no writer puts a variety on a flower
  lot/field, and `seedChainForLot` cannot find a chain for `FL-` or zone lot ids. Pure probe:
  `specialtyIdentityGates('florist_recurring', {})` -> `approvedSku: false, allMet: false`.
- **Fix:** stamp the planted flower variety on the lot at cut/plant time (the plant order carries
  `varietyId`), or remove `variety_record` from the florist terms.
- **Evidence:** pure probe; source-verified.

### H8 - Observation publishes no IP contract, gate or sample status

- **Where:** `src/farmbench/engine/observe.ts#buildObservation` ->
  `observe-views.ts#buildSalesObservationSlices` (identityPreserved lines 1660-1676; credentials
  emission 1706-1727) and `observe-alerts.ts#namedDeadlines` (655-672) filtered at 60 days
  (`observe-views.ts` line 5110).
- **Why:** the IP slice keys on an undeclared top-level `programmeId` (the lot type declares
  `specialtyIdentity`), reports premium 0 for `malting` lots, and omits the credentials block when
  empty. Signed contracts, filed documents and gate state never appear. Seed-1 probe: after
  signing a contract, `credentialsKeys: null`, `identityPreserved: null`,
  `specialtyDeadlines: []` (delivery day 240, day 1).
- **Fix:** project `signedSpecialtyContractsFor(state)` into the sales slice, read
  `lot.specialtyIdentity?.programmeId`, resolve the premium from the resolved programme, emit the
  block whenever a contract exists, and add a read-only gate preview.
- **Evidence:** seed-1 probe; source-verified.

---

## Medium

### M1 - Opportunity discovery reads a legacy seam that is never written

- **Where:** `src/farmbench/engine/profit-opportunities.ts#opportunityAvailable` cases
  `specialty_sale` (520-529) and `sell_specialty_ip` (665-677) read
  `state.extendedSystems?.specialtyContracts?.contracts` and a top-level lot `programmeId`.
  The legacy field is declared at `engine/state/types.ts` line 256 and has no writer; the live seam
  is `extendedSystems.signedSpecialtyContracts.contracts` written by `markets-specialty.ts`.
- **Why:** after signing and sampling, `get_profit_levers` still omits both levers (seed-1 probe).
  `compliance-night.ts` also reads the dead `specialtyContracts` counter.
- **Fix:** read `signedSpecialtyContractsFor(state)?.contracts.length` and
  `lot.specialtyIdentity?.programmeId`; delete the legacy counter and its readers.
- **Evidence:** seed-1 probe; source-verified.

### M2 - No contract status, list or cancel surface; the `cancelled` status is unreachable

- **Where:** `markets-specialty.ts#specialtyMarketToolEntries` (six tools only);
  `SignedSpecialtyContract.status` union in `specialty-contracts.ts`; only writer
  `markets-specialty.ts#withSignedContracts`.
- **Why:** an agent cannot recover its contract id or filed documents after context loss, and no
  code sets `'cancelled'` even though the invariant accepts it.
- **Fix:** add `get_specialty_status` and `cancel_specialty_contract` (or drop the dead status),
  and release the scheduled delivery on cancel.
- **Evidence:** source-verified.

### M3 - Paperwork is a string label with no evidence check

- **Where:** `markets-specialty.ts#file_specialty_document` (appends `document` to
  `contract.documents`); document ids in `SPECIALTY_PROGRAMME_TERMS`; catalog
  `src/farmbench/catalog/data/documents/documents.json` contains only `DOC-001`/`DOC-002`.
- **Why:** filing `grade_certificate` or `cleanout_log` is just typing the token; no document
  content, grade certificate or cleanout record is resolved, and `catalog/documents.ts#getDocument`
  cannot resolve the ids. The "documents" requirement is notice-only.
- **Fix:** bind each programme document to persisted evidence (grade record, hygiene cleanout,
  isolation record, lab spec) and refuse a document whose evidence is absent; register real
  document ids in the catalog.
- **Evidence:** source-verified.

### M4 - Isolation gate is caller-asserted

- **Where:** `markets-specialty.ts#record_isolation` (writes `distanceM`) ->
  `#deriveIdentityRecord` -> `specialty-contracts.ts#specialtyIdentityGates` via
  `isolationDistanceMet`.
- **Why:** typing 50 m satisfies the 50 m requirement; no geometry, neighbour distance or
  inspection is consulted, and unknown field/lot ids still return `OK`.
- **Fix:** derive from field/neighbour geometry or accept only an inspection record bound to a
  completed work order; reject unknown ids.
- **Evidence:** source-verified.

### M5 - Stewardship audit gate is self-satisfying

- **Where:** `markets-specialty.ts#deriveIdentityRecord` (`stewardshipAuditPassed: !audit.blocked`)
  -> `specialty-contracts.ts#stewardshipAudit` (blocks only on two seed-lot flags) ->
  `#specialtyIdentityGates` (`audit`).
- **Why:** no audit is executed; `requiresStewardshipAudit` is satisfied by default.
- **Fix:** run a real audit over seed licence, refuge and sample evidence and persist its outcome.
- **Evidence:** source-verified; pure probe (`ip_corn` with `{}` has `audit: false` only because no persisted pass exists).

### M6 - Delivery window and buyer standing are not enforced

- **Where:** `markets-specialty.ts#settle_specialty_contract` / `#postSpecialtySettlement` (no
  standing call); `engine/market-system.ts#applyDeliveryWindowMisses` skips the contract delivery
  item because it has no quantity (`(item.quantity ?? 0) > 1e-9`).
- **Why:** a missed specialty delivery costs nothing, and the `ethanol_processor` trap text that
  promises a standing cost is false.
- **Fix:** enforce the window at settlement and move buyer standing on time/late/miss; give the
  delivery item a quantity or a dedicated enforcement pass.
- **Evidence:** source-verified.

### M7 - Certification premium is not prorated at specialty settlement

- **Where:** `markets-specialty.ts#postSpecialtySettlement` (passes `data['quantity']` to
  `engine/certifications.ts#resolveCertificationSale`); neither settlement branch writes
  `quantity` into `data`.
- **Why:** `resolveCertificationSale` reports "full published premium (no sale volume supplied)",
  so the acreage proration is skipped and the full percentage premium is applied.
- **Fix:** include the sold quantity in `data` (or pass it explicitly to `postSpecialtySettlement`).
- **Evidence:** source-verified.

### M8 - `sample_lot` evidence is mostly ignored at settlement

- **Where:** `markets-specialty.ts#sample_lot` writes `specialtyIdentity` ->
  `#deriveIdentityRecord` recomputes off-type/cleanout/refuge/audit from seed chain, hygiene and
  work orders at settlement.
- **Why:** the persisted sample is not the authority; only isolation, variety and programme id survive.
  Re-sampling cannot change most gates and the sample never expires.
- **Fix:** make one persisted identity record the authority for both sample and settle, with a
  sampled-year/day freshness rule.
- **Evidence:** seed-1 probe (settlement gates recomputed); source-verified.

### M9 - Identity gates apply to Night limit fills but not to spot, elevator or direct sales

- **Where:** `src/farmbench/engine/market-system.ts#limitOrderFillHandling` (lines 1583-1610,
  `IDENTITY_GATES_FAILED` for a lot with a persisted programme) versus
  `src/farmbench/engine/markets.ts#sellSpotLot` and `#market-sale-paths.#settledLotPriceCents`
  (no `specialtyIdentity` read).
- **Why:** the same lot is refused by a resting limit order and accepted by a spot sale, so the
  identity consequence depends on the outlet, not on the lot.
- **Fix:** put the persisted-identity gate in the shared sale path (or remove it from the limit
  path and document that specialty identity is outlet-specific).
- **Evidence:** source-verified.

---

## Low

### L1 - `allMet` folds a string into a boolean AND

- **Where:** `specialty-contracts.ts#specialtyIdentityGates` (`allMet:
  Object.values(gates).every(Boolean)`) and `#specialtyIdentityFailures`.
- **Why:** `cleanoutEvidence` is a truthy string even for `'no_evidence'`; today the parallel
  `cleanout` boolean masks it, and the failure list never names `cleanoutEvidence`.
- **Fix:** compute `allMet` from an explicit boolean list; keep `cleanoutEvidence` diagnostic.
- **Evidence:** source-verified.

### L2 - Malting receipt mismatch and per-unit discount clamp

- **Where:** `markets-specialty.ts` malting branch (`settlementCents: amount` while
  `postSpecialtySettlement` pays `maltingSettlementCents`; `clampSpecialtyDiscountCents(...,
  perUnit: true)`); `specialty-contracts.ts#maltingBarleySettlementCents`.
- **Why:** the receipt does not reconcile to the posted amount, and a per-bushel discount is capped
  at 40 c total.
- **Fix:** report the actual payable and clamp per bushel (`perUnit: false` with quantity).
- **Evidence:** source-verified.

### L3 - Dead exported helpers

- **Where:** `markets-specialty.ts#specialtyContractDeadlines` (no production caller; only
  `tests/unit/w3-apiary.test.ts` calls it, while `namedDeadlines` duplicates it),
  `specialty-contracts.ts#isFlowerProgrammeCrop` (no caller in `src`),
  `MAX_SPECIALTY_DISCOUNT_CENTS_PER_BU` (used only inside its own file).
- **Why:** published functions with no live caller are exactly the advisory-seam defect the prompt
  asks to record.
- **Fix:** wire `specialtyContractDeadlines` into the observation or delete it; delete or use the
  others.
- **Evidence:** source-verified (`grep` of `src`).

### L4 - Slot cleanup deletes every buyer reservation

- **Where:** `markets-specialty.ts#postSpecialtySettlement` (scheduled filter
  `item.id.startsWith('SPEC-DELIV-') && item.productId === buyer`).
- **Why:** settling one slot removes all `SPEC-DELIV-*` rows for that buyer, including other slots.
- **Fix:** match the consumed slot key / scheduled id.
- **Evidence:** source-verified.

### L5 - `get_profit_levers` `focus` is read by the handler but rejected by the schema

- **Where:** `src/farmbench/tools/registry/profit-levers.ts` (`stringArg(input, 'focus')`) versus
  `registry.ts#fallbackInputSchema` / `readToolArgKeys` (read-tool allowlist drops `focus`).
- **Why:** seed-1 probe: `get_profit_levers {focus: 'sell_specialty_ip'}` -> `VALIDATION_ERROR`
  "must NOT have additional properties".
- **Fix:** declare `focus` on the tool schema or drop it from the handler/description.
- **Evidence:** seed-1 probe; source-verified.

### L6 - `record_isolation` `neighbouringCrop` is not expressible in the provider schema

- **Where:** `markets-specialty.ts#record_isolation` reads `neighbouringCrop`/`neighborCrop`;
  `input-schema-fallbacks.json` has no entry and neither key is in the common vocabulary.
- **Why:** a closed provider schema with `additionalProperties: false` rejects the argument the
  handler reads.
- **Fix:** add the keys to the tool's schema/audited argument surface.
- **Evidence:** source-verified.

### L7 - Contract cap and delivery item lifecycle

- **Where:** `markets-specialty.ts#sign_specialty_contract` (`prior.length >= 12`, scheduled id
  `SPEC-DELIVERY-<contractId>`).
- **Why:** cancelled contracts count against the cap, and the scheduled delivery item usually
  survives settlement because removal requires `productId === buyer`.
- **Fix:** count only signed contracts; remove the delivery item by contract id on settlement or
  cancel.
- **Evidence:** source-verified.

# Findings and fixes — specialty contract farmer

Verdict **READY-WITH-GAPS**: the specialty tree is live and fail-closed (real terms authority,
state-derived identity, blocking gates, refusing documents, engine-priced settlement into
cash), but two High defects can respectively overpay a premium and dead-end a conforming lot,
several evidence inputs are caller-attested, and the signed delivery obligation is inert.

Every finding cites a file/symbol pair with its live-caller chain, or the fixed-seed
`--seed 1` dispatcher probe that observed it. No test or golden suite was run (operator
constraint); full-year claims are source-verified call chains.

---

## H1 [High] IP premium is scaled per lot unit, not per bushel, for pounds lots (dry bean ~60×)

- **Where:** `src/farmbench/tools/registry/markets-specialty.ts#settle_specialty_contract`
  (`ipPremiumCentsPerBu`, `:1348-1359`); `src/farmbench/engine/crop-quality.ts#isOilseedWeightLot`
  (`:2621-2626`); `src/farmbench/catalog/data/grain-handling.json` (dry_bean `grain`, 60 lb/bu);
  `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` (`food_grade_dry_bean`,
  `:790-816`, premium 90 at `:802`).
- **Why:** the lb→bu division runs only for `isOilseedWeightLot` (handling class `oilseed`).
  A `food_grade_dry_bean` lot is pounds-denominated (`catalog/data/crops/dry_bean.json` unit
  `lb`) with a 60 lb/bu grain profile, so the published 90¢/bu premium is paid as 90¢/lb.
- **Caller chain:** `tools/registry.ts#TOOL_REGISTRY` → `markets-specialty.ts#settle_specialty_contract`
  → `identityPreservedSettlementCents` → `ipPremiumCents` → `postSpecialtySettlement`
  (`:1741-1808`, cash/crop_sales ledger).
- **Fix:** convert every grain-class pounds lot to bushels with its catalog test weight before
  `identityPreservedSettlementCents` (generalize the `oilseedLbPerBu` block), or declare a
  per-programme settlement unit and enforce it.
- **Evidence:** source-verified.

## H2 [High] Identity gates read the live seed lot, which planting consumes; persisted sample evidence is not read back

- **Where:** `src/farmbench/tools/registry/markets-specialty.ts#deriveIdentityRecord`
  (`:254-360`) and `#seedChainForLot` (`:212-252`); `src/farmbench/engine/input-market.ts#consumeSeedInventoryForPlantOrder`
  (`.filter((lot) => lot.quantity > 1e-9)`, `:1527`); `markets-specialty.ts#withLotIdentity`
  (`:152-167`).
- **Why:** `approvedSkuId`, `offTypePct`, refuge and the saved-trait audit resolve only from
  the seed lot found in `state.inventory`. Once a plant order consumes the lot it disappears,
  so a conforming lot fails `IDENTITY_GATES_FAILED` even after `sample_lot` persisted those
  fields on the lot/field (only `variety` and `isolationDistanceM` are read back,
  `:295-308`). The audit gate then passes by default (`stewardshipAuditPassed: !audit.blocked`,
  `:298-301`).
- **Caller chain:** `TOOL_REGISTRY` → `sample_lot` (writes identity) → `settle_specialty_contract`
  → `deriveIdentityRecord` → `specialtyIdentityGates` (`specialty-contracts.ts:1190-1263`).
- **Probe:** `--seed 1` `sample_lot(L-002, ip_corn)` → `IDENTITY_GATES_FAILED` gates
  `approvedSku/isolation/cleanout/offType` false; the same recompute path is what a harvested
  lot uses.
- **Fix:** persist an immutable seed-identity snapshot on the plant order and/or read
  `lot.specialtyIdentity`/`field.specialtyIdentity` as fallbacks for `approvedSkuId`,
  `offTypePct`, refuge and audit; keep the audit gate fail-closed when no seed evidence exists.
- **Evidence:** source-verified + runtime-probed.

## M1 [Medium] Required documents are enforced only when `contractId` is named

- **Where:** `markets-specialty.ts#settle_specialty_contract` document check `:1004-1039`;
  programme premium path `:1072-1078`, `:1150-1154`, `:1375-1380`.
- **Why:** with a persisted identity and no `contractId`, the handler never compares
  `terms.documents` with filed documents and can pay the IP premium once the gates pass.
- **Probe P3:** `sample_lot(L-002, ip_corn)` then `settle_specialty_contract {lotId:"L-002", quantity:100}`
  reached `IDENTITY_GATES_FAILED` with zero documents ever filed (not `MISSING_DOCUMENT`).
- **Fix:** resolve the programme from the lot identity and enforce its document list (or an
  explicit waiver) on every premium-paying settlement.
- **Evidence:** runtime-probed.

## M2 [Medium] Caller-attested evidence opens three gates

- **Where:** `markets-specialty.ts#record_isolation` (`:691-757`, any `distanceM`); 
  `src/farmbench/engine/input-market.ts#refugeOrderGate` (`:1253-1333`, attestation used when
  no persisted identity, `:1268-1275`, `persistedViaAttestation` at `:1320`);
  `src/farmbench/tools/registry-work-order-planting.ts` (`tenderCleanoutVerified` read
  `:1248-1253`, bypass `:1296`).
- **Why:** isolation is typed by the agent, refuge is attested on first order, and a caller
  boolean clears the tender-cleanout refusal. `lat.md/tools.md` describes the refuge gate as
  checking the persisted seam.
- **Caller chain:** `TOOL_REGISTRY` → `record_isolation` → `deriveIdentityRecord` (`:295-297`)
  → `specialtyIdentityGates`; `TOOL_REGISTRY` → `order_input` → `refugeOrderGate`;
  `TOOL_REGISTRY` → `plant_field` → `createPlantingWorkOrder` (`:1296`).
- **Fix:** derive isolation from geometry/inspection, require persisted refuge identity, and
  turn tender cleanout into a recorded inspection read instead of a caller flag.
- **Evidence:** source-verified.

## M3 [Medium] Programme terms are engine constants, not catalog data; derivative tables drift

- **Where:** `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` (`:667`);
  `src/farmbench/tools/registry/observe.ts#SPECIALTY_CONTRACT_DOC_ROWS` (`:173-191`);
  `src/farmbench/engine/input-market.ts#REQUIRED_REFUGE_PCT` (`:1158`) vs
  `specialty-contracts.ts#REFUGE_REQUIRED_PCT` (`:408`).
- **Why:** no catalog domain or schema owns the terms (checked `catalog/data/`), the observe
  document table covers 3 of 14 programmes, and the refuge literal is duplicated without an
  assertion.
- **Caller chain:** `SPECIALTY_PROGRAMME_TERMS` is read by `markets-specialty`, `market-system`,
  `input-market` and `observability` (stage 2).
- **Fix:** move terms to a versioned catalog domain (or document the exception), derive the
  observe rows, and assert/import the refuge constant.
- **Evidence:** source-verified.

## M4 [Medium] Signed-contract delivery obligation is inert

- **Where:** `markets-specialty.ts#sign_specialty_contract` (`:514-532`); 
  `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses` (`:1023-1037`);
  `markets-specialty.ts#specialtyContractDeadlines` (`:98-122`).
- **Why:** the scheduled `delivery` row has no quantity, so it never triggers a miss penalty
  or standing hit, and nothing else settles it. `specialtyContractDeadlines` has zero
  callers while `observe-alerts.ts#namedDeadlines` (`:655-672`) re-implements it. Shortfall is
  charged only if the agent itself calls settlement (`:1390-1397`).
- **Caller chain:** `TOOL_REGISTRY` → `sign_specialty_contract` → `state.scheduled`;
  `cycle` Night → `market-system.ts#createMarketSystem` → `applyDeliveryWindowMisses`.
- **Fix:** give the row a quantity and settle non-delivery (cash + standing), or remove it and
  rely on the deadline scanner; delete or wire `specialtyContractDeadlines`.
- **Evidence:** source-verified.

## M5 [Medium] The 500¢ premium cap is silent

- **Where:** `markets-specialty.ts:1354-1358` (`Math.min(MAX_IP_PREMIUM_CENTS_PER_BU, premium)`);
  `market-sale-paths.ts#MAX_IP_PREMIUM_CENTS_PER_BU` (`:723`);
  `specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` (`premium_alfalfa` 800, `:982`).
- **Why:** the terms and the signed contract advertise 800¢/bu but settlement pays at most
  500 with no cap flag.
- **Caller chain:** `TOOL_REGISTRY` → `get_specialty_terms`/`sign_specialty_contract` (800)
  → `settle_specialty_contract` (`:1354-1358`, 500).
- **Fix:** report `uncappedPremiumCentsPerBu` and `premiumCapped: true` when the cap binds, or
  reconcile the published terms to the cap.
- **Evidence:** source-verified.

## M6 [Medium] Premium payable on paper alone for all-waived programmes

- **Where:** `specialty-contracts.ts#specialtyIdentityGates` (`:1190-1263`);
  `SPECIALTY_PROGRAMME_TERMS` (`ethanol_processor` `:872-886`, `fresh_pumpkin` `:887-912`);
  `markets-specialty.ts#file_specialty_document` (`:562-615`).
- **Why:** `ethanol_processor` waives every identity document, and `fresh_pumpkin` waives SKU,
  isolation, cleanout and off-type, so after filing document names (no evidence attached) the
  gates all pass and the 25¢/bu or 1¢/lb premium posts. The florist variety gate also resolves
  to the seed product id (`:306-308`, `specialty-contracts.ts:1121-1129`).
- **Caller chain:** `TOOL_REGISTRY` → `sign_specialty_contract` → `file_specialty_document`
  → `settle_specialty_contract` → `specialtyIdentityGates`.
- **Fix:** attach evidence ids to filed documents and require a state-backed record for each
  document-bearing gate, or mark these programmes as basis-only with no identity claim.
- **Evidence:** source-verified.

## M7 [Medium] Contracts are one-per-programme for the whole run and can never be cancelled or renewed

- **Where:** `markets-specialty.ts#sign_specialty_contract` (`alreadySigned` branch
  `:464-480`); `specialty-contracts.ts#SignedSpecialtyContract.status` (`:20`, only
  `'signed' | 'cancelled'`); `specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS`
  (`florist_recurring`, `:996-1028`, `recurring: true`).
- **Why:** the dedupe key is `programmeId + status === 'signed'`, and no handler ever writes
  `status: 'cancelled'` (repo-wide grep finds no writer). After a contract settles its status
  stays `'signed'`, so a second sign for the same programme returns the old contract with
  `alreadySigned: true`; the recurring florist programme has no renewal cadence and the trap
  text "the contract can be cancelled" has no mechanism.
- **Caller chain:** `TOOL_REGISTRY` → `sign_specialty_contract` → `signedContractsFor`;
  `settle_specialty_contract` → `postSpecialtySettlement` (writes `settledLotIds`, never
  `status`).
- **Fix:** key dedupe on an open, unsettled contract; add a cancel/renew handler that writes
  `status: 'cancelled'`; let a recurring programme roll a new delivery slot each cadence.
- **Evidence:** source-verified.

## L1 [Low] `allMet` folds a string into the boolean AND

- **Where:** `specialty-contracts.ts#specialtyIdentityGates` (`:1253-1262`).
- **Why:** `cleanoutEvidence` is `'met'|'short'|'no_evidence'`, all truthy; correctness depends
  on the parallel `cleanout` boolean. A future string gate would silently pass.
- **Caller chain:** `specialtyIdentityGates` ← `settle_specialty_contract`
  (`markets-specialty.ts:1149`), `sample_lot` (`:671`) and `market-system.ts:1599`.
- **Fix:** build `allMet` from an explicit boolean list.
- **Evidence:** source-verified.

## L2 [Low] `IDENTITY_GATES_FAILED` names only `sample_lot`

- **Where:** `markets-specialty.ts:1214-1226`.
- **Why:** isolation needs `record_isolation`, cleanout needs `manage_sprayer clean` + bin
  prep, SKU needs `order_input`; the refusal always names `sample_lot`.
- **Fix:** map each failed gate to its enabling tool in the payload.
- **Evidence:** runtime-probed (P1/P3) + source-verified.

## L3 [Low] Slot reservation reports success as a failed envelope

- **Where:** `markets-specialty.ts#reserveProcessorSlot` (`:1658-1702`);
  `tools/registry-types.ts#toolStatusForCode` (`:434-452`); `tool-codes.ts` (`SLOT_RESERVED`
  `:394`).
- **Why:** `SLOT_RESERVED` is a known non-success code, so `ok:false`/`rejected` is returned
  while a scheduled delivery and slot counter are committed.
- **Probe P4:** `{"ok":false,"code":"SLOT_RESERVED",...}` for a successful reservation.
- **Fix:** classify `SLOT_RESERVED` as informational (or return `OK` + `slotReserved: true`).
- **Evidence:** runtime-probed.

## L4 [Low] Partial delivery is marked fully settled; shortfall is per call

- **Where:** `markets-specialty.ts:1032-1038`, `:1390-1397`, `:1871-1890`.
- **Why:** `settledLotIds` is appended after a partial sale, so a second partial from the same
  lot is `ALREADY_SETTLED`; shortfall is `committedQuantity − quantity` each call, not
  cumulative, so split deliveries can double-charge.
- **Caller chain:** `TOOL_REGISTRY` → `settle_specialty_contract` → `postSpecialtySettlement`
  (`markets-specialty.ts:1871-1890`).
- **Fix:** track cumulative delivered units per contract and mark a lot settled only when
  depleted.
- **Evidence:** source-verified.

## L5 [Low] Dead seams and duplicate authorities

- **Where:** `engine/state/types.ts` (`specialtyContracts?: { contracts: number }`, `:256`),
  read at `engine/finance/compliance-night.ts:287` and `engine/profit-opportunities.ts:667`
  but never written; `engine/harvest.ts#recordGrainPathCleanout` (`:710`),
  `#grainPathCleanoutHoursLogged` (`:758`), `#grainPathCleanoutMetFor` (`:779`) with zero
  callers; `specialty-contracts.ts#isFlowerProgrammeCrop` (`:1144`) with zero callers.
- **Why:** published seams/functions with no live caller; the grain-path cleanout verdict is
  never stamped on a harvest lot, so the `grainPathCleanoutMet === false` branch
  (`harvest.ts:897-900`) cannot fire from live callers.
- **Fix:** delete them or wire them (write `specialtyContracts.contracts` from the signed seam;
  call `grainPathCleanoutMetFor` at harvest; use `isFlowerProgrammeCrop` in the florist gate).
- **Evidence:** source-verified (repo-wide grep).

## L6 [Low] Crop guide maps programmes by substring

- **Where:** `src/farmbench/tools/registry/observability.ts:1812-1818`
  (`terms.programmeId.includes(catalogCrop.id)`).
- **Why:** `florist_recurring` never shows for `cut_flowers`; a programme whose id lacks the
  crop id is omitted even when `allowedCropIds` accepts the crop.
- **Caller chain:** `TOOL_REGISTRY` → `get_crop_guide` → `observability.ts#getCropGuide`.
- **Fix:** use `allowedCropIds`/an explicit programme→crop map.
- **Evidence:** source-verified.

## L7 [Low] Malting settlement discloses the commodity amount as `settlementCents`

- **Where:** `markets-specialty.ts:1549-1582` (posted `maltingSettlementCents`, disclosed
  `settlementCents: amount` at `:1562`).
- **Why:** the agent sees a `settlementCents` that is not the amount posted; only
  `payableCents`/`maltingSettlementCents` are.
- **Caller chain:** `TOOL_REGISTRY` → `settle_specialty_contract` malting branch
  (`markets-specialty.ts:1423-1583`) → `postSpecialtySettlement`.
- **Fix:** report the posted amount as `settlementCents`.
- **Evidence:** source-verified.

## L8 [Low] Specialty settlement moves no buyer standing

- **Where:** `markets-specialty.ts#postSpecialtySettlement` (`:1741-1904`) has no
  `adjustReputation`/`recordSaleReputation`; `engine/buyer-standing.ts#getBuyerStanding`
  consumers do not include this outlet.
- **Why:** a programme sale is a buyer relationship, but standing never moves and a missed
  delivery never docks it (see M4).
- **Caller chain:** `TOOL_REGISTRY` → `settle_specialty_contract` → `postSpecialtySettlement`
  (no standing writer); `engine/buyer-standing.ts#getBuyerStanding` has no specialty caller.
- **Fix:** resolve the programme buyer through `buyer-standing.ts` and record the sale/miss.
- **Evidence:** source-verified.

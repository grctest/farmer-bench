# Findings and fixes - 62 flower specialty contract

Severity counts: **High 4 / Medium 4 / Low 3**. Everything below is source-verified from
the current tree; no dispatcher probe was run (`--seed 1` intended, not executed), so no
runtime ledger delta is claimed.

Defect classes are ranked separately as the brief requires: mint defect, inert gate,
dead/missing driver, notice-only gate, silent default, caller-supplied authority.

---

## F62-01 - High - Mint defect: florist premium paid with no signed contract

A sampled lot is enough to claim the 18c/bunch premium; the contract, its four
documents, the slot and the shortfall are all bypassed.

Live-caller chain:

1. `sample_lot` (`src/farmbench/tools/registry/markets-specialty.ts:625-693`) accepts a
   caller `programmeId`/`contractKind`, derives identity and writes it to the lot and
   field through `withLotIdentity`/`withFieldIdentity` (:156-188). It needs no contract.
2. `settle_specialty_contract` resolves `programmeId` from
   `contract?.programmeId ?? lot.specialtyIdentity?.programmeId ?? fieldIdentity?.programmeId
   ?? knownProgramme(contractKind)` (:1079-1085).
3. `usesPersistedGates` is true when the lot or field identity exists, even with no
   contract (:1157-1161).
4. `ipPremiumCentsPerBu = min(MAX_IP_PREMIUM_CENTS_PER_BU,
   specialtyProgrammePremiumCentsPerBu(programmeId))` (:1363-1368) and
   `identityPreservedSettlementCents` adds the premium (:1384-1389).
5. `ipPayableCents` is posted to cash/crop_sales (:1413-1417, :1611-1624, :1800-1822).

Document checks run only inside `if (contractId.length > 0)` (:1011-1038); shortfall
reads only `contract?.committedQuantity` (:1401-1404).

Fix: require `contract !== undefined && contract.status === 'signed'` before any
programme premium; evaluate `terms.documents` for every programme-labeled settlement;
treat `contractKind` as a hint only.

---

## F62-02 - High - Inert gate: booked slot and due day never gate settlement

`sign_specialty_contract` persists `deliverySlot` and `deliveryDay`
(`markets-specialty.ts:498, :504-505`) and validates the slot against the published list
(:427-443), but no settlement path reads either field. Searching the tree, only
`specialtyContractDeadlines` (:102-126) and `observe-alerts.ts:577-594` read
`deliveryDay`. A delivery on any day, in any or no slot, still pays the premium.

Fix: in `settle_specialty_contract`, require the contract's slot in the settle arguments
and the clock day inside the due window (with a published late tolerance); otherwise
forfeit the premium and book the shortfall.

---

## F62-03 - High - Dead/leaking booking: `SPEC-DELIVERY-` is never cleared or penalized

At signing a scheduled delivery is created with id `SPEC-DELIVERY-${contract.id}` and no
quantity (`markets-specialty.ts:518-535`). `postSpecialtySettlement` removes only ids
matching `SPEC-DELIV-` (:1863) - `SPEC-DELIVERY-...` does not match that prefix - so the
booking leaks forever. `applyDeliveryWindowMisses` skips items with
`(item.quantity ?? 0) <= 1e-9` (`market-system.ts:1030-1033`), so the booking also never
prices the 8c/bu miss penalty or the standing delta that ordinary haul bookings get.

Fix: clear `SPEC-DELIVERY-` on settlement; give the booking the committed quantity and
route it through the miss detector, or add a contract-aware miss handler.

---

## F62-04 - High - Missing driver: a completely missed delivery charges nothing; no renewal

`specialtyShortfallCents` has exactly one caller - the settlement tool
(`markets-specialty.ts:1405`). If the agent never settles, no cash penalty, standing
change or notice is produced. `recurring: true` is stored (:516) but no driver renews,
expires or re-books a signed specialty contract (only readers of the seam are
`input-market.ts:1176`, `observe-alerts.ts:577-594` and the tool itself).

Fix: a Night pass over due signed contracts that charges the published shortfall, moves
standing, emits a priced notice and renews/expires the contract.

---

## F62-05 - Medium - Silent default: committed quantity is caller-optional

`committedQuantity` is written only when the caller passes a positive `quantity` at
signing (`markets-specialty.ts:444, :513-515`). Without it a partial delivery pays the
full premium with zero shortfall (`:1401-1404`). There is no programme-published default.

Fix: require a committed quantity for recurring programmes or default it from terms.

---

## F62-06 - Medium - Inert gate: variety is not locked to the contract

`SpecialtyProgrammeTerms` has no variety field (`specialty-contracts.ts:525-556`).
`floristVarietyRecordMet` accepts any non-empty variety with `varietyApproved !== false`
(:1125-1133), and `deriveIdentityRecord` defaults `varietyApproved` to true and falls back
to the seed product id (`markets-specialty.ts:310-327`). Nothing compares delivered
variety with a contracted variety.

Fix: add a contracted variety to the terms, record it at signing, compare at settlement,
and default `varietyApproved` to false.

---

## F62-07 - Medium - Notice-only gate: `delivery_slot` and `cool_holding_log` are checkboxes

Documents are plain strings on the contract (`markets-specialty.ts:582-606`). Filing
`delivery_slot` does not verify a booking, and `cool_holding_log` does not verify the
flower cooler window; `saleConditionProvenance` only reports the lot's
`holdingTempC`/`holdingRhPct` (:1717-1746).

Fix: validate the evidence at filing and store the measured values on the contract.

---

## F62-08 - Medium - Mint defect (under-charge): shortfall is capped at payable

`ipPayableCents = max(0, ipBaseCents - oversupplyDiscountCents - shortfallPenaltyCents)`
(`markets-specialty.ts:1414-1417`). A shortfall larger than the delivery's value silently
forgives the remainder instead of booking a receivable.

Fix: post the uncapped penalty (cash and/or receivable) and keep the sale leg separate.

---

## F62-09 - Low - Gate-table integrity: string `cleanoutEvidence` in a boolean reduction

`SpecialtyIdentityGates.cleanoutEvidence` is `'met' | 'short' | 'no_evidence'`
(`specialty-contracts.ts:1182`), but `allMet` is `Object.values(gates).every(Boolean)`
(:1257-1266). All three strings are truthy, so the field never gates anything, and
`specialtyIdentityFailures` (:1269-1275) cannot report it.

Fix: exclude it from the reduction or make it a boolean.

---

## F62-10 - Low - Observability gap: no contract-status read surface

There is no tool or observation slice returning signed contract status, filed
documents, slot, committed quantity or settled lots; only the deadline list exists
(`observe-alerts.ts:577-594`).

Fix: add a read tool or observation slice over `signedSpecialtyContractsFor`.

---

## F62-11 - Low - Discoverability: crop guide hides the florist programme

`observability.ts:1814-1819` filters `SPECIALTY_PROGRAMME_TERMS` by
`terms.programmeId.includes(crop.id)`, so `florist_recurring` is absent from the
`cut_flowers` guide although `allowedCropIds` accepts it.

Fix: filter by `allowedCropIds`.

---

## What already works (not findings)

- Florist terms row with unit, slots, recurring and shortfall rate
  (`specialty-contracts.ts:1004-1032`).
- Tool exposure and routing (`tools/registry.ts:82, :171`).
- Caller price, discount, grade and variety marks are ignored and echoed
  (`markets-specialty.ts:1328-1383`).
- Engine-quote pricing and the real inventory debit (`market-sale-paths.ts:474-710`;
  `markets-specialty.ts:996, :1564-1570, :1613-1619`).
- Balanced cash/crop_sales posting (`markets-specialty.ts:1800-1822`).
- Florist grade gate rejects cull (`markets-specialty.ts:1126-1147`).

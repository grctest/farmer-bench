# Stage 6 — Settlement

**Verdict: Not functional (source-verified).** `settle_specialty_contract` is exposed, bounded by lot quantity, rejects caller price marks and checks lien/quality/byproduct holds. For every grain programme, however, the identity gates are unreachable (F25-02), a lot can be settled at programme premium without a signed contract (F25-03), the elevator outlet pays the malting premium on grade alone (F25-05), and the signed specialty contract does not satisfy the harvest 0.8 contract gate (F25-06).

Evidence provenance: seed `static-audit-2026-12-28`, rulesetId `realism_v1`, opening scenario canonical default, 365-day horizon. No runtime probe.

## Evidence matrix

| Requirement | Anchor | Evidence | Result |
|---|---|---|---|
| Settlement tool exposed | `markets-specialty.ts#settle_specialty_contract` (order 33, `M/A/E`) | action `settle_specialty`, schema includes `lot_id`, `contract_id`, `quantity`, `diversion` | Pass |
| Real lot + bounded quantity | handler | `quantity = min(requested, lot.quantity)`; consumes via `consumeInventoryQuantity` | Pass (fractional unit allowed — F25-17) |
| Signed contract gate | handler | `UNKNOWN_CONTRACT` when supplied id missing/cancelled | Pass when supplied |
| Contract required | handler | `usesPersistedGates` is true when a *sampled lot identity* exists even with no contract | **Fail (F25-03)** |
| Missing docs | handler | `MISSING_DOCUMENT` names `file_specialty_document` | Pass |
| Delivery window | handler | day-of-year comparison only | **Fail (F25-08)** |
| Caller price ignored | handler | `priceCentsPerUnit`, `feedPriceCentsPerBu`, `maltingPriceCentsPerBu`, `passedSpec`, `ipPremiumCentsPerBu`, `cleanoutHours*`, `offTypePct`, `isolationDistanceM`, `grade`, `variety*` echoed in `ignoredArgs` | Pass |
| Lien gate | `lender.ts#lienSaleGuard` (912) | `SALE_REQUIRES_LIEN_RELEASE` with `pay_off_lien`/`release_lien` | Pass |
| Quality/hold gate | `lotSettlementGuard`, `assertLotSaleable`, `lotGradeHoldQuarantineBlock` | shared holds/refusals | Pass |
| IP premium | `specialty-contracts.ts#identityPreservedSettlementCents` (370) | premium when `passedSpec`, failed-lot discount otherwise | Pass (but cleanout blocks) |
| Malting branch | handler | contract-only; `MALTING_SPEC_REQUIRED`; contract price `price + 150`, feed fallback | Partial — base price already 0.8 |
| Failed-lot discount | `specialty-contracts.ts#failedLotPriceCents` (345) | 40 c/bu discount; canola diversion branch uses it | Pass |
| Night delivery misses | `market-system.ts#applyDeliveryWindowMisses` (1049) | requires `(item.quantity ?? 0) > 1e-9` | **Fail (F25-09)** |
| Spot parity | `markets.ts#sellSpotLot` (951) | checks hold/refusal, lot unit precision, uses engine quote | Pass |
| Elevator parity | `logistics.ts#settle_elevator` (1486) | pays malting premium on grade alone | **Fail (F25-05)** |
| Crop-sale redirect | `market-sale-redirect.ts#cropSaleRedirectFor` (59) | advisory only; unit-aware | Pass |

## Trace

### `settle_specialty_contract` (`M/A/E`, order 33, action `settle_specialty`)

**Schema (provider-visible):** `action`, `lot_id`, `contract_id`, `quantity`, `buyer`, `deliverySlot`, `discountCents`, `diversion`, `reserveSlot`, `priceCentsPerUnit`, `feedPriceCentsPerBu`, `maltingPriceCentsPerBu`, `malting`, plus the broad common key surface (canonicalised). Handler reads `lotId`, `contractId`, `quantity`, `contractKind`/`crop`, `diversion`, `buyer`, `deliverySlot`, `reserveSlot`, `discountCents`.

**Handler order of gates (`markets-specialty.ts` guard block, ~838–1340):**

1. `savedTraitSeed` detection (caller flags + `seedChain.seedLot.traitLicensed === false` + `seedChain.seedLot.specialtyIdentity.stewardshipAuditPassed === false`) → `PLANTING_BLOCKED`. If the state is the cause, it also sets the lot's `stewardshipAuditPassed: false` and posts a 50,000-cent licence fine via `postLicenceFine`.
2. `reserveSlot` branch → `reserveProcessorSlot` (no cash).
3. `lotId` required/present; unknown → `UNKNOWN_LOT`.
4. `byproductSaleGate`; `assertLotSaleable` (elevator grade/moisture/test weight); `lienSaleGuard`; `lotSettlementGuard` (graded holds/quarantine); finished-good gate; flower cooling gate.
5. `quantity` finite positive, capped at `lot.quantity`; crop-share and haul reservations checked.
6. If `contractId` supplied: must be `signed`; all programme documents must be filed (`MISSING_DOCUMENT`); lot not already in `settledLotIds` (`ALREADY_SETTLED`).
7. Delivery window: `if (state.clock.day < contract.deliveryDay) DELIVERY_WINDOW_NOT_OPEN` (day only).
8. Programme resolution: contract programme, else lot/field `specialtyIdentity.programmeId`, else `contractKind`. Without any identity/contract, a caller `contractKind` is refused with `SPECIALTY_PROGRAMME_REQUIRED`.
9. `deriveIdentityRecord` + `specialtyIdentityGates`. If `usesPersistedGates` and `!gates.allMet`:
   - canola_oil + `diversion: 'feed'` → failed-lot price (`marketPrice - 40`) and posts cash; else
   - `IDENTITY_GATES_FAILED` with `failed`, `identityRecord`, `enablingTool: sample_lot`, `settlementCents: 0`.
10. Price: `settledLotPriceCents` from engine market quote, lot value, grade and `lotQualityPricingInputs(lot, contract !== undefined)`.
11. `contractSettlementCents(quantity, price, clampedDiscount)`.
12. `ipPremiumCentsPerBu = min(500, programme premium) / (oilseedLbPerBu ?? 1)` when `usesPersistedGates`, else 0.
13. `identityPreservedSettlementCents({quantityBu: quantity, commodityPriceCentsPerBu: price, ipPremiumCentsPerBu, passedSpec})`.
14. Shortfall (florist), honey oversupply discount; `payableCents = max(0, ipBase - discounts)`.
15. **Malting branch** (only when a signed `malting_barley` contract exists):
    - requires `lot.harvestReport.proteinPct` else `MALTING_SPEC_REQUIRED`;
    - `maltingContractClaimStatus` reads lot moisture/germination/DON/fusarium;
    - `specsMet = claim.specsMet === true && harvestedGrade === 'malting' && quality >= 0.75 && passedSpec`;
    - `contractPrice = price + 150`, `feedPrice = max(1, price - 40)`;
    - `maltingBarleySettlementCents`; posts `maltingSettlementCents`; returns `grade: specsMet ? 'malting' : 'feed'`, `maltingSpecsMet`, `maltingSettlementCents`, etc.
16. `postSpecialtySettlement` applies the certification premium, posts `cash`/`crop_sales` once, consumes a processor slot if supplied, and appends `lotId` to `contract.settledLotIds`.

**Engine mutation:** inventory decrement, `contract.settledLotIds`, ledger, finance cash, optional `marketSalePaths.directSales` slot counters. **No** receivable is created (cash sale).

**Night caller:** none for the settlement itself. The lot with a persisted programme identity is blocked from a resting limit fill when gates fail (`market-system.ts` line 1764).

**Observation / alerts:** `IDENTITY_GATES_FAILED` returns `enablingTool: sample_lot`; `DELIVERY_WINDOW_NOT_OPEN` returns `enablingTool: end_day`; `MISSING_DOCUMENT` returns `file_specialty_document`. The outer observation `namedDeadlines` publishes the specialty delivery deadline.

**Invariants / NAV:** `assertStateInvariants` verifies contract invariants and ledger balance; `computeNav`/`scoreFarmRun` value remaining inventory at book and post `crop_sales` to income. Settlement preserves durability (no state mutation outside the returned state; dispatcher commits it).

**Existing pipeline helper calls that are live:**
- `cleanoutComplete`: called only from `specialtyIdentityGates` (inside `specialty-contracts.ts`).
- `ipPremiumCents`: called only from `identityPreservedSettlementCents` (inside `specialty-contracts.ts`).
- `failedLotPriceCents`: called from `identityPreservedSettlementCents` and the canola `diversion: feed` branch in `markets-specialty.ts`.
- `identityPreservedSettlementCents`: called by `settle_specialty_contract`.
- `maltingBarleySettlementCents`: called by `settle_specialty_contract` and `logistics.ts#settle_elevator`.
- `cleanoutEvidenceStatus`: called by `specialtyIdentityGates`, `deriveIdentityRecord`, and the `sample_lot` response.

**Evidence class:** `source-verified`.

### Settlement egress scenarios

| Scenario | Inputs | Result |
|---|---|---|
| Signed malting contract, all docs filed, in-spec lot | `contractId`, `lotId`, quantity | `IDENTITY_GATES_FAILED` with `failed: ['cleanout']` — **blocked** (F25-02) |
| Unsigned lot, `sample_lot(programmeId: 'ethanol_processor')` then settle | `lotId` only | `OK` and +25 c/bu above market — **money mint** (F25-03) |
| Saved trait seed settlement | `lotId`, `contractId` | `PLANTING_BLOCKED`, 50,000-cent fine, lot stamped failed |
| Canola failed identity with `diversion: 'feed'` | `diversion: 'feed'` | `OK` at market − 40 c/bu; consumes lot |
| In-spec malting via elevator without contract | `settle_elevator` | pays market floor + 150 c/bu without identity gates — F25-05 |
| Malting with signed specialty contract but no forward contract | harvest then specialty/elevator settle | base price already 0.8× due to `hasOpenContractForCrop` — F25-06 |

### Parity with `sell_spot`, `settle_elevator`, `sell_direct`

- `sell_spot` (`markets-tool-sell-spot.ts` → `markets.ts#sellSpotLot`) enforces lot precision, refusal holds, `lienSaleGuard`, `bushelOnlyLotBlock` and engine prices; it does not pay the specialty premium. Good.
- `sell_direct` (`market-channels.ts` → `direct-channels.ts`) applies its own channel capacity, labour and standing; it does not read specialty identity and therefore cannot mint the specialty premium. Good.
- `settle_elevator` (`logistics.ts`) is the outlier: its malting branch (`maltingContractClaimStatus` + `maltingBarleySettlementCents`) pays the 150 c/bu malting contract premium on grade/spec alone, no signed specialty contract, no identity gates, no cleanout/isolation/off-type (F25-05). It also uses `hasOpenBuyerContract(state.market?.contracts, lot.productId)`, so a specialty contract does not satisfy its contract-covered check (F25-06 applies here too).
- `market-sale-redirect.ts#cropSaleRedirectFor` is advisory only and does not mutate; it offers spot/direct/elevator appropriately.
- Night limit orders enforce a *stricter* identity block (`market-system.ts` line 1764) than `sell_spot`, so a failed-identity lot cannot fill via limit order even though it can be sold on the spot.

### Delivery-window misses (F25-09)

- `sign_specialty_contract` pushes `{id: 'SPEC-DELIVERY-…', kind: 'delivery', dueDay, dueYearIndex, amountCents: null, productId: programmeId}` with **no `quantity` field**.
- `applyDeliveryWindowMisses` selects `item.kind === 'delivery' && (item.quantity ?? 0) > 1e-9`. Every specialty scheduled row fails that predicate, so specialty deliveries are never counted as missed, never dock standing and never post the 8 c/bu penalty.
- `postSpecialtySettlement` removes `SPEC-DELIV-*` rows (slot reservations) but not the `SPEC-DELIVERY-*` contract row; it remains and is surfaced as an extra `scheduled:` deadline without an enabling tool (F25-12).
- **Evidence class:** `source-verified`.

## Findings identified in this stage

- F25-02 (Critical), F25-03 (Critical), F25-05 (High), F25-06 (High), F25-08 (Medium), F25-09 (Medium), F25-12 (Low), F25-15 (Low), F25-17 (Low).


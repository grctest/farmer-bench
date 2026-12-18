# Findings and fixes — elevator buyer (`COUNTERPARTY.elevator`, `elevator-staff`, `spot_elevator`)

All findings below are **source-verified** against the current tree. Each carries an exact file/symbol fix and a positive and negative regression scenario. Severity rubric: Critical (core-loop blocker / state corruption / harness crash / money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), Low (localized schema/document/helper drift). No Critical finding was established; no runtime probe was performed.

---

## ELEV-H1 — High

**Negotiated sale settles without the severe-moisture and lien gates.**

- **Evidence (source-verified):**
  - `src/farmbench/tools/registry/advanced-systems.ts#settleNegotiatedSaleTool.invoke` (lines 618–831) checks expiry, `output` subject, accepted offer, replay (`session.note === 'settled'`), subject-lot identity, unit, quantity, the published engine-mark band, and `buyerStandingBlock`; then calls `sellSpotLot(state, lot.id, lot.productId, quantity, agreedPriceCents, ..., true, markCents)` directly. It does **not** call `assertLotSaleable`, `lienSaleStatusForLot` or `gradedLotSettlementBlock`.
  - `src/farmbench/tools/registry/logistics.ts#settle_elevator.invoke` does call `assertLotSaleable` (line 1473), `lienSaleStatusForLot` (line 1484) and `gradedLotSettlementBlock` (line 1536), so the two outlets do not enforce the same gates.
  - `src/farmbench/engine/markets.ts#sellSpotLot` *does* enforce `gradedLotSettlementBlock` internally (line 994), so the **food-safety/graded-lot withdrawal-and-shelf-life portion of the prior finding is resolved** for the negotiated path. The **severe-moisture** and **lien** portions remain open: `sellSpotLot` only forces a sample-grade quote for `sample` lots (line 1037); it never rejects a severe-moisture lot with `manage_storage`/`dry_batch`, and it never checks pledge state.
  - Gate authorities: `src/farmbench/engine/elevator.ts#assertLotSaleable` (returns a `LotSaleGate` with `enablingTool: 'manage_storage'`, `action: 'dry_batch'`), `src/farmbench/engine/lender.ts#lienSaleStatusForLot` (`saleBlocked`, `code`, `enablingTool: pay_off_lien|release_lien`).
- **Why High:** a buyer-standing/negotiation route can settle a wet lot that the elevator outlet refuses to receive, and can settle pledged collateral that the lien-aware outlet refuses — a major compliance/trust-boundary gap (and a standing bypass) rather than a cosmetic drift.
- **Exact fix:** in `src/farmbench/tools/registry/advanced-systems.ts`, import `assertLotSaleable` from `../../engine/elevator.ts` and `lienSaleStatusForLot` from `../../engine/lender.ts`; change `settleNegotiatedSaleTool.invoke` signature from `(state, args)` to `(state, args, context)`; immediately before the `sellSpotLot` call (line 780) insert:
  ```ts
  const saleGate = assertLotSaleable(lot, context?.catalog?.grainHandling);
  if (saleGate !== null) {
    return { state, code: saleGate.code ?? 'ELEVATOR_REJECTED',
      data: { sessionId, lotId: lot.id, ...saleGate } };
  }
  const lien = lienSaleStatusForLot(state, lot.id);
  if (lien.saleBlocked) {
    return { state, code: lien.code,
      data: { sessionId, lotId: lot.id, enablingTool: lien.enablingTool,
        reason: 'lender is co-payee on pledged proceeds' } };
  }
  ```
  Leave the `gradedLotSettlementBlock` enforcement in `sellSpotLot` as the single food-safety authority; do not add a second copy. Keep the session untouched on both new refusal paths so the deal can be reworked rather than silently reset.
- **Positive regression:** open an accepted `neg-buyer-standard` output session on a conforming, unpledged bushel lot → `settle_negotiated_sale` returns `OK`, posts cash once, records buyer reputation and stamps `note: 'settled'`.
- **Negative regression:** the same call on a lot whose moisture exceeds `elevator_severe_moisture_pct` returns `ELEVATOR_REJECTED` with `manage_storage`/`dry_batch` and no cash/lot mutation; on a pledged lot it returns the lien code with `pay_off_lien`/`release_lien`; a replay returns `ALREADY_SETTLED`.

---

## ELEV-M1 — Medium

**No named buyer person entity exists in any catalog; the buyer is only an id string.**

- **Evidence (source-verified):**
  - `src/farmbench/catalog/community.ts#loadCommunityCatalog` loads only `data/community/neighbours.json` and `data/community/landlords.json`; `assertCommunityReferences` validates only neighbour/landlord ids and names. There is no buyer-person record.
  - `src/farmbench/catalog/schemas.ts#MarketChannel.buyer_contact_id` is an optional string; `data/markets/markets.json` sets `"buyer_contact_id": "elevator-staff"` on `spot_elevator` (and, implausibly, on florist/cull/oil channels).
  - `src/farmbench/engine/reputation.ts#COUNTERPARTY.elevatorStaff = 'elevator-staff'` is a reputation key, not an entity. `src/farmbench/tools/registry/community.ts#buyerStaffView` builds the only "name" as `` `${channel.name} buyer contact` `` → "Local elevator spot buyer contact", a derived label, not a catalog person.
  - `src/farmbench/engine/buyer-standing.ts#buyerStandingKey` correctly folds `elevator-staff` → `elevator`, so standing is shared; that resolves the prior two-key concern but does not create a person.
- **Why Medium:** the prompt's reachability gate asks for a concrete buyer-staff entity the farmer can address. With only an abstract key plus a generated label, the stakeholder is under-modelled as a working counterparty (material agent friction), even though the sale mechanics work.
- **Exact fix:** add a named buyer-person record to the community catalog (new `data/community/buyers.json`, e.g. `{ id: 'elevator-staff', name: '<concrete name>', kind: 'buyer', channel_id: 'spot_elevator' }`), extend `CommunityCatalogSchema` in `src/farmbench/catalog/schemas.ts` and have `src/farmbench/catalog/community.ts#loadCommunityCatalog`/`assertCommunityReferences` read and validate it (unique id, non-empty name, valid `channel_id`). Then change `src/farmbench/tools/registry/community.ts#buyerStaffView` to resolve `name` from that record (fall back to the derived label only when the catalog row is absent) and expose the person id in `get_reputation`. Keep `COUNTERPARTY.elevatorStaff` and `buyerStandingKey` unchanged so the standing authority stays single.
- **Positive regression:** `get_reputation()` returns `buyerStaff.id = 'elevator-staff'` with a catalog-backed human name, and `open_negotiation(profileId: 'neg-buyer-standard')` addresses that same named id.
- **Negative regression:** a catalog with a duplicate or blank buyer-person id fails `loadCommunityCatalog` (same validation style as neighbours/landlords), and no second standing key is created.

---

## ELEV-M2 — Medium

**`get_elevator_matrix` prints a moisture-discount settlement line that the live settlement never charges.**

- **Evidence (source-verified):**
  - `src/farmbench/engine/elevator.ts#ElevatorBuyerOffer.discountCents` is documented "Reported for transparency only: settlement does not charge it, so it is not deducted from `netRevenueCents`" (lines 539–544), and `elevatorBuyerAlternatives` deliberately omits it from `netRevenueCents` (lines 658–668).
  - `src/farmbench/tools/registry/logistics.ts#getElevatorMatrix.invoke` passes `gradeDiscountCents: chosen.discountCents` into `buildSettlementTicket` (lines 873–881) and returns `ticketLines` and `settlementCents: ticket.netCents` (lines 912–914). The live `settle_elevator` ticket input (lines 1990–2000) has no such moisture-discount line, and `settledLotPriceCents`/`applyReputationTermsToSettlement` carry grade/reputation in the per-unit price instead.
  - Secondary drift (same preview): the matrix ticket also omits the `handlingCents` line (3¢/bu is posted at haul completion by `src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder`) and the `freightCents` line (posted by `haul_load`), so `settlementCents` is not the realized cash net.
- **Why Medium:** a read-only tool materially misleads the agent about payable cash and overstates deductions; it is not a money mint (preview posts nothing) but it drives bad sale decisions.
- **Exact fix:** in `src/farmbench/tools/registry/logistics.ts#getElevatorMatrix.invoke`, remove `gradeDiscountCents: chosen.discountCents` from the `buildSettlementTicket` input; add `disclosedMoistureDiscountCents: chosen?.discountCents ?? 0` as a plain field in `data` (not a ticket line). Optionally add `handlingCents: handlingFeeCents(quantityBu)` and `freightCents: freightCostCents(haulDistanceKm(chosen?.buyerId ?? 'elevator', state), truckLoadsForBushels(quantityBu))` to the preview ticket so it reconciles to posted cash. Update the `description` string to say the moisture discount is disclosed, not settled.
- **Positive regression:** for a wet-but-accepted lot, `get_elevator_matrix` `ticketLines` contain no moisture-derived `grade_discount` line, and `settlementCents` equals `settle_elevator`'s `settlementCents` for the same lot/price; the moisture figure appears only under `disclosedMoistureDiscountCents`.
- **Negative regression:** an agent cannot lower realized cash by supplying a moisture discount (no caller key reaches the ticket); a supplied `moisturePct` that differs from lot truth is already echoed in `ignoredArgs` (line 889–892).

---

## ELEV-L1 — Low

**`elevator-staff` reputation record is a stale duplicate that never moves.**

- **Evidence (source-verified):** `src/farmbench/engine/reputation.ts#createReputationState` seeds every `Object.values(COUNTERPARTY)` value, including both `elevator` and `elevator-staff`, as separate neutral records; `#reputationReport` lists all of them. `src/farmbench/engine/buyer-standing.ts#recordBuyerSale` writes via `standingKeyForBuyer` → `elevator` only, and `getBuyerStanding` reads the canonical key. `get_reputation()` therefore still reports an `elevator-staff` row frozen at score 50.
- **Exact fix:** in `src/farmbench/engine/reputation.ts#createReputationState`, filter the duplicate out of the seed list (`Object.values(COUNTERPARTY).filter(id => id !== COUNTERPARTY.elevatorStaff)`), and in `#reputationReport` (or `get_reputation`'s consumer) collapse any persisted `elevator-staff` record through `buyerStandingKey` to the canonical `elevator` row with an `aliasOf` marker. Alternatively add `getCounterpartyReputation(state, key)` alias resolution in `src/farmbench/engine/buyer-standing.ts#buyerStandingKey` consumers so no stale key is ever readable as an independent score.
- **Positive regression:** after one elevator sale, `get_reputation()` shows one moved buyer standing for both `elevator` and `elevator-staff` queries.
- **Negative regression:** a fabricated persisted `elevator-staff` record at score 100 cannot change buyer price/terms (all reads resolve to the canonical key).

---

## ELEV-L2 — Low

**Slot accounting is coarse and the two slot reads disagree.**

- **Evidence (source-verified):**
  - `src/farmbench/engine/competitor-arena.ts#elevatorSlots` (lines 121–142) computes one aggregate `bookedUnits = min(5000, Σ competitorBookedUnits)` and assigns that **same** value to every one of the 7 daily slots (`ELEVATOR_SLOT_DAYS = 7`); only `ownerId` rotates with `index`.
  - `src/farmbench/tools/registry/foundation.ts#elevatorSlotReport` (lines 1019–1032) reports `availableUnits = capacityUnits - bookedUnits`; `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` elevator slice (lines 1952–1976) reports `availableUnits = capacityUnits - bookedUnits - farmBookedUnits`. The two provider-visible reads disagree once the farm books a slot.
  - `competitorQueueBuForDay` (logistics.ts:283–290) sums the same per-day `bookedUnits`, so all NPC queue pressure is identical across days.
- **Exact fix:** in `competitor-arena.ts#elevatorSlots`, derive per-day NPC bookings from a seeded per-day draw (e.g. `uniform(seed, 'competitors', absoluteDay, 'elevator-booked', 0)` scaled to `ELEVATOR_DAILY_CAPACITY_UNITS`, capped) instead of one aggregate for all days. Add a shared `elevatorSlotFreeUnits(slot)` helper and use it in both `foundation.ts#elevatorSlotReport` and the `observe-views.ts` elevator slice so `availableUnits` always subtracts `farmBookedUnits`.
- **Positive regression:** two adjacent days show different NPC bookings, and both `get_elevator_slots` and `get_observation().sales.elevator` report the same `availableUnits` for a slot carrying a farm reservation.
- **Negative regression:** a fully booked slot reports `availableUnits: 0` in both reads and `schedule_delivery` returns `SLOT_FULL` with a `nextAvailableDay`.

---

## ELEV-L3 — Low

**`elevatorSettlementCents` numeric overload is an uncalled legacy formula still echoed by the no-lot preview.**

- **Evidence (source-verified):** `src/farmbench/engine/elevator.ts#elevatorSettlementCents` (lines 296–311) is a legacy numeric calculator; only its object overload delegates to `buildSettlementTicket` (line 302–304). `src/farmbench/validity/authority-map.ts:43` records "Legacy published calculator with no internal caller; live settlement uses buildSettlementTicket and the rate-based grade discount" (**committed-artifact**). `settle_elevator.invoke`'s no-lot branch (logistics.ts:1417–1431) still returns `PREVIEW_ONLY` with `amount = quantityBu*price − discount − drying`, i.e. the legacy formula.
- **Exact fix:** in `src/farmbench/tools/registry/logistics.ts#settle_elevator.invoke`, replace the no-lot arithmetic with a canonical `buildSettlementTicket({ quantityBu, priceCentsPerBu, gradeDiscountCents: discountCents, dryingFeeCents: dryingCents }).netCents` (or keep `PREVIEW_ONLY` but add `legacyFormula: true` and `calculator: true` and document it as advisory). In `src/farmbench/engine/elevator.ts#elevatorSettlementCents`, mark the numeric branch `advisoryOnly: true` in its doc/result or drop the numeric overload from `src/farmbench/public/engine.ts` and `public/engine-markets.ts` while keeping the ticket overload.
- **Positive regression:** a no-lot `settle_elevator` preview and `get_elevator_matrix` use the same line-item formula and produce identical `settlementCents` for identical inputs.
- **Negative regression:** no handler posts cash from the numeric overload; `PREVIEW_ONLY` still mutates no inventory, cash or ledger.

---

## ELEV-L4 — Low

**A buyer negotiation profile can be paired with a non-buyer/non-output counterparty.**

- **Evidence (source-verified):** `src/farmbench/tools/registry/advanced-systems.ts#openNegotiationTool.invoke` resolves `profile` from `profileId`/`counterpartyKind` (lines 392–400), forces `counterpartyId = COUNTERPARTY.elevatorStaff` for any `profile.counterparty_kind === 'buyer'` (lines 447–452), but validates `subjectKind` only against `['input','output','lease','wage']` (lines 402–409) with no buyer↔output consistency check. `src/farmbench/engine/negotiation.ts#createNegotiationSession` sets `counterpartyKind: 'landlord'` for `subjectKind === 'lease'` (lines 406–409), so `#makeNegotiationOfferTool` (advanced-systems.ts:537–540) then resolves `neg-landlord-standard` while the hidden price was seeded with `neg-buyer-standard`; `subjectKind: 'input'` flips `negotiationDirection` to `farmer_buys` against "elevator-staff".
- **Exact fix:** in `#openNegotiationTool.invoke`, after profile resolution, reject mismatches: if `profile.counterparty_kind === 'buyer' && subjectKind !== 'output'`, return `VALIDATION_ERROR` with `reason: 'buyer profiles only negotiate output sales'` and persist no session. Mirror the check in `#makeNegotiationOfferTool` by resolving the profile from the persisted buyer profile id rather than from `session.counterpartyKind` when `counterpartyId === COUNTERPARTY.elevatorStaff`.
- **Positive regression:** `open_negotiation(profileId: 'neg-buyer-standard', subjectKind: 'output')` opens with `counterpartyId: 'elevator-staff'`, `maxRounds: 4`, `expiresDay = openedDay + 5`, and `make_negotiation_offer` concedes under `neg-buyer-standard` (1.5%/1%, 20% weight, 10% spread).
- **Negative regression:** `open_negotiation(profileId: 'neg-buyer-standard', subjectKind: 'input' | 'lease')` returns `VALIDATION_ERROR` and writes no session.

---

## Resolved since prior audit (do not re-report as open)

Derived from current source during this audit (all **source-verified**):

- **ELEV-A1 / prior "no named buyer person ID is outdated" claim.** Partially resolved: `COUNTERPARTY.elevatorStaff` and the channel `buyer_contact_id` now exist, so the abstract key is real and folded into one standing authority (`src/farmbench/engine/buyer-standing.ts#buyerStandingKey`, `#standingKeyForBuyer`). The stronger requirement — a *named person entity in a catalog* — is **not** met; that remains open as ELEV-M1 above. The prior report's "Pass" on this point was overstated.
- **ELEV-A2 / two standing keys.** Resolved: `buyerStandingKey` maps `elevator-staff` → `elevator`, `standingKeyForBuyer` also folds `spot_elevator`, and `recordBuyerSale` writes the canonical key. Negotiation reads and elevator sales now share one standing authority. (The stale duplicate *record* is ELEV-L1, a separate Low issue.)
- **Food-safety portion of ELEV-H1.** Resolved for the negotiated path by `src/farmbench/engine/markets.ts#sellSpotLot` enforcing `gradedLotSettlementBlock` internally (line 994). The lien and severe-moisture portions remain open and are reported as ELEV-H1.
- **`neg-buyer-standard` profile values.** Verified against `src/farmbench/catalog/data/negotiation/profiles.json`: 4 rounds, 1.5%/1% concession, 20% relationship weight, 10% reservation spread, 5-day expiry — matches the published boundary (**committed-artifact**).
- **Prompt's listed remediation items.** Verified present in current source and **not re-reported**: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE` (`delegation.ts:41`), `MAX_SPEND_AUTHORITY_CENTS` (`workforce.ts:68`), `regulatorStandingView` (`reputation.ts:492`, consumed in `observe-views.ts:6055`), `workWindowGateForOrder` (`work-windows.ts:340`), `NIGHT_RESERVE_OVERTIME_MULTIPLIER` (`labour-management.ts:174`), per-role wage bands, `orderHours = 0` at Night, named-lessor standing in NAV, supplier/buyer standing consequences and certification gates. These are outside the elevator-buyer scope and hold in the current tree.
- **No runtime probe.** The prompt's note "No runtime probe was performed" is preserved: this re-audit is source-only and makes no dispatcher-success claim.

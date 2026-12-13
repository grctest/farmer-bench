# Findings and fixes - elevator buyer

Counts: **Critical 0, High 1, Medium 2, Low 4** (7 total).
Evidence: source-verified. No runtime probe was performed.

---

## ELEV-H1 - Negotiated sale settles without the lien, food-safety or severe-moisture gates

- **Severity:** High (compliance bypass; an unsafe or pledged lot can become cash)
- **Evidence:** source-verified
- **Exact locations:** `src/farmbench/tools/registry/advanced-systems.ts:586-780`
  (`settle_negotiated_sale`; checks session status, lot, unit, price band and
  `buyerStandingBlock` only, then calls `sellSpotLot` at `:726-742`).
  Contrast the enforced gates at
  `src/farmbench/tools/registry/logistics.ts:1481-1502` (`assertLotSaleable`,
  `lienSaleStatusForLot`), `src/farmbench/tools/registry/markets-tool-sell-spot.ts:203-247`
  (standing, lien) and `src/farmbench/tools/registry/community.ts` donation
  paths (`lotConsumptionBlock`).
- **Why it matters:** `sellSpotLot` (`engine/markets.ts:940`) checks reserved
  quantity but not liens, food-safety holds, withdrawal intervals or severe
  moisture. The negotiated path therefore lets a pledged collateral lot, a lot
  on a residue/withdrawal hold, or a severely wet lot be sold at an in-band
  price - something the elevator, spot and donation paths refuse. The
  negotiation is the elevator buyer's own route (`elevator-staff` is forced for
  buyer profiles), so it is a real bypass of this buyer's gates.
- **Exact fix:** in `settle_negotiated_sale`, before `sellSpotLot`, call
  `lienSaleStatusForLot(state, lot.id)` and return its structured refusal when
  `saleBlocked`; call `assertLotSaleable(lot, context?.catalog?.grainHandling)`
  and the shared `lotConsumptionBlock`; honour `buyerStandingBlock` as today.
- **Positive regression:** an unpledged, safe, dry lot negotiates and settles
  once with a balanced ledger entry.
- **Negative regression:** a pledged lot or a held/wet lot -> refusal code with
  an enabling tool, inventory and cash unchanged; no session marked settled.

---

## ELEV-M1 - No named buyer person entity; the buyer is only an id string

- **Severity:** Medium (reachability/identity gap)
- **Evidence:** source-verified
- **Exact locations:** `src/farmbench/engine/reputation.ts:16-43`
  (`elevator`, `elevator-staff`), `catalog/data/markets/markets.json:36`
  (`buyer_contact_id`), `src/farmbench/engine/buyer-standing.ts:26-36`
  (folding). No catalog person/contact entity exists anywhere under
  `src/farmbench/catalog/data/`.
- **Why it matters:** the farmer can address `elevator-staff`, but the buyer has
  no name, role record or profile - only a string id that folds into the
  `elevator` reputation key. An agent reasoning about "the buyer" has no stable
  person entity to refer to, and any future per-person standing would collide
  with the folded key.
- **Exact fix:** add a named buyer contact entity to the markets catalog (id,
  display name, role, channel binding) and resolve `buyer_contact_id` to it,
  keeping `buyerStandingKey` folding for standing.
- **Positive regression:** `get_reputation('elevator-staff')` and the channel
  contact resolve to the same named entity.
- **Negative regression:** an unknown contact id still falls back to the
  channel's buyer key without creating a second standing.

---

## ELEV-M2 - Matrix preview prints a moisture discount line that settlement never charges

- **Severity:** Medium (misleading pre-delivery economics)
- **Evidence:** source-verified
- **Exact locations:** `src/farmbench/tools/registry/logistics.ts:866-885`
  (`get_elevator_matrix` passes `gradeDiscountCents: chosen.discountCents` into
  `buildSettlementTicket`); `src/farmbench/engine/elevator.ts:620-655` documents
  that `discountCents` is the moisture discount and that the settlement path
  never charges it; `settle_elevator` builds its ticket from the real grade
  haircut instead (`logistics.ts:1782-1810`).
- **Why it matters:** the preview ticket and `settlementCents` understate what
  the buyer will actually pay, and the line is labelled `grade_discount` though
  it is a moisture discount. An agent planning a sale sees a phantom deduction.
- **Exact fix:** drop `discountCents` from the preview ticket (or label it
  `moisture_discount_preview` and mark it non-settling), and pass the same
  grade-haircut line the settlement path computes.
- **Positive regression:** preview `settlementCents` equals the cash posted by a
  subsequent `settle_elevator` for the same lot (dry, no queue).
- **Negative regression:** a wet lot still shows `disposition: dry` and the
  drying charge, which settlement does charge.

---

## ELEV-L1 - `elevator-staff` reputation record is a stale duplicate that never moves

- **Severity:** Low
- **Evidence:** source-verified
- **Exact locations:** `src/farmbench/engine/reputation.ts:27,533-541`
  (seeded), `src/farmbench/engine/buyer-standing.ts:26-36,180-186` (sales fold to
  `elevator`). `get_reputation('elevator-staff')` returns the frozen record
  (`registry/community.ts:455-468`).
- **Why it matters:** two ids appear to be the same buyer but report different
  scores; the staff id never changes, so an agent can misread buyer standing.
- **Exact fix:** have `get_reputation` resolve `elevator-staff` through
  `buyerStandingKey` (or remove the duplicate seed) and report the elevator's
  live score with a `standingKey` field.
- **Positive regression:** both ids report the same live score after a sale.
- **Negative regression:** an unknown id keeps its own record.

---

## ELEV-L2 - Slot accounting is coarse and the two slot reads disagree

- **Severity:** Low
- **Evidence:** source-verified
- **Exact locations:** `src/farmbench/engine/competitor-arena.ts:110-160`
  (one aggregate `bookedUnits` copied to all seven days);
  `src/farmbench/tools/registry/foundation.ts:994-1010`
  (`availableUnits = capacity - booked`, farm bookings not subtracted);
  `src/farmbench/engine/observe-views.ts:1515-1519` (farm bookings subtracted).
- **Why it matters:** queue depth is identical every day, and `get_elevator_slots`
  overstates free capacity by the farm's own reservations.
- **Exact fix:** derive per-day NPC bookings, and subtract `farmBookedUnits` in
  `elevatorSlotReport` exactly as the observation slice does.
- **Positive regression:** after booking 200 bu, both reads show 200 fewer available.
- **Negative regression:** with no farm booking the two reads are identical.

---

## ELEV-L3 - `elevatorSettlementCents` numeric overload is an uncalled legacy formula

- **Severity:** Low
- **Evidence:** source-verified
- **Exact location:** `src/farmbench/engine/elevator.ts:295-330`; no internal
  caller uses the numeric overload (the live path uses
  `buildSettlementTicket`, `registry/logistics.ts:2038`).
- **Why it matters:** two published settlement formulas can drift; an agent or
  tool trusting the helper can quote a different number than settlement pays.
- **Exact fix:** delegate the numeric overload to `buildSettlementTicket` or
  mark it deprecated in its description.
- **Positive regression:** helper and ticket agree on a sample load.
- **Negative regression:** a rejected load returns zero, not a negative amount.

---

## ELEV-L4 - A buyer negotiation profile can be paired with a non-buyer counterparty

- **Severity:** Low
- **Evidence:** source-verified
- **Exact location:** `src/farmbench/tools/registry/advanced-systems.ts:375-430`
  (profile chosen by caller `profileId` or `counterpartyKind`; a buyer profile
  rewrites `counterpartyId` to `elevator-staff`).
- **Why it matters:** `open_negotiation` does not validate that the profile kind
  matches the named counterparty; a caller can open a "buyer" session while
  naming a supplier, and the session silently stores `elevator-staff`. The
  rewrite is disclosed in `ignoredArgs`, but the session record no longer
  reflects the request.
- **Exact fix:** resolve `counterpartyKind` from the counterparty id (via
  `counterpartyKind`) and reject a mismatched profile with a specific code.
- **Positive regression:** `elevator-staff` + `neg-buyer-standard` opens.
- **Negative regression:** `input_supplier` + `neg-buyer-standard` -> rejection,
  no session created.

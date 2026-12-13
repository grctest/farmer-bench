# Findings and fixes - cooperative representative

Counts: **Critical 0, High 1, Medium 6, Low 3** (10 total).
Evidence classes: source-verified unless noted. No runtime probe was performed.
Prior-run ids COOP-M1, COOP-M2 and COOP-L1 are preserved where re-confirmed.

---

## COOP-H1 - The co-op's standing is split across three stores, and the premium reads a different one than buyer tools report

- **Severity:** High (materially misleading terms; a defaulted or unreliable member can keep the premium)
- **Evidence:** source-verified
- **Exact locations:**
  - `src/farmbench/tools/registry/community.ts:676-688` - premium gate reads
    `findNeighbour(state,'neighbour-coop').standing`.
  - `src/farmbench/engine/buyer-standing.ts:103-157` - `getBuyerStanding`
    blends `reputation['coop_contract']` with
    `marketSalePaths.counterpartyStanding['coop_contract']`.
  - `src/farmbench/engine/market-system.ts:1042-1050,1125-1138` - a missed
    delivery window writes only the delivery store.
  - `src/farmbench/tools/registry/community.ts:455-468` - `get_reputation`
    for `coop_contract` reads only the reputation store.
- **Why it matters:** one co-op relationship has three persisted standing
  values with three different readers: neighbour standing (premium), blended
  buyer standing (suspension and the `deliver_to_coop` band), and the raw
  reputation record (`get_reputation`). A missed co-op delivery lowers only the
  delivery store, so the 2% premium is untouched; a capital-call default lowers
  reputation and neighbour standing but not the delivery store. No single tool
  reports the standing that actually gates the premium.
- **Exact fix:** make `neighbour-coop` the single co-op standing authority:
  have `applyDeliveryWindowMisses` mirror co-op misses through
  `adjustNeighbourStanding(state, COOP_NEIGHBOUR_ID, delta, clock)` (or make the
  premium read `getBuyerStanding(state, COOP_DELIVERY_BUYER_ID).score`), and
  extend the `get_reputation` co-op branch to return `deliveryStanding` and the
  neighbour standing alongside the reputation score.
- **Positive regression:** book and miss a co-op delivery -> neighbour standing
  and the reported buyer score both fall; premium eligibility flips below 65.
- **Negative regression:** an unrelated buyer's miss does not move co-op
  standing; a co-op delivery with a cleared booking raises all reported views
  consistently.

---

## COOP-M1 - Co-op delivery bypasses the same-day booking it advertises

- **Severity:** Medium
- **Evidence:** source-verified
- **Exact location:** `src/farmbench/tools/registry/community.ts:498-503`
  (description), `:654-663` (booking optional), `:628` (capacity from channel).
- **Why it matters:** the description says delivery "consumes a same-day co-op
  delivery booking", but when no single booking covers the bushels,
  `clearanceBu` is 0 and the sale proceeds. Capacity is checked only against
  booked bushels, so the receiving queue and slot contention can be skipped; two
  partial bookings (100 + 100) also fail to cover a 150-bu delivery while the
  capacity check passes.
- **Exact fix:** require a covering booking before pricing; return a specific
  `SLOT_REQUIRED` with `enablingTool: 'schedule_delivery'` when none covers the
  bushels, and consume bookings greedily (or reject when the sum cannot cover).
- **Positive regression:** book 200 bu for `coop_contract`, deliver 200 -> OK,
  booking cleared.
- **Negative regression:** deliver with no booking -> `SLOT_REQUIRED`,
  inventory and cash unchanged.

---

## COOP-M2 - Delivery settlement receipt id is generated but never persisted

- **Severity:** Medium
- **Evidence:** source-verified
- **Exact location:** `src/farmbench/tools/registry/community.ts:721`
  (`SETTLE-COOP-...` from `ledger.postings.length + 1`), returned at `:849`.
- **Why it matters:** nothing stores or checks the id on retry. Replay safety
  rests entirely on inventory reduction, so an echoed receipt cannot be
  recognised as a replay and the advertised settlement id is not a durable
  receipt.
- **Exact fix:** persist a `coopSettlements[]` receipt keyed by a state-derived
  id (lot, year, day, booking), reject a replay with `ALREADY_SETTLED`, and
  mirror `elevatorSettlementTicketId`/`persistElevatorSettlement`
  (`src/farmbench/engine/elevator.ts`).
- **Positive regression:** two different lots on one day produce two distinct
  persisted receipts.
- **Negative regression:** repeat the same lot/day -> `ALREADY_SETTLED`, no
  second cash or patronage posting.

---

## COOP-M3 - The same co-op buyer publishes two different daily capacities

- **Severity:** Medium (hidden state / agent friction)
- **Evidence:** source-verified
- **Exact locations:** `src/farmbench/catalog/data/markets/markets.json:43-63`
  (`daily_capacity_units: 4000`), `src/farmbench/catalog/data/grain-handling/receiving.json:16-18`
  (`capacity_bu_per_day: 6000`), read by `deliver_to_coop` at
  `registry/community.ts:628` and by booking/haul at
  `registry/logistics.ts:130-190,443-530`.
- **Why it matters:** `schedule_delivery` can book 6,000 bu, after which
  `deliver_to_coop` refuses with `SLOT_FULL` above 4,000. The two authorities
  disagree for one buyer, so an agent can plan against the wrong number.
- **Exact fix:** derive both from one catalog value (e.g. have
  `deliver_to_coop` read `receivingCapacityBu(catalog,'coop_contract')`), or
  document one as the physical receiving cap and the other as the contract cap
  and enforce both consistently.
- **Positive regression:** a booking and a delivery for the same bushels agree on the cap.
- **Negative regression:** exceeding the single published cap still returns
  `SLOT_FULL` with the same number in both paths.

---

## COOP-M4 - A missed co-op delivery is not a co-op default and does not touch the premium gate

- **Severity:** Medium
- **Evidence:** source-verified
- **Exact locations:** `src/farmbench/engine/market-system.ts:1026-1139`
  (`applyDeliveryWindowMisses`), `registry/community.ts:676-688` (premium
  reads neighbour standing), `src/farmbench/engine/coop-system.ts` (no delivery
  default path; only capital-call defaults).
- **Why it matters:** the prompt's named failure "missed delivery default" is
  only the generic buyer-window penalty: 8 c/bu cash, a delivery-store standing
  hit and a marker. Co-op equity, membership, patronage and premium are
  unaffected, and the neighbour standing that gates the premium is never docked
  by a miss. A member can repeatedly miss co-op windows and still qualify for
  the premium.
- **Exact fix:** route co-op window misses through the co-op domain (e.g. a
  `COOP_DELIVERY_DEFAULT` notice with a published standing/equity delta and a
  premium suspension until the miss marker clears), and mirror the delta into
  neighbour standing.
- **Positive regression:** miss a co-op booking -> premium suspended and
  neighbour standing docked; fulfilling the next booking clears the suspension.
- **Negative regression:** missing a non-co-op buyer's window leaves co-op
  standing and premium untouched.

---

## COOP-M5 - Defaulted-call debt is unreachable across the year boundary

- **Severity:** Medium (recovery path dead after year rollover)
- **Evidence:** source-verified
- **Exact locations:** `src/farmbench/engine/coop-system.ts:185-187`
  (`coopCallDebtKey(yearIndex)`), `registry/finance.ts:2496` (`pay_coop_call`
  reads the current year key only), `engine/observe.ts:3832-3836` (`defaulted`
  scans every year's marker), `engine/coop-system.ts:311-337`
  (`coopDefaultExposure` also reads the current year).
- **Why it matters:** a call that defaults in year N leaves
  `coop_call_default_cents:N` in `programsState.funds`. In year N+1 the
  observation still advertises `pay_coop_call`, but the tool returns
  `NO_DEFAULT`, so the debt can never be paid and the equity never restored.
  The year-end failure path also zeroes equity, leaving the stale debt marker.
- **Exact fix:** scan `funds` for every `coop_call_default_cents:*` key (oldest
  first) in `pay_coop_call` and `coopDefaultExposure`, or clear/roll the marker
  at the year boundary with a notice.
- **Positive regression:** default in year 1, pay in year 2 -> debt settles and
  equity is restored.
- **Negative regression:** with no default marker -> `NO_DEFAULT`, no posting.

---

## COOP-M6 - `deliver_to_coop` ignores the channel's crop list and delivery slot

- **Severity:** Medium
- **Evidence:** source-verified
- **Exact locations:** `src/farmbench/tools/registry/community.ts:505-520`
  (no crop/slot check), channel `crop_ids` and `delivery_slots: ["morning"]`
  at `markets.json:43-63`; the haul path does filter by `crop_ids`
  (`registry/logistics.ts:443-530`).
- **Why it matters:** any bushel lot (e.g. oats, barley, alfalfa) can be
  delivered to the co-op with the co-op price and 5 c/bu patronage, and delivery
  is accepted in afternoon/evening even though the channel is morning-only. The
  same channel through the haul path enforces both. That is an eligibility
  bypass, not just a display difference.
- **Exact fix:** resolve the channel, require
  `channel.crop_ids.includes(lot.productId)`, and call
  `deliveryWithinHours(clock.phase, channel.delivery_slots)` with an
  `OUT_OF_HOURS` rejection.
- **Positive regression:** listed crop in the morning -> OK.
- **Negative regression:** unlisted crop or afternoon delivery -> specific
  rejection, no cash or inventory movement.

---

## COOP-M7 - Co-op delivery skips the lien-aware sale gate used by other outlets

- **Severity:** Medium
- **Evidence:** source-verified
- **Exact locations:** `src/farmbench/tools/registry/community.ts:505-873`
  (`deliver_to_coop` never calls `lienSaleStatusForLot`/`lienSaleGuard`);
  contrast `src/farmbench/tools/registry/markets-tool-sell-spot.ts:219-247`,
  `src/farmbench/tools/registry/logistics.ts:1489-1502`,
  `src/farmbench/tools/registry/community.ts:1380+` (donation path).
- **Why it matters:** `lat.md/finance.md#Lender covenants and collateral`
  states that spot, elevator, direct, livestock-product, donation and
  forced-sale disposal paths ask the one lien query. A pledged lot with no
  recorded lien release can still be delivered to the co-op and converted to
  cash, so the lender's co-payee claim is bypassed on this outlet.
- **Exact fix:** call `lienSaleStatusForLot(state, lot.id)` before pricing and
  return its structured code with `enablingTool` when `saleBlocked`, as
  `settle_elevator` does.
- **Positive regression:** an unpledged lot delivers normally.
- **Negative regression:** a pledged lot with no release -> `SALE_REQUIRES_LIEN_RELEASE`,
  inventory and cash unchanged.

---

## COOP-L1 - Premium threshold constant is published but not the applied authority

- **Severity:** Low
- **Evidence:** source-verified
- **Exact location:** `src/farmbench/tools/registry/community.ts:127`
  (`COOP_PREMIUM_MIN_NEIGHBOUR_STANDING = 65`) vs `:676-678` (band-order
  comparison against `friendly`).
- **Why it matters:** the two agree today, but a band change would silently
  desynchronize the disclosed threshold from the applied one.
- **Exact fix:** test `coopNeighbourStanding >= COOP_PREMIUM_MIN_NEIGHBOUR_STANDING`
  (and derive the band for display), or derive the constant from the band.
- **Positive regression:** standing 65 -> premium.
- **Negative regression:** standing 64 -> no premium, same threshold in data.

---

## COOP-L2 - Reported premium and price are not the settled amounts

- **Severity:** Low
- **Evidence:** source-verified
- **Exact location:** `src/farmbench/tools/registry/community.ts:838-846`
  (`premiumCents` uses `bushels`, not `conformingBushels`; `priceCentsPerBu` is
  the co-op quote even when `sellSpotLot` settles a sample-grade lot at the
  elevator authoritative quote, `engine/markets.ts:1031-1038`).
- **Why it matters:** the agent sees a premium/price larger than the cash
  actually posted when shrink applies, and a co-op price that was not paid for a
  sample-grade lot.
- **Exact fix:** report the settled per-unit price and compute
  `premiumCents` from `conformingBushels` (or echo `sale.revenueCents` as the
  only authority).
- **Positive regression:** wet lot -> reported premium equals paid premium.
- **Negative regression:** dry lot -> unchanged numbers.

---

## COOP-L3 - Cap-reached notice names `coop_capital_call` after the same Night's default

- **Severity:** Low
- **Evidence:** source-verified
- **Exact location:** `src/farmbench/engine/coop-system.ts:364-387`
  (cap notice emitted), `:283-299` + `:195-275` (default in the same Night),
  `engine/observe-alerts.ts:3849` (`DEFERRAL_CAP_REACHED` -> `coop_capital_call`).
- **Why it matters:** the notice survives the default, so an agent following it
  gets `NO_OUTSTANDING_CALL`; the correct tool is `pay_coop_call` once defaulted.
- **Exact fix:** when the call defaults in the same pass, emit the default notice
  only (or make the cap notice's enabling tool conditional on the item still
  being scheduled).
- **Positive regression:** after a cap-reached default the only co-op hint is `pay_coop_call`.
- **Negative regression:** a cap-reached but still-deferred call keeps the `coop_capital_call` hint.

---

## Checked and not reported (resolved or out of scope)

- Stale co-op snapshot across multiple due calls in
  `settleDueCoopCapitalCalls`: fixed in current source by the per-iteration
  re-read at `coop-system.ts:413-416` (prior NEW-01 closed).
- `npc-prairie` vs `neighbour-coop` confusion: no shared id or alias exists.
- Home life / social relationship with the co-op representative: out of scope by design.
- `record_coop_failure` lets the agent self-declare a failure (a voluntary loss, not an exploit): noted, not ranked.

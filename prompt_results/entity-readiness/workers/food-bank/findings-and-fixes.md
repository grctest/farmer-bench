# Findings and fixes - food bank

Counts: **Critical 0, High 0, Medium 3, Low 3** (6 total).
Evidence: source-verified. No runtime probe was performed.

---

## FB-M1 - `donate` ignores the schema-admitted `productId` alias and can fall into the cash branch

- **Severity:** Medium (wrong-branch action; a caller can donate cash while intending to donate produce)
- **Evidence:** source-verified
- **Exact locations:** `src/farmbench/tools/registry/community.ts:1397`
  (`const productId = stringArg(input, 'product')` only);
  `src/farmbench/tools/input-schema-fallbacks.ts:47-63` (the exported schema for
  `donate` admits both `product` and `productId`); cash branch at
  `registry/community.ts:1490-1530`.
- **Why it matters:** `{productId: 'corn', quantity: 10, actingAs: 'owner'}`
  passes schema validation but `product` is empty, so the handler takes the cash
  branch and returns `VALIDATION_ERROR` for `amountCents`. If the call also
  carries `amountCents`, it donates that cash instead of the lot - a materially
  different action with no warning. `trade_with_neighbour` reads
  `product || productId` (`:901-902`), so the two neighbour tools disagree.
- **Exact fix:** `const productId = stringArg(input, 'product') || stringArg(input, 'productId');`
  and, when both are present with different values, reject with a specific
  `VALIDATION_ERROR`.
- **Positive regression:** `donate {productId, quantity, actingAs}` donates the lot (no cash movement).
- **Negative regression:** `donate {product:'corn', productId:'soybean', ...}` -> validation error, no state change.

---

## FB-M2 - Donation can consume a lot reserved for a pending haul or crop-share settlement

- **Severity:** Medium (double-use of committed inventory)
- **Evidence:** source-verified
- **Exact locations:** `src/farmbench/tools/registry/community.ts:1469-1488`
  (inventory reduced by quantity with no reservation check); contrast
  `src/farmbench/engine/markets.ts:999-1012` (`sellSpotLot` refuses
  `cropShareReservedQuantity` + `haulReservedQuantity`), and the haul
  reservation at `registry/logistics.ts:1000-1010`.
- **Why it matters:** donor grain already promised to a pending haul (or a
  crop-share settlement) can be given away, so the later haul settles short or
  fails after the grain is gone. It also breaks the "a lot cannot be both sold
  and donated" claim for a committed lot.
- **Exact fix:** before reducing inventory, compute the reserved quantity as
  `sellSpotLot` does and refuse with a specific code naming the enabling tool
  (`get_work_orders`/`settle_crop_share`) when the donation exceeds the
  unreserved quantity.
- **Positive regression:** unreserved lot donates normally.
- **Negative regression:** a lot reserved by a pending haul -> refusal, lot and booking unchanged.

---

## FB-M3 - Donation receipts grow without bound and eventually trip a hard invariant

- **Severity:** Medium (state growth; a long run crashes the harness)
- **Evidence:** source-verified
- **Exact locations:** `src/farmbench/engine/community.ts:341-356`
  (`resetFoodBankIntake` preserves `donations` forever; no pruning anywhere);
  `src/farmbench/engine/state/invariants-community.ts:87-88` (throws when
  `donations.length > 10_000`); `src/farmbench/engine/community.ts:538` and
  `registry/community.ts` `get_community` return the entire history.
- **Why it matters:** every donation appends a record that is never trimmed.
  At 10,001 records `assertStateInvariants` throws on every tick - a harness
  fault - and even before that, `get_community` output grows without bound,
  wasting the agent's context. The replay guard only needs a bounded recent
  window (or a keyed set).
- **Exact fix:** cap the persisted history (e.g. keep the newest N records,
  `N < 10_000`, with a documented constant) while retaining a compact
  transfer-id set for replay checks, or raise the invariant limit and prune on
  the Night reset. Expose only the recent slice in `get_community`.
- **Positive regression:** 10,001st donation succeeds and the oldest receipt is pruned; the newest transfer id is still refused on replay.
- **Negative regression:** a duplicate of a retained id is still `DUPLICATE_DONATION`.

---

## FB-L1 - The food bank has no `trade_with_neighbour` path

- **Severity:** Low
- **Evidence:** source-verified
- **Exact locations:** `src/farmbench/engine/community.ts:99-102`
  (`TRADE_COUNTERPARTY_KINDS` = `farm`/`beekeepers` only);
  `src/farmbench/tools/registry/community.ts:880-895` (`INVALID_COUNTERPARTY`).
- **Why it matters:** the audit brief describes the outlet as exposed through
  both `donate` and `trade_with_neighbour`; only `donate` can address the food
  bank. This is coherent with the non-cash boundary (a food bank should not be a
  buyer), but the public surface does not match the description, so an agent may
  waste a call.
- **Exact fix:** document that the food bank is donation-only in the tool
  description and `lat.md`, and have the rejection name `donate` as the
  `enablingTool` for `food_bank`/`town` kinds.
- **Positive regression:** `trade_with_neighbour` with the food bank returns a rejection that names `donate`.
- **Negative regression:** trade with a farm neighbour still works.

---

## FB-L2 - Two different formulas neutralize donated standing

- **Severity:** Low
- **Evidence:** source-verified
- **Exact locations:** `src/farmbench/engine/community.ts:464-473`
  (`pricedStandingPoints`: removes donated points only above the neutral 50)
  vs `src/farmbench/engine/scoring.ts:663-688` (removes donated points across
  the whole standing range).
- **Why it matters:** after a complaint drops standing below 50, the two reads
  disagree - scoring prices a penalty for points that `get_community` says are
  neutralized - so the NAV hint and the displayed `pricedStanding` diverge.
- **Exact fix:** use one shared helper (export `pricedStandingPoints` and call it
  from scoring) with the documented rule.
- **Positive regression:** after donations then complaints, both reads return the same number.
- **Negative regression:** standing above 50 with no donations is unchanged in both.

---

## FB-L3 - Donations past the 100-point standing pool silently earn nothing

- **Severity:** Low
- **Evidence:** source-verified
- **Exact location:** `src/farmbench/tools/registry/community.ts:340-346`
  (`appliedGain = min(gain, max(0, 100 - points))`).
- **Why it matters:** once a neighbour's donated pool reaches 100, further gifts
  still consume inventory and daily intake capacity but return `standingGain: 0`
  with no warning, so an agent cannot tell it is donating for nothing.
- **Exact fix:** reject with an `INTAKE_STANDING_CAP_REACHED` code (or warn in
  the response) when `appliedGain` would be 0, unless the agent explicitly asks
  for a standing-free gift.
- **Positive regression:** below the cap the gift still earns standing.
- **Negative regression:** at the cap the refusal leaves inventory untouched.

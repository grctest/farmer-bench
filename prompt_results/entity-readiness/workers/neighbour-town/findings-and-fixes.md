# Findings and fixes - neighbour town

Counts: **Critical 1, High 0, Medium 4, Low 1** (6 total).
Evidence: source-verified. No runtime probe was performed.

---

## TWN-C1 - Lend/return equipment loop mints unbounded cash and standing

- **Severity:** Critical (money mint; same defect as NO-M1 in the neighbour-orchard audit)
- **Evidence:** source-verified
- **Exact locations:** `src/farmbench/tools/registry/community.ts:1160-1284`
  (`share_equipment`; fee `:1217-1240`, cash `:1231`, `onLoanTo` `:1251`),
  `:1286-1370` (`return_equipment`; +5 standing `:1344`), and the absence of any
  `onLoanTo` consumer outside set/clear and `invariants-community.ts:130-200`.
  The town is an eligible neighbour because `share_equipment` accepts any
  `findNeighbour` id (`:1176-1186`).
- **Why it matters:** lending credits `custom_work` cash (up to 5,000 c) without
  taking the machine out of service; returning the same day pays standing and
  clears the loan; lending again repeats. The committed test
  `tests/unit/entity-readiness/workers-neighbour-farmer.test.ts:108-190` shows
  the lend/return sequence but never re-lends, so the loop is uncovered.
- **Exact fix:** make a lent machine unusable by work-order binding/haul gates
  and pay the fee/standing at return pro-rated by elapsed days (or make the
  exchange standing-only). Reject a same-day return with no fee.
- **Positive regression:** lend, advance 10 days, return -> one fee, +5 standing, machine was unusable while lent.
- **Negative regression:** immediate return pays nothing; a second lend before return is `MACHINE_ON_LOAN`.

---

## TWN-M1 - Town standing has no priced consumer

- **Severity:** Medium (mechanic incomplete / write-only standing)
- **Evidence:** source-verified
- **Exact locations:** `src/farmbench/engine/community.ts:94-104`
  (`DONATION_COUNTERPARTY_KINDS` includes town, `TRADE_COUNTERPARTY_KINDS` does
  not), `src/farmbench/engine/scoring.ts:663-688` (donated standing neutralized),
  `src/farmbench/tools/registry/community.ts:323-395` (only writer).
- **Why it matters:** the town's standing is accumulated by donations but never
  prices anything: it cannot trade, is not a buyer, and its donated points are
  removed from NAV. The stage-3 "standing changes price/terms" requirement is
  structurally empty, so the relationship has no economic feedback beyond
  display.
- **Exact fix:** either give the town a priced service that reads its standing
  (e.g. a town permit/fee or a community grant multiplier), or document the
  town standing as a display-only conduct score and stop describing it as a
  market relationship.
- **Positive regression:** a high-standing town yields a measurably better fee/term on one public interaction.
- **Negative regression:** low standing never blocks the donation outlet.

---

## TWN-M2 - `get_reputation` with the bare neighbour id reports a fabricated neutral score

- **Severity:** Medium (hidden state / materially misleading)
- **Evidence:** source-verified
- **Exact locations:** `src/farmbench/tools/registry/community.ts:417-475`
  (only `neighbour:` prefixed ids resolve the neighbour row);
  `src/farmbench/engine/reputation.ts:144-155` (unknown key -> default record).
- **Why it matters:** `get_community` prints `neighbour-town`; calling
  `get_reputation` with it returns score 50 and a neutral band even after
  donations/complaints changed the persisted standing.
- **Exact fix:** resolve loaded neighbour ids in the generic branch (or reject
  with a format hint) instead of returning a default record.
- **Positive regression:** both id forms return the persisted standing.
- **Negative regression:** an unknown id keeps the neutral default.

---

## TWN-M3 - `donate` ignores the schema-admitted `productId` alias

- **Severity:** Medium (wrong-branch action)
- **Evidence:** source-verified
- **Exact locations:** `src/farmbench/tools/registry/community.ts:1397`
  (`stringArg(input, 'product')` only); `tools/input-schema-fallbacks.ts:47-63`
  (schema admits `productId`); cash branch `:1490-1530`.
- **Why it matters:** `{productId, quantity, actingAs}` validates but falls to
  the cash branch; with `amountCents` present it donates cash instead of the lot.
- **Exact fix:** read `product || productId` and reject conflicting values.
- **Positive regression:** `productId` donates the lot with no cash movement.
- **Negative regression:** conflicting `product`/`productId` -> validation error, no state change.

---

## TWN-M4 - Donation receipts grow without bound and eventually trip a hard invariant

- **Severity:** Medium (state growth; long run crashes the harness)
- **Evidence:** source-verified
- **Exact locations:** `src/farmbench/engine/community.ts:341-356` (history kept
  forever), `src/farmbench/engine/state/invariants-community.ts:87-88` (throws
  above 10,000 records), `src/farmbench/engine/community.ts:538` (`get_community`
  returns the whole history).
- **Why it matters:** every donation appends a record; at 10,001 the per-tick
  invariant throws. Output size also grows without bound.
- **Exact fix:** keep a bounded newest-N history plus a compact replay-id set (or
  prune on the Night reset) and expose only the recent slice.
- **Positive regression:** donation 10,001 succeeds and the oldest record is pruned.
- **Negative regression:** a retained duplicate transfer id is still refused.

---

## TWN-L1 - Town and food bank share one daily intake window

- **Severity:** Low
- **Evidence:** source-verified
- **Exact locations:** `src/farmbench/engine/state/community-state.ts:57-71`
  (one `FoodBankIntakeState`), `src/farmbench/tools/registry/community.ts:1437-1445`
  (cap read for every donation recipient).
- **Why it matters:** donating the full 1,000 units to the food bank leaves the
  town with zero capacity that day, even though they are separate neighbours. The
  state name and the tool description imply a food-bank window, so the coupling
  is hidden.
- **Exact fix:** key intake by recipient, or rename/document the shared community
  donation window and show the split in `get_community`.
- **Positive regression:** each recipient has its own remaining units.
- **Negative regression:** an over-cap gift to either is still refused.

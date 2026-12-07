# Findings and fixes — cash-bid-weight-advice farmer

Ranked Critical / High / Medium / Low. No runtime probes were run.

---

## F03-1 — Cash bid is advisory noise with no execution path

- **Severity:** High
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/market-rhythm.ts#cashBidCents`
  (`market-rhythm.ts:141-164`); consumers `market-rhythm.ts:117`, `158-163`;
  settlement `markets-tool-sell-spot.ts:266-270`.
- **Why it matters:** the persona's entire edge is "read the bid, decide to
  sell". But the bid is the close ±2% noise and is never used by any sale
  handler: `sell_spot` settles at the close. An agent that sells when the bid
  is above the close still receives the close. The advertised signal is not
  tradable, so the capability is materially misleading.
- **Exact fix:** either (a) add an execution path that fills at `cashBidCents`
  for a named buyer/lot (with the bid persisted and gated like a limit fill), or
  (b) relabel the bid explicitly as a non-executable informational index in the
  tool description and payload (`executable: false`, `settlePriceSource:
  'market-close'`). Prefer (a) if the bid is meant to be a real quote.
- **Positive regression:** selling a lot right after a bid above the close pays the bid (or the payload states `executable: false`).
- **Negative regression:** a caller price is still rejected and the settlement can never exceed the 2× anti-mint cap.

---

## F03-2 — Weight-class advice has no economic channel

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/market-rhythm.ts#weightClassAdvice`
  (`market-rhythm.ts:167-182`); tool `market-rhythm.ts:181-275`.
- **Why it matters:** the advice returns a label and at most an `enablingTool`,
  but it does not affect `send_to_processing` price, eligibility or slot
  capacity. Following "sell" versus "wait" changes nothing economically beyond
  the agent's own choice to call another tool.
- **Exact fix:** feed the weight class into the processor settlement (e.g. a
  documented finish premium/discount by class) or into slot eligibility, and
  echo the applied class in the processing receipt. Otherwise label it purely
  advisory in docs.
- **Positive regression:** a target-class herd receives a documented price or eligibility difference versus a light-class herd.
- **Negative regression:** an unknown species still returns `VALIDATION_ERROR` and no price is fabricated.

---

## F03-3 — Read-only `bid`/`weight` routes do not signal non-executability

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries`
  (`market-rhythm.ts:112-179`, `257-275`).
- **Why it matters:** both return `state` unchanged. An agent may assume a
  `manage_markets` call that returns a bid has placed or reserved something.
- **Exact fix:** add `mutated: false` / `executable: false` to the `bid` and
  `weight` payloads and mention it in the tool description.
- **Positive regression:** the payload contains `executable: false`.
- **Negative regression:** the underlying state object is unchanged after the call.

---

## F03-4 — Bid draw omits the year index

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/market-rhythm.ts#cashBidCents`
  (`market-rhythm.ts:156-162`).
- **Why it matters:** the `uniform` coordinate uses `state.clock.day` but not
  `yearIndex`, so the same crop gets the identical bid noise on the same day of
  every year. It is deterministic but not year-varying, which weakens replay of a
  multi-year path.
- **Exact fix:** include `state.clock.yearIndex` in the coordinate, e.g.
  `uniform(seed, 'markets.report', state.clock.yearIndex * 365 + state.clock.day, 'bid:<crop>', 0)`.
- **Positive regression:** day 100 bid noise differs between year 0 and year 1.
- **Negative regression:** the same seed/year/day still reproduces the same bid.

---

## F03-5 — Premise correction: limit orders DO have a live executor

- **Severity:** Low (documentation/premise)
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/market-system.ts#settleLimitOrdersNight`
  (`market-system.ts:1548-1717`), called at `market-system.ts:443`.
- **Why it matters:** the prompt's suspect seam claims `place_limit_order`
  records intent with no executor. The executor exists and settles at the engine
  quote. This is recorded so later audits do not repeat the stale claim.
- **Exact fix:** none required in code; update any audit/design text that says
  limit orders are intent-only.
- **Positive regression:** a resting order whose quote crosses its limit fills and posts cash at Night.
- **Negative regression:** an order that never crosses expires with `LIMIT_ORDER_EXPIRED` and no cash.

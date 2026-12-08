# Findings and fixes — cash-bid-weight-advice farmer

Ranked Critical / High / Medium / Low. No runtime probes were run.

Enhancement pass: 4 confirmed, 1 corrected, 0 invalidated, 0 new. Counts unchanged: Critical 0, High 1, Medium 1, Low 3.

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
- **Re-verified:** `cashBidCents` is consumed only by the `manage_markets` readout (`tools/registry/market-rhythm.ts:117, 158-163`); no sale handler imports it. `sell_spot` still prices from `counterpartySalePriceCents` (`markets-tool-sell-spot.ts:266-275`). Severity kept High: the tool description says "noisy daily cash bid" but never says it is non-executable, and `bidBasis` explains the anchor, not executability. `lat.md/events-markets.md:57` documents the bid as advisory, so part (b) of the fix is the minimum.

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
- **Re-verified:** `weightClassAdvice` still returns only `{cls, advice, targetKg}` (`market-rhythm.ts:167-182`); the tool adds only `enablingTool: send_to_processing` when advice is `sell` (`tools/registry/market-rhythm.ts:271-273`).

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
- **Re-verified:** both branches still return the input `state` (`tools/registry/market-rhythm.ts:112-124, 164-179, 258-275`) and the payloads carry `bidBasis`/`advice` but no executability or mutation flag.

---

## F03-4 (Low) [CORRECTED - scope] — Bid draw omits the year index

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
- **Correction (enhancement pass):** the same day-only coordinate is used by `reportStepBps` (`market-rhythm.ts:60-68`), which `advanceMarketRhythmNight` applies to the actual market prices (`:83-113`). So the year-repetition is not limited to the advisory bid: every year repeats the identical report shock at the same day-of-year, affecting real settlement prices. The original finding's scope was incomplete; the fix must cover both draws or explicitly document day-of-year determinism as intended.
- **Improved fix:** include `yearIndex` in both `cashBidCents` and `reportStepBps` coordinates (or introduce one `marketRhythmDraw(seed, yearIndex, day, key)` helper), and add a test that year 0 and year 1 differ for the same day while same seed/year/day reproduces exactly.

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
- **Re-verified:** `settleLimitOrdersNight` is still exported at `market-system.ts:1548` and called from the Night pass at `:443`.

---

## Enhancement pass summary

| Finding | Disposition | Why |
|---|---|---|
| F03-1 | Confirmed (High) | Bid still has no sale consumer (`market-rhythm.ts:117,158-163`; `markets-tool-sell-spot.ts:266-275`) |
| F03-2 | Confirmed (Medium) | Weight advice still has no price/gate channel (`market-rhythm.ts:167-182`; `tools/registry/market-rhythm.ts:271-273`) |
| F03-3 | Confirmed (Low) | Read-only payloads still lack an executability flag (`tools/registry/market-rhythm.ts:112-179, 257-275`) |
| F03-4 | Corrected (Low) | True, but incomplete scope: `reportStepBps` has the same year-less coordinate and moves real prices (`market-rhythm.ts:60-68, 83-113`) |
| F03-5 | Confirmed (Low) | Limit-order executor still live (`market-system.ts:443, 1548`) |

All dispositions are source-verified; no runtime probe was run (not authorized). Fix collision note: F03-1's option (a) would make the bid a settlement authority, colliding with the advisory-by-design statement in `lat.md/events-markets.md:57`; prefer option (b) unless a product decision changes that.

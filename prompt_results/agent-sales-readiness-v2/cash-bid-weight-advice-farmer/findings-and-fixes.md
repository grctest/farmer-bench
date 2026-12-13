# Findings and fixes - cash-bid-weight-advice farmer

Ranked Critical / High / Medium / Low. All findings are source-verified; no runtime probes were run. Line numbers are from this checkout.

Summary: Critical 0 / High 1 (F03-1) / Medium 1 (F03-2) / Low 3 (F03-3, F03-4, F03-5).

## F03-1

- **Severity: High**
- **Title: the cash bid is advisory noise with no execution path and is not labelled non-executable**
- **Evidence class: source-verified**
- **Location:** `src/farmbench/engine/market-rhythm.ts#cashBidCents` (268-291); consumers `src/farmbench/tools/registry/market-rhythm.ts:115,152-170`; sale settlement `src/farmbench/tools/registry/markets-tool-sell-spot.ts` and `src/farmbench/engine/markets.ts#sellSpotLot`.
- **Why it matters:** the persona's edge is "read the bid, decide to sell", but no sale handler consumes the bid: `sell_spot` settles at the close. An agent that sells when the bid is above the close still receives the close. The tool description says "noisy daily cash bid" and `bidBasis` explains the anchor, never that it cannot be executed.
- **Exact fix:** either (a) add an execution path that fills at `cashBidCents` for a named buyer/lot with the bid persisted and gated like a limit fill, or (b) relabel it explicitly as a non-executable informational index in the description and payload (`executable: false`, `settlePriceSource: 'market-close'`). Option (b) matches the documented advisory design.
- **Positive regression:** after a bid above the close, the payload states `executable: false` (or a sale pays the bid).
- **Negative regression:** a caller price is still rejected and settlement never exceeds the engine quote.

## F03-2

- **Severity: Medium**
- **Title: weight-class advice has no economic channel**
- **Evidence class: source-verified**
- **Location:** `market-rhythm.ts#weightClassAdvice` (294-309); tool `tools/registry/market-rhythm.ts:173-268`; no consumer in `livestock-processing.ts`.
- **Why it matters:** the advice returns a class and label (plus a `send_to_processing` hint on sell) but does not affect processing price, eligibility or slot capacity. Following "sell" versus "wait" changes nothing economically beyond the agent's own choice.
- **Exact fix:** feed the weight class into processor settlement as a documented finish premium/discount or slot eligibility and echo the applied class on the receipt; otherwise label it purely advisory in the docs and payload.
- **Positive regression:** a target-class herd receives a documented price or eligibility difference versus a light-class herd.
- **Negative regression:** an unknown species still returns `VALIDATION_ERROR` and no price is fabricated.

## F03-3

- **Severity: Low**
- **Title: read-only `bid`/`weight` routes do not signal non-executability**
- **Evidence class: source-verified**
- **Location:** `tools/registry/market-rhythm.ts` bid branch (79-172) and weight branch (173-268).
- **Why it matters:** both return the input state unchanged; an agent may assume a successful bid call placed or reserved something.
- **Exact fix:** add `mutated: false` / `executable: false` to both payloads and say so in the tool description.
- **Positive regression:** the payload contains `executable: false`.
- **Negative regression:** the state object is identical after the call.

## F03-4

- **Severity: Low**
- **Title: the bid draw (and the report step draw) omit the year index**
- **Evidence class: source-verified**
- **Location:** `market-rhythm.ts#cashBidCents:283-289` (`uniform(seed,'markets.report', state.clock.day, 'bid:<crop>', 0)`) and `#reportStepBps:84` (day only).
- **Why it matters:** the same crop gets identical noise on the same day of every year, and - more than the advisory bid - every year repeats the identical report shock on real prices.
- **Exact fix:** include the year (or an absolute day `yearIndex * 365 + day`) in both coordinates, ideally through one shared helper, and pin it with a test.
- **Positive regression:** day 100 differs between year 0 and year 1.
- **Negative regression:** the same seed/year/day reproduces exactly.

## F03-5

- **Severity: Low (premise correction, not a code defect)**
- **Title: limit orders DO have a live executor**
- **Evidence class: source-verified**
- **Location:** `market-system.ts#settleLimitOrdersNight` (1685+), called at `market-system.ts:559`.
- **Why it matters:** the prompt's suspect seam says `place_limit_order` is intent-only. The executor exists and fills at the authoritative quote (`quoteCents >= limitCents`, then `sellSpotLot(..., quoteCents, ...)`), so later audits should not repeat the stale claim.
- **Exact fix:** none in code; correct any audit/design text that calls limit orders intent-only.
- **Positive regression:** a resting order whose quote crosses its limit fills and posts cash at Night.
- **Negative regression:** a crossing order expires with a notice and no cash.

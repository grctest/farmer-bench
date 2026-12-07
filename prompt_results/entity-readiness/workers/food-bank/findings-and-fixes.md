# Findings and fixes - food bank

Counts: Critical 0, High 0, Medium 0, Low 2.

The donation outlet itself is correct: no cash mint, safety gate, replay guard, cap and NAV
neutralization all hold in current source.

## FB-L1 - `trade_with_neighbour` is not a food-bank outlet

- Severity: Low
- Evidence: source-verified
- Symbol: `engine/community.ts:99-102` (`TRADE_COUNTERPARTY_KINDS`); `registry/community.ts:873-884`
- Why it matters: the audit prompt describes the food bank as exposed through `donate` **and**
  `trade_with_neighbour`, but the trade handler accepts only `farm`/`beekeeper` and returns
  `INVALID_COUNTERPARTY` for `food_bank`. This is a prompt/doc premise mismatch rather than a
  simulation defect, because `donate` covers the outlet; but a reader following the docs would try a
  path that cannot work.
- Fix: either document `donate` as the sole food-bank outlet in `lat.md/community-welfare.md`, or
  explicitly route a `food_bank` trade to the donation branch (not a sale branch) if the product is
  intended to be accepted there.
- Positive regression: `donate{neighbourId:'neighbour-foodbank', product, quantity}` returns OK and
  no cash. Negative: `trade_with_neighbour` against the food bank returns `INVALID_COUNTERPARTY`
  with `enablingTool: get_community` and mints nothing.

## FB-L2 - Donation gate's ignored-argument echo is never surfaced

- Severity: Low
- Evidence: source-verified
- Symbol: `community.ts:282-304` (`donationOutletDecision.ignoredArgs`); `registry/community.ts:1379-1395`
- Why it matters: `donationOutletDecision` computes the caller-supplied grade/price/buyer keys it
  ignored, but the `donate` handler only uses `resolveDonationLot` and never returns that
  `ignoredArgs`, unlike the co-op/elevator handlers. An agent passing a grade or price gets no
  feedback that it was ignored.
- Fix: return `ignoredArgs` from the product donation response (from the same decision object), and
  include it in the tool's output schema.
- Positive regression: a donation with `grade`/`price` echoes them in `ignoredArgs` and settles on
  persisted lot truth. Negative: no ignored key can change the standing gain or inventory moved.

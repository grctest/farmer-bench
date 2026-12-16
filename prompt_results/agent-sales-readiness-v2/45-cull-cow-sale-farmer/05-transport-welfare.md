# Stage 5 — Transport welfare

Question: does `transportWelfare` change the sale outcome or only decorate it?

## What works

- **source-verified** `transportWelfare` (`src/farmbench/engine/livestock-welfare.ts:328-370`) derives `transportScore` from condition and journey hours, then `shrinkPct`, `mortalityPct`, `mortalityHead` and a `payoutMultiplier` (condition × shrink × mortality, floored at 0.75).
- **source-verified** The sale multiplies net revenue by `transport.payoutMultiplier` (`registry-livestock.ts:2900-2912`) and removes extra `mortalityHead` as dead animals with a write-off (`:2913-2985`), so welfare changes both cash and herd.
- **source-verified** A transport welfare violation records a welfare violation on the herd (`:2910-2915`), and a critical transport score is a refusal in the processor path (`livestock-processing.ts`).
- **source-verified** The condition and hours are caller inputs, but they are constrained to the published enum and non-negative hours, and a worse condition only reduces the payout.

## What is broken

- **source-verified** The live-head sale does not refuse a critically poor transport score (unlike processing); it just applies the multiplier and mortality. An agent can therefore choose `poor` transport with no hard block.
- **source-verified** `mortalityHead` is capped by the remaining herd but is not included in the caller's `head`; the agent may lose more animals than it chose to sell.

Fix: refuse below the same transport welfare floor as processing, and report mortality head explicitly in the result (it is removed, but the result should name it).

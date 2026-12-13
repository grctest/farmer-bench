# Stage 6 - Processor acceptance

Question: check `processorDeliveryAcceptance`; does a low score reject or reprice a load?

## Evidence chain

- `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance` (`livestock-processing.ts:964-1024`) builds `reasons` from clinical sickness, quarantine, withdrawal, welfare below floor, under/overweight, past slot and booked capacity; `accepted = reasons.length === 0` (`:999`).
- Price: `welfarePremium = welfarePremiumMultiplier(score) - 1`, then `priceMultiplier = 1 + welfarePremium - weightPenalty` (`:1012-1016`), so welfare reprices and weight docks.
- Callers: `registry-livestock-depth.ts:676-685` (delivery), `tools/registry/markets.ts:1722-1732` (scheduled processor sale), plus `registry-livestock-depth.ts:894` reporting.
- At the depth outlet the price is recomposed: `processorPriceMultiplier = (acceptance.priceMultiplier / welfarePremiumMultiplier(score)) * transportOutcome.payoutMultiplier` (`registry-livestock-depth.ts:787-789`), so the welfare curve is applied once through transport settlement rather than twice.

## What works

A low score both rejects (below 50) and reprices (above/below the curve), and a load that would exceed the processor's daily slot capacity is refused. The welfare term is applied exactly once despite the divide-and-remultiply.

## What is broken or missing

- The acceptance result's `priceMultiplier` is not the multiplier the depth outlet actually uses (it is divided out and replaced by the transport composition); only the cull outlet reports it. Two different numbers can be labelled "welfareMultiplier" in one response (`markets.ts:1971-1972`).
- `head` is in the acceptance input but not used for any welfare-density or capacity math inside the function (capacity uses `requestedHead`/`bookedHead`).
- The acceptance reasons do not name an enabling tool (e.g. `husbandry_task` for welfare, `manage_livestock` for weight), unlike other refusal families.

## Agent impact

The agent sees a rejection reason but not the lever, and sees ambiguous multipliers in the success payload.

## Fix

- Report the final applied multiplier (`transportOutcome.payoutMultiplier`) and label the acceptance one `welfareWeightAdjustedMultiplier`.
- Add `enablingTool` per reason (`husbandry_task`, `manage_livestock`, `book_processing_slot`, `manage_sprayer` for withdrawal).

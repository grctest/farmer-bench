# Stage 4 — Milk grade

Check: Check `milkGrade` and `milkSettlementMultiplier`; are grades applied at settlement?

## What works

`milkGrade` (`src/farmbench/engine/dairy-operations.ts:432-455`) returns premium/standard/utility from the **same** `milkComponentPricing` net multiplier plus reason labels; the sale stores only `.grade` for display (`registry-livestock-sales.ts:967-971`) while paying `netMultiplier` (`:986-990`). `milkSettlementMultiplier` is therefore the single applied authority (`dairy-operations.ts:614-657`).

## What is broken or missing for an AI agent

A second "grade multiplier" is not applied — by design (source comment `:426-431`). An agent that multiplies the quote again by a grade factor would double-discount.

## How to fix

State in `lat.md/livestock.md` that the grade label is informational and `netMultiplier` is the paid adjustment.

## Evidence

Source-verified by the cited file/symbol pairs and live-caller chains; no runtime dispatcher probe was executed.

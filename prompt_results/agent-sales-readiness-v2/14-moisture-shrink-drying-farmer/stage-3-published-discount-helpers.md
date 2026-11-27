# Stage 3 — Published discount helpers

Check: Find live callers for `moistureDiscountCents`; is it used anywhere in a real sale?

## What works

`moistureDiscountCents` (`harvest.ts:193-216`) is called only by `moistureSettlementPreview` (`:702`) and is exposed through `observe-views.ts:669` and `logistics.ts:1983`. There is no call from `settledLotPriceCents`, `sellSpotLot`, `buildSettlementTicket`, or any tool that posts cash.

## What is broken or missing for an AI agent

This is the suspected dead seam, confirmed: an agent applying the published 2c/point rule to expected cash will miss the ticket, because payable wet-grain money comes from `elevatorDryingFeeCents` and `elevatorScaleShrink` using catalog buyer rates. The separate `moistureDiscountCentsPerPoint` field (`elevator.ts:495`) is a different authority.

## How to fix

Remove `moistureDiscountCents` from the documented cash path or wire it into a preview explicitly labelled advisory in docs and observation payloads.

## Evidence

Source-verified by the cited file/symbol pairs and live-caller chains; no runtime dispatcher probe was executed.

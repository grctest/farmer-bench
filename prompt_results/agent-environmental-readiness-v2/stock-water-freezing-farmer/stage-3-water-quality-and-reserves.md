# Stage 3 — Water quality and reserves

Purpose: check reserve quality, thirst tiers and freeze-driven mortality settle. **Verdict: working**

## Design intent

`lat.md/nutrient-herd-detail.md#Reserves and mortality`:57; `lat.md/nutrient-herd-detail.md#Body condition and hazards`:47.

## Source verification

- `livestock-reserves.ts:295` `reserveQualityReport` and `usableReserve` (`:113`) `[source-verified]`.
- `livestock-reserves.ts:319` folds frozen fraction into cover `[source-verified]`.
- `livestock-tick-helpers.ts:212` applies `(1 - waterFreezeFraction(tMinC, heated))` to intake `[source-verified]`.

## What works

Thirst tiers and mortality are real state mutations driven by usable water.

## What is broken or missing for an AI agent

No realized drought/freeze loss attribution field in observation (sibling lens F4 pattern).

## How to fix

Optional: add a realized freeze-loss readout; primary gaps are H2/M4.

## Evidence

All `[source-verified]`.

## Renewal (current source)

Stage is fully functional: `reserveQualityReport`/`usableReserve` (`livestock-reserves.ts:113,295,319`) fold frozen fraction into cover and `livestock-tick-helpers.ts:212` applies it to intake, settling thirst tiers and mortality. No current-source finding in this stage.

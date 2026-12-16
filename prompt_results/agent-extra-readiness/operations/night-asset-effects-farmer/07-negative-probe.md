# Stage 7 — Negative probe

Question: cut power or let service lapse; does the effect stop and wear avoid double-charge?

## What works

- **source-verified** with the grid down and no usable generator (or load above backup), rule-bound assets are refused before execution and receive no wear (`automation.ts:757-775`), so the effect stops.
- **source-verified** an asset at condition 0 is excluded by `assetForRule` and `useAutomationAsset` returns `undefined`, so no further wear accrues and the rule reports `no_execution_seam`.
- **source-verified** wear is per asset per Night, so the same asset cannot be double-charged by two rules (`wornAssets` guard, automation.ts:777-785).

## Gaps

- The power refusal is evaluated per rule, so several rules bound to the same asset emit several refusal records in one night (no wear, but noisy evidence).
- Without a power seam the probe cannot be run at all (`powerAvailable` true), so the negative probe is only meaningful on a run that installed a power state.

## Fix

- Track `refusedAssets` alongside `wornAssets` to emit one refusal per asset per Night.

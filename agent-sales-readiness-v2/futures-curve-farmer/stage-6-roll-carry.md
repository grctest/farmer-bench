# Stage 6 — Roll/carry

A curve strategy needs to roll a near contract into a deferred one at their respective quotes. No futures roll tool exists; the only roll path is forward-family and takes a caller-supplied fee. A manual `close_position` + `buy_futures` roll can realize carry only incidentally.

## What works

- A manual roll is possible: `close_position` marks the near leg with `futuresMarkPriceCents` and posts balanced P&L (`src/farmbench/tools/registry/markets.ts:838-877`), then `buy_futures` opens the deferred leg at `futuresQuoteCents` (`:690-714`). Both are real mutations with ledger effects.
- `contractRollOutcome` (`src/farmbench/engine/marketing-contracts.ts:1272`) is a live forward-family roll helper, called by `src/farmbench/tools/registry/advanced-systems.ts:932-938`. [[lat.md/marketing-channels#Forward contracts and collections]]

## What is broken or missing for an AI agent

- Retry-verified: no `roll_futures` tool and no `get_futures_curve` tool are registered. A "roll" therefore requires two separate market mutations and manual position-id plumbing.
- The forward roll tool sets `newPriceCentsPerUnit` from spot and reads `feeCentsPerUnit = numberArg(input,'feeCentsPerUnit',0)` (`src/farmbench/tools/registry/advanced-systems.ts:931-938`). A caller can choose a zero fee, and the new leg is spot-priced, not deferred — so it does not model carry. [[lat.md/events-markets#Contracts and futures]]
- `CONTRACT_FEE_BANDS` has no futures roll band (Stage 5), so even a manual roll pays no carry/roll cost.

## How to fix

Add a `roll_futures` tool that quotes both legs from `futuresQuoteCents`, posts the near leg via `futuresSettlementEntries`, opens the deferred position and charges an engine-derived futures roll fee; remove the caller-supplied `feeCentsPerUnit` from the forward roll tool or clamp it to the published band.

## Evidence

- `src/farmbench/tools/registry/markets.ts:690-714,838-877`; `src/farmbench/engine/marketing-contracts.ts:1272`; `src/farmbench/tools/registry/advanced-systems.ts:931-938`; `src/farmbench/engine/calibrated-finance.ts:31-45`.
- Retry-verified absence of `roll_futures`/`get_futures_curve` in `src/`.
- Probe unavailable; source-verified.

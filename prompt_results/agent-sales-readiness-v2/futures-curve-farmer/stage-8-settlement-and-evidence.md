# Stage 8 — Settlement and evidence

The final question is whether a fixed-seed year shows curve/carry value landing in cash, NAV or buyer standing. A committed futures scenario exists now, but it exercises one expiry and no spread, so no carry value is demonstrated.

## What works

- `docs/reference/scripted-year-baseline.json:95-124` is a real seed-1 `futures_options_settlement` scenario: `buy_futures(crop:'corn', qty:100, side:'long', deliveryDay:200)` then `close_position`, both `OK`, `ledgerBalanced:true`, `targetValueFlowCents:3572`, `profitCents:-3`. Driver steps at `src/farmbench/runner/scripted.ts:1038-1055`.
- Margin is a scored NAV asset (`src/farmbench/engine/scoring.ts:408,436,473,494,515`), so an open deferred position does not silently depress NAV (v1 F-09 partially fixed).
- The three-seed reference year is reproducible with checked profitability flags (`docs/reference/scripted-year-baseline.json:16-44`). [[lat.md/validity-evidence#Baselines]]

## What is broken or missing for an AI agent

- The scenario uses a **single** delivery day (200) and no near/deferred pair, so it proves margin settlement, not curve value. No counterfactual shows `futuresQuoteCents(day≈60)` differing from `futuresQuoteCents(day≈200)` in cash/NAV.
- No published metric attributes any P&L to carry vs directional spot movement; `futuresSettlementEntries` takes only `(marginCents, pnlCents)` (`src/farmbench/engine/market-system.ts:780-783`) and baseline fields are NAV/profit/hash/lots only (`:14-45`).
- There is no `futures_curve_year` driver/scenario; `CONTRACT_FEE_BANDS` excludes futures fees (Stage 5), so even a correct spread would be gross, not net.

## How to fix

Add a `futures_curve` fixed-seed scenario entering a near and a deferred contract on the same day, rolling via a new `roll_futures` tool, and publishing the spread net of the engine roll fee plus a `carryPnlCents`/`curveSpreadCents` counterfactual. Regenerate the reference and add a metamorphic test that two expiries quote differently on seed 1. [[lat.md/validity#Exploits, metamorphic, and counterfactual]]

## Evidence

- `docs/reference/scripted-year-baseline.json:14-45,95-124`; `src/farmbench/runner/scripted.ts:1038-1055`; `src/farmbench/engine/scoring.ts:408,436,473,494,515`; `src/farmbench/engine/market-system.ts:780-783`.
- Probe unavailable: all `--seed 1` bun invocations failed with EIO/`Input/output error`; no runtime result fabricated.

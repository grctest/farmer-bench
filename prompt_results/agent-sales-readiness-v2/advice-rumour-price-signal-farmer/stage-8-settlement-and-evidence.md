# Stage 8 — Settlement and evidence

The final test is whether a fixed-seed year shows the information advantage landing in cash, receivables, NAV or buyer standing. The advice plumbing settles its own costs, but no advice-led scenario or counterfactual exists, and the accuracy/bias/reliability numbers are outside every calibration band.

## What works

- Paid reads settle real cash: `professional_fees` debit / `cash` credit with `cashCents` rebuild (`src/farmbench/tools/registry/info-advice.ts:205-224`) and owner hours (`:226-245`). Held flags change the advice fidelity (`:143,176-185`), so the information product is not free.
- Nightly prices settle through a real seeded close (`src/farmbench/engine/markets.ts:364-438`, called at `src/farmbench/engine/market-system.ts:159`) and sales post cash/inventory/reputation (`src/farmbench/engine/markets.ts:528-560`).
- The reference year has profitable seeds 2–3 (`docs/reference/scripted-year-baseline.json:16-44`: −470,673 / +883,993 / +1,511,275¢). [[lat.md/validity-evidence#Baselines]]

## What is broken or missing for an AI agent

- No advice-led driver or mechanic scenario: retry-verified scan finds no `get_advice`/rumour calls in `src/farmbench/runner/scripted.ts`, and `docs/reference/scripted-year-baseline.json:47-336` has no information scenario. No band rewards the strategy.
- Since Stage 6 has no signal-to-sale link, even perfectly weighted advice leaves NAV unchanged; no counterfactual can distinguish an advice-led seller from a naive one.
- `CALIBRATION_BANDS` (`src/farmbench/validity/calibration.ts:309-732`) has no `info`/`advice`/`rumour` domain, so published accuracy/bias/lag and `RUMOUR_RELIABILITY` are never checked against realized error. [[lat.md/validity#Calibration and performance]]

## How to fix

After Stage 6 lands, add an `advice_led` driver publishing a baseline JSON with advice-cost and NAV deltas; add an `info` calibration domain with per-source accuracy and per-tag truth-rate bands plus a metamorphic relation (higher accuracy → lower error). Correct any stale validity prose about baseline profitability. [[lat.md/validity#Publication gates]]

## Evidence

- `src/farmbench/tools/registry/info-advice.ts:205-245`; `src/farmbench/engine/markets.ts:364-438,528-560`; `src/farmbench/engine/market-system.ts:159`.
- `docs/reference/scripted-year-baseline.json:16-44,47-336`; `src/farmbench/validity/calibration.ts:309-732`.
- Probe unavailable (EIO on all bun binaries); no runtime result fabricated.

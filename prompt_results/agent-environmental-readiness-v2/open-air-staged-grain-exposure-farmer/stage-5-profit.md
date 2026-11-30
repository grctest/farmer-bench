# Stage 5 — Profit

**Verdict: Settlement is live; the fixed-seed counterfactual is not published.**

## Design intent

`lat.md/environmental-systems.md#Environmental readiness integration` cites `computeNav` and paired lens counterfactuals as the value evidence.

## What works

- [source-verified] Shrink reduces lot quantity/value in the Night pass (`market-system.ts:437-451`) and `computeNav` (`scoring.ts:757`) values the remaining inventory, so a rain-night exposure loss is a real NAV difference.
- [source-verified] The paired-arm machinery exists (`lifecycle-drivers-environmental.ts:121-145,1750-1757`).

## What is broken or missing for the agent

- [source-verified] `open-air-staged-grain-exposure-farmer` is not among the 134 registered lens ids; no committed result prices a covered-and-promptly-binned arm against a staged uncovered arm (G-03).
- [source-verified] Until G-01/G-02 are fixed, any such counterfactual would compare identical exposure curves regardless of cover (G-01).

## How to fix

- Add a `lensSpec` with a staged-uncovered control arm and a covered/binned careful arm on a fixed wet seed day; assert NAV/cash ordering after fixing G-01 (G-03).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Shrink reaches NAV; no paired lens (Low) remains open.

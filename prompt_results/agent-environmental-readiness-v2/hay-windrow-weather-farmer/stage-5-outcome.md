# Stage 5 — Outcome

Question: does a fixed-seed year show a real feed/cash/loss delta, and are forged moisture labels rejected?

## Design intent

`lat.md/environmental-systems.md#Environmental readiness integration` and `lat.md/validity.md` define how environmental quality reaches scoring and what evidence is published.

## What works (source-verified)

- Inside a season, cut/cure/bale/settle mutations are real and caller labels are rejected (stages 2-4), so weather-driven forage management changes lot value, feed cover and combustion losses.

## What is broken / missing for an AI agent

- **Medium finding:** `runner/lifecycle-drivers-environmental.ts:1429` includes only `58-forage-seed-byproduct-farmer`; there is no `hay-windrow-weather-farmer` lens or paired dry-cut/wet-cut NAV/feed evidence, so the fixed-seed year delta this lens asks for is not published.

## How to fix

Add a `lotLens` or scripted lane keyed on hay lot value/feed cover with fixed-seed weather arms (dry cut vs rain-delayed cut), reading `nav`/`cash`.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Ledger settlement is live; no forage counterfactual (Medium) remains open.

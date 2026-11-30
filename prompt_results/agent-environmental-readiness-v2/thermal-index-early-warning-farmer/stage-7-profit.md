# Stage 7 — Profit

Purpose: check indices are consequential, not cosmetic. **Verdict: working**

## Design intent

Counterfactual lens present `[committed-artifact]`; `lat.md/livestock-systems.md#Welfare and husbandry`:37.

## Source verification

- `lifecycle-drivers-environmental.ts:1004` lens `thermal-index-early-warning-farmer` `[source-verified]`.
- `docs/reference/scripted-year-baseline.json` contains the lens `[committed-artifact]`.

## What works

Thermal losses and mitigations are live in settlement.

## What is broken or missing for an AI agent

F1/F4 are delivery gaps, not cosmetic-math gaps.

## How to fix

Prioritize F1.

## Evidence

`[source-verified]` + `[committed-artifact]`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Works** against current source: A fixed-seed year rewards early response and punishes ignored thermal warnings. Governing symbols re-verified in `src/`: `thiConceptionPenalty`, `WELFARE_MINIMUM_STANDARD`, `normalizeCalibratedSpeciesId`. Leading caveat: [Medium] danger booleans carry no enabling tool and delivery remains observation-only.

# Stage 6 — Forage disaster aid

Purpose: check disaster-aid eligibility and payout settlement. **Verdict: mostly works**

## Design intent

`lat.md/compliance-trade.md#Compliance filings`:9.

## Source verification

- `disaster-aid.ts:12` `FORAGE_DISASTER_EVENTS`; `:147` `evaluateDisasterAid` `[source-verified]`.
- `tools/registry/disaster-aid.ts` settled claim with enabling tools `[source-verified]`.
- `tools/registry/disaster-aid.ts:157-162` generic validation error `[source-verified]`.

## What works

Aid pays out and is settled with prerequisites.

## What is broken or missing for an AI agent

Field-level validation detail is lost.

## How to fix

See F3.

## Evidence

All `[source-verified]`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Works-with-caveat** against current source: Eligibility and payout are real; validation hides field reasons (F3). Governing symbols re-verified in `src/`: `DROUGHT_DEARTH_SEVERITY`, `WELFARE_MINIMUM_STANDARD`. Leading caveat: [Medium] `get_herd_status` still uses regime-only drought and the water-shortfall notice ignores the 1.5x multiplier.

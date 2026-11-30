# Stage 1 — Orientation

Purpose: check the agent sees the risk before sale. **Verdict: partial — findings M2/H1**

## Design intent

`lat.md/crops.md#Yield and harvest` and `lat.md/marketing-channels.md#Elevator and freight`. [committed-artifact]

## Source verification

- `observe-views.ts:383-386` publishes mycotoxinRiskIndex, sampleGradeSuspected, wetHoldingHours and wetHoldingLimitHours.
- `observe-views.ts:353-357` hardcodes 20 C and omits the catalog profile (M2).

## Runtime probe

- Base index 48 at 18%/25 C/40 h; profile-aware ~86. [runtime-probed]

## What works

All four requested values are present and bounded.

## What is broken or missing for an AI agent

The displayed index/flag can disagree with `effectiveGradeForLot` (M2/H1).

## How to fix

Compute the view from the authoritative gate inputs (M2).

## Evidence

[source-verified] + [runtime-probed].

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Lot readout shows moisture/temperature/hours/DON but hardcodes 20 C (Medium). Open lens-level caveats: Medium Lot readout hardcodes 20 C and no catalog profile (see findings-and-fixes.md).

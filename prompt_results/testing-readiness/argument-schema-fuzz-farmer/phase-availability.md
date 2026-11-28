# Phase and availability

Checks tools report phase/availability consistently with `isToolAvailableInPhase`.

## Documented intent
- `lat.md/tool-domains.md#Availability`, `lat.md/tools.md`: phase gating with enabling hints.

## Current source
- `isToolAvailableInPhase` and `toolStatusForCode` live in `tools/registry-types.ts`; envelopes carry `phase`, `roundsUsed`, `roundsLeft`, `phaseClosing`. `[source-verified]`.
- `PHASE_NOT_ALLOWED` rejections include an `enablingTool` hint via the notice/enabling integrity seam. `[source-verified]`.

## Finding
None reproduced. `[source-verified]`.

## Verdict
**Pass.**

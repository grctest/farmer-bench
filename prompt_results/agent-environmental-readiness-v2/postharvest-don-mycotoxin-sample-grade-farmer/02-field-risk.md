# Stage 2 — Field risk

Question: does a head-blight-timing adjustment from the growing season persist onto the harvested lot?

## What works

- **source-verified** `src/farmbench/engine/crop-completion-harvest.ts` derives `donRiskPct` from the stand's disease pressure at harvest (line 1159 rounds pressure × 100), stamps it on the harvested lot (line 1438), and the comment at line 999 states it makes the lot `sample` at every outlet.
- **source-verified** `crop-haul.ts:611` carries `donRiskPct` onto the elevator-received lot, so the identity survives hauling.
- **source-verified** `donAdjustedMycotoxinRisk` (`crop-quality.ts:1915`) is the single DON-composition authority and is invoked by `mycotoxinRiskIndex` when a lot carries `donRiskPct`.

## Gaps

- The field-side pressure is a single harvest snapshot; the timing of infection (flowering wetness) is absorbed into pest pressure, not recorded as a DON-specific timing input.
- A zoned harvest computes DON per zone (`crop-zone-commit.ts:471`) but the summary is per lot; mixing zones in a bin could hide the worst zone.

## Fix

- Persist the flowering-window wetness and fusarium degree-day band on the lot as DON provenance, and keep the worst zone's DON on a mixed bin lot.

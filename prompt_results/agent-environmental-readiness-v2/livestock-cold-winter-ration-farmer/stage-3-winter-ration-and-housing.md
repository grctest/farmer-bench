# Stage 3 — Winter ration and housing: do actions mutate state or just warn?

Purpose: verify `winterRationForHousing` and housing placement settle. **Verdict: ration/housing mutate state, but the ration read assumes heated water incorrectly.**

## Design intent

`lat.md/livestock-systems.md#Nutrition and growth`:29; `lat.md/community-welfare.md#Housing and pasture`:59.

## Source verification

- `grazing.ts:459-499` computes hay/silage, frozen-water fraction and ice-breaking hours and feeds the tick's reserve top-up (`livestock-tick.ts:991-1046`) `[source-verified]`.
- `grazing.ts:470` sets `heated = housing === 'confined'`, so confined rations always report zero frozen water (H1) `[source-verified]`.
- `tools/registry/field-work.ts:1387` `get_winter_ration` exposes the read; `move_herd` (registered) changes housing `[source-verified]`.
- Tick freeze uses the separate water-ops seam (`livestock-tick.ts:886`) `[source-verified]`.

## What works

Moving stock into housing changes the ration and reserve draw; the tick top-up consumes inventory and books cost.

## What is broken or missing for an AI agent

- **H1:** the agent reads zero frozen-water risk for a confined herd even when no heater was bought, then the tick freezes that water — a fatal planning mismatch `[source-verified]`.

## How to fix

Add `waterHeated` to the ration input from the water-ops seam, default false. See `findings-and-fixes.md` H1.

## Evidence

All statements `[source-verified]` from current source. No `[runtime-probed]` evidence.

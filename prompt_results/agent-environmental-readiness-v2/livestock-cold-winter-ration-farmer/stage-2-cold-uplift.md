# Stage 2 — Cold uplift

**Verdict: Real per-species demand raise, but season-gated.**

## Design intent

`lat.md/livestock-systems.md#Nutrition and growth` expects `RUMINANT_COLD_UPLIFT` / `MONOGASTRIC_COLD_UPLIFT` to raise demand under freezing weather.

## What works

- [source-verified] `winterRationForHousing` (`grazing.ts:459-499`) applies per-species uplifts when `tMinC < 0`; the constants exist in `grazing.ts`.

## What is broken or missing for the agent

- [source-verified] In the tick, the `else if (tMinC < 0)` uplift fallback at `livestock-tick.ts:1033` is nested under `if (winterActive && headAfterFox > 0)` (`:988`), where `winterActive = !isPastureGrowingSeason(cropYearDay)` (`:984-988`). A freeze during the growing season gets no uplift, contradicting the inline comment at `:978-982` (M4).

## How to fix

- Move the `tMinC < 0` uplift branch outside the `winterActive` guard so any freezing day applies it.

## Renewal (current source)

Stage is functionally live but season-gated: `RUMINANT_COLD_UPLIFT`/`MONOGASTRIC_COLD_UPLIFT` and `winterRationForHousing` (`grazing.ts`) apply real demand raises, but the tick's freezing fallback sits under `winterActive` (`livestock-tick.ts:1005-1033`), so growing-season freezes get no uplift (F3).

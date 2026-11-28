# Stage 3 — Bedding and dry zones: does bedding upkeep mutate risk state?

Purpose: verify discipline enforces bedding and that reads agree. **Verdict: enforcement real, read wrong.**

## Design intent

`lat.md/environmental-systems.md` (bedding/newborn environment); `lat.md/livestock.md#Herds`:11.

## Source verification

- `livestock-husbandry.ts:531` uses `BEDDING_DRY_DAYS` (7) to decide stale bedding; cold-wet loss follows at `:535-548` `[source-verified]`.
- `foundation.ts:484,496` uses `<= 2` (H1) `[source-verified]`.
- `observe-views.ts:2154-2157` uses the engine's 7-day value `[source-verified]`.

## What works

`herdDiscipline` genuinely enforces dry bedding and charges losses when bedding is stale, so hydration/bedding upkeep changes outcomes.

## What is broken or missing for an AI agent

- **H1:** an agent following `get_herd_status` can skip bedding changes for up to five days too long `[source-verified]`.

## How to fix

Share the `BEDDING_DRY_DAYS` constant. See `findings-and-fixes.md` H1.

## Evidence

All statements `[source-verified]` from current source. No `[runtime-probed]` evidence.

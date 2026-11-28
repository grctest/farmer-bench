# Stage 4 — Bedding: multiplier, consumption and allocation

Purpose: verify bedding need and consumption are real. **Verdict: mechanics real; read window wrong.**

## Design intent

`lat.md/community-welfare.md#Housing and pasture`:59; `lat.md/nutrient-herd-detail.md#Reserves and mortality`:57.

## Source verification

- `grazing.ts` applies `WINTER_BEDDING_MULTIPLIER` to bedding demand; `livestock-husbandry.ts:531,661` uses `BEDDING_DRY_DAYS = 7` for dry-bed status `[source-verified]`.
- `foundation.ts:484,496` uses `<= 2` days for the same status (M3) `[source-verified]`.
- `observe-views.ts:2154-2157` agrees with the 7-day engine value `[source-verified]`.

## What works

Cold weather raises bedding consumption and `herdDiscipline` charges cold-wet losses when bedding is stale by the engine's definition.

## What is broken or missing for an AI agent

- **M3:** `get_herd_status` can call a 5-day-old bed dry while losses are already landing `[source-verified]`.

## How to fix

Import `BEDDING_DRY_DAYS` in `foundation.ts`. See `findings-and-fixes.md` M3.

## Evidence

All statements `[source-verified]` from current source. No `[runtime-probed]` evidence.

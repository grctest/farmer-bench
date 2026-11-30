# Stage 4 — Scouting and release

Purpose: check IPM scouting and biological control are functional paid actions. **Verdict: working with low-severity fail-open L3**

## Design intent

`lat.md/precision-agronomy.md#Beneficial insects` and `crops.md#Greenhouse climate and IPM`. [committed-artifact]

## Source verification

- `greenhouse-climate.ts:410-451` 3-day cooldown, `uniform(seed,'imagery',...)` count bounded at 40, 1,000-cent charge.
- `greenhouse-climate.ts:454-471` increments `beneficialReleases` up to `MAX_BENEFICIAL_RELEASES_PER_FIELD`.
- `tools/registry/greenhouse.ts:125-185` gates beneficials by crop/pest compatibility and consumes an optional paid lot.
- `greenhouse-climate.ts:570-577` alerts at stickyCount >= 20 with enabling tool.

## Runtime probe

- `greenhouseDiseaseFactor({humidityPct:85,beneficialReleases:0})` = 1.350; with 3 releases = 1.000. [runtime-probed]

## What works

Scouting is noisy and pressure-dependent; a release measurably cuts disease pressure; high counts raise an actionable alert.

## What is broken or missing for an AI agent

When the charge is skipped the sticky count is still written and costCents reports 0 (L3).

## How to fix

Return `INSUFFICIENT_FUNDS` from scouting when cash cannot cover the charge (L3).

## Evidence

[source-verified] + [runtime-probed].

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: Scouting/release are live (MIN_SUPPRESSION :66); scout charge fail-open (Low) remains open.

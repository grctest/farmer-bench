# Stage 2 — Placement

Purpose: verify `manage_bees place` and siting factors are live. **Verdict: working**

## Design intent

`lat.md/catalog-domains.md#Operations catalogs`:33.

## Source verification

- `assessHiveSiting`/`geographyForageFactor`/`bloomBonusForField` persist factors `[source-verified]`.
- `apiary-quality.ts:393` `FORAGE_DEARTH_FLOOR` baseline `[source-verified]`.

## What works

Placement genuinely changes the nectar baseline.

## What is broken or missing for an AI agent

None.

## How to fix

None required.

## Evidence

All `[source-verified]`.

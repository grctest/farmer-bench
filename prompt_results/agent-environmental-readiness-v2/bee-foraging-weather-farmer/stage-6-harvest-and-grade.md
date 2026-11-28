# Stage 6 — Harvest and grade (bee foraging weather)

## Intent

`lat.md/livestock.md` intends weather-depressed nectar to reduce extractable honey, grade and settlement to cash.

## Verified implementation

- `manage_bees harvest` applies `harvestCapacity` and settles a graded lot (`registry-apiary-harvest.ts:215-259`): `honeyGrade` reads moisture, floral purity, crystallization, residue, smoke (`:225-232`); `valueCents = round(baseValueCents × lotGradeMultiplier)` (`:253`). `source-verified`.
- Weather reduces honey **quantity** and therefore cash through the daily nectar path (stage 4). `source-verified`.
- `honeyGrade` (`apiary-quality.ts:123`) does not read weather. `source-verified`.

## Verdict

**Partial.** Quantity and cash react to weather; grade does not. Finding **F4** (LOW) — document the indirect smoke/storage purity route, or derive a persisted weather-derived purity term with one authority. Caller-supplied weather/grade labels are ignored in favour of persisted quality, which is the correct anti-mint behaviour.

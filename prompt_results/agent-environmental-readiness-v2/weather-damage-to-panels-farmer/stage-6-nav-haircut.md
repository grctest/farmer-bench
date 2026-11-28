# Stage 6 — NAV haircut

Question: does structure damage actually lower asset value and NAV, or is it cosmetic?

## Design intent

`lat.md/enterprise-economics.md` and `lat.md/scoring.md` price structure condition into NAV.

## What works (source-verified)

- `applyStructureWeatherDamage` (`infrastructure-assets.ts:751`) writes condition and `fullResaleValueCents` canonically and stamps `stormDamagePct`/`cause`.
- `scoring.ts#structureWriteDownCents` (`:285-298`) emits a priced NAV write-down; `environmentalQualityBreakdown` (`:339`) consumes it.
- Observation surfaces the write-down and cause (`observe.ts:1955-1963,1986-1993`).

## What is broken / missing for an AI agent

- The fire path's raw condition write (`events.ts:523-531`) does not stamp `fullResaleValueCents`, so its NAV haircut takes the fallback branch and may misvalue the loss.

## How to fix

Route fire damage through the canonical write so every haircut has a stamped resale basis.

# Stage 1 — Orientation — options-pricing farmer

**Status: WORKS — contracts and positions are observable before trading.**

## What works
- `get_option_contracts` (`tools/registry/quotes.ts:212-...`) exposes catalog contracts, and `get_observation` publishes an `options` slice with strike, premium, `markPriceCents`, `markValueCents`, status and `enablingTool:'settle_option'` (`engine/observe-views.ts:733-760`). (**source-verified**)
- `open_option` / `settle_option` are registered through `advancedSystemsToolEntries` (`tools/registry/advanced-systems.ts:673,860`). (**source-verified**)
- Design anchor: `lat.md/marketing-channels.md#Contracts and futures`, `lat.md/catalog-domains.md#Water, sensors, and contracts`. (**source-verified**)

## Broken / missing
- No functional gap in this stage. Position marks are recomputed for display from the engine close rather than read from the persisted mark, but both use `optionNightMark` with the same inputs. (**source-verified**)

## Fix
- None required; preserve the observation slice while fixing the stored-premium mismatch (stage 2).

## Evidence
- `tools/registry/quotes.ts#getOptionContracts`; `engine/observe-views.ts#buildSalesObservationSlices` options branch; `tools/registry/advanced-systems.ts#openOptionTool`, `#settleOptionTool`.

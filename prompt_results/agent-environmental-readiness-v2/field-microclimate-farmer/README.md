# Field-microclimate farmer readiness audit

Audit of whether per-field microclimate (frost pocket, elevation, hail exposure, drydown) is live and consequential through FarmBench's public tool surface over a 365-day season. Prompt: `prompts/environmental-prompts/21-field-microclimate-farmer.md`.

## Verdict

**Partially ready -> Partially ready (unchanged).** Enhancement pass: confirmed 8, corrected 0, invalidated 0, new 2.

 Field-level weather, hail pricing, drydown-at-harvest and profile read/write tools are wired and mutating real state. The most consequential gap is that the harvest frost gate reads *regional* `tMinC`, so a field's frost-pocket offset never reaches the decision that blocks a tender-crop harvest. Cell-level (grid) thermal/hail profile coupling is opt-in and off by default.

## Documents

| File | Stage |
|---|---|
| [01-orientation.md](01-orientation.md) | Orientation: per-field profile and regional weather visibility |
| [02-field-resolution.md](02-field-resolution.md) | Regional forecast resolving to field-level weather |
| [03-frost-elevation.md](03-frost-elevation.md) | Frost-pocket and elevation effects on night temperature and stand risk |
| [04-hail-exposure.md](04-hail-exposure.md) | Hail risk multiplier changing damage from the same swath |
| [05-drydown.md](05-drydown.md) | Drydown rate driving harvest moisture |
| [06-differential-harvest.md](06-differential-harvest.md) | Sequencing fields and seeing yield/moisture settle differently |
| [07-profit.md](07-profit.md) | Whether a fixed-seed year makes microclimate consequential |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with file/symbol fixes |
| [verification.md](verification.md) | What was verified, how, and residual uncertainty |

## Primary evidence

- Docs: `lat.md/weather.md` (Field weather), `lat.md/spatial-realism.md`, `lat.md/crops.md` (Drydown), `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`.
- Code: `src/farmbench/engine/weather.ts`, `src/farmbench/engine/spatial/weather-field.ts`, `src/farmbench/engine/spatial/grid-tick.ts`, `src/farmbench/engine/drying.ts`, `src/farmbench/engine/crop-completion-harvest.ts`, `src/farmbench/tools/registry/quotes.ts`, `src/farmbench/tools/registry/observability.ts`, `src/farmbench/tools/registry-work-order-harvest.ts`.

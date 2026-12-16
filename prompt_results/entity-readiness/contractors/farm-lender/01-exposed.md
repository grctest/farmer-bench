# Stage 1 - Exposed

**Gate:** exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Named lenders and real engine | `src/farmbench/catalog/data/realism/lenders.json` + `src/farmbench/engine/lender.ts` | source-verified |
| Review window and deadlines | `REVIEW_WINDOW_OPEN_DAY = 1`, `REVIEW_WINDOW_CLOSE_DAY = 30`, `OPERATING_LINE_DUE_DAY = 275`, `COVENANT_CHECK_DAY = 306`, `CURE_WINDOW_DAYS = 7` (`src/farmbench/engine/lender.ts:34-96`) | source-verified |
| Package and covenants | `LENDER_PACKAGE_DOCUMENTS` (`:59-69`) and `LENDER_COVENANTS` (`:72-83`) with `COVENANT_THRESHOLDS` (`:86`) | source-verified |
| Advice source | `farm_lender` advice 0.72/0.15/0c/2d/0.5h (`src/farmbench/engine/info-network.ts:86-94`) | source-verified |

## Trace

- Tool: entity tool/readout
- Registry: entity registry entries
- Handler: entity handler
- Observation: entity status
- Symbols: `src/farmbench/catalog/data/realism/lenders.json` + `src/farmbench/engine/lender.ts`
- Class: source-verified

## Assessment

Pass: the entity has a real identity and at least one registered surface.

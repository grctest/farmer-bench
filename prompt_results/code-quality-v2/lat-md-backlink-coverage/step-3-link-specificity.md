# Step 3 — Link specificity (whole-file → narrow symbol links)

The prior L-02 example is **resolved**: `lat.md/architecture.md` now uses narrow links throughout — `[[src/farmbench/engine/facade.ts#createRun]]`, `#endPhase`, `#snapshot`, `[[scripts/check-architecture.ts#LAYER_ORDER]]`, `#LAYER_RANKS`, `#forbiddenSegmentsFor`, `#isForbiddenImport`, and `[[src/farmbench/season/orchestration.ts#orchestrateSeason]]`. [source-verified]

## Current state

217 whole-file `[[src/…]]` / `[[scripts/…]]` links remain across the non-test graph (up from 185 previously). A raw count is not itself a finding: many are barrels (`index.ts`, `public/*.ts`), JSON catalog artifacts, or whole-module topics where no single symbol is named.

## Remaining specificity candidates

Prose that names a concrete behavior but still uses a whole-file link: [source-verified]

- `lat.md/scripts-and-tooling.md:13` — names the gate's purpose; propose `[[scripts/check-security.ts#...]]` narrow symbol if a stable export exists (verify with `lat locate`).
- `lat.md/scripts-and-tooling.md:35` — `[[scripts/check-golden-updates.ts]]` beside a sentence about golden update trailers; propose the narrow validator symbol.
- `lat.md/testing.md:27,43` — same two scripts; same treatment.

## Keep whole-file

`lat.md/api-barrels.md` and `lat.md/public-api.md` discuss export surfaces rather than individual symbols; whole-file links there are correct. [source-verified]

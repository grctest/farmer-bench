# Stage 2 — Registration and loads

**Verdict:** Partially functional. **Evidence:** source-verified. **Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days.

## Evidence matrix

| Gate | Source symbol | Result | Evidence |
|---|---|---|---|
| Exposed | `manage_sprayer action=register/inventory`, M/A/E | one entry | source-verified |
| Reachable | `machineId` admitted; registration opt-in | caller id unverified | source-verified |
| Executed | `engine/sprayer-hygiene.ts#registerSprayer:174`, `#inventoryPesticide:554` | live mutation | source-verified |
| Effective | `#PRODUCT_MODE` mapping; cap/`ALREADY_CONTAINED` | free storage, first-record factor | source-verified |
| Observable | status response echoes ids | visible | source-verified |
| Settled | `costCents:0` for both records | no cash posting | source-verified |
| Repeatable | duplicate registration rejected | source-verified |

## Complete trace

`registerSprayer` rejects only an empty id (M-36-1, Medium); `inventoryPesticide` mints arbitrary litres at zero cost with a default 365-day shelf life because `shelfLifeDays` is absent from the closed schema (H-36-2, High). `siteId`/`verb`/`product`/`rate` aliases are admitted (L-36-5/L-36-7 FIXED), but stored litres are never linked to spray inventory.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — see the current-status gap in `findings-and-fixes.md`. Current relevant symbols: `src/farmbench/engine/sprayer-hygiene.ts#PESTICIDE_STORAGE_CENTS_PER_L`, `src/farmbench/engine/sprayer-hygiene.ts#STORAGE_EFFICACY_HALF_LIFE_DAYS`, `src/farmbench/engine/application-constraints.ts#sprayDriftDecision`. Historical stage analysis above is retained; no runtime probe was run.

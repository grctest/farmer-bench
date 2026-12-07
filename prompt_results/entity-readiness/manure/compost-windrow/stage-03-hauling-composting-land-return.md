# Stage 3 - Hauling, composting and land return

## Verdict: partially functional

The full chain `buildCompostPile -> turnCompost -> cure -> applyFinishedCompost
-> applySoilAmendment` is live and moves mass into the field nutrient state, but
the application step has a nutrient mint and a silent loss, and turn labour is
only ever charged at cure.

## Evidence matrix

| Gate | Tool/action | Availability | Handler | Engine mutation | Persist | Ledger | Source | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Executed | `pile` | facility + feedstock + owner hours | `buildCompostPile` | appends windrow, draws mass | `MAX_COMPOST_WINDROWS` | none | `manure-storage.ts:856-924` | source-verified |
| Executed | `turn` | >= 7 days since last turn, not cured | `turnCompost` | `turnCount++`, books `COMPOST_TURN_LABOUR_HOURS` | `COMPOST_TURNS_REQUIRED = 3` | none | `manure-storage.ts:927-973` | source-verified |
| Executed | Night cure | turns >= 3, age >= 60 | `advanceManureStorageNight` | sets `cured`, charges accumulated labour | `COMPOST_CURE_DAYS = 60` | labour cost to `labor` | `manure-storage.ts:649-676` | source-verified |
| Executed | `apply` | cured windrow, field exists, amendment window | `applyFinishedCompost` -> `applySoilAmendment` | applies N/P/K; records amendment; removes windrow | windrow removed | 4200 ¢/ac to `fertilizer` | `manure-storage.ts:976-1111`; `soil-amendments.ts:221-376` | source-verified |
| Defective | `apply` twice same day | same amendment/clock | same | nutrients credited; windrow deleted; `costCents: 0` | idempotent no-op branch | **no second charge** | `soil-amendments.ts:253-261`; `manure-storage.ts:991-1108` | source-verified |

## Trace

- `COMPOST_TURNS_REQUIRED = 3`, `COMPOST_CURE_DAYS = 60`, `COMPOST_FINISHED_SHARE = 0.55` are all in source (`manure-storage.ts:102-104`).
- Turn labour is booked on the windrow (`turnCompost`) but only converted to cash at cure; a windrow that never cures never charges its turn labour -> CW-05.
- The same-day repeat applies the second windrow's nutrients while `applySoilAmendment` charges nothing -> CW-01 (High).
- An unsupported feedstock species yields null nutrients but still charges the amendment and deletes the windrow -> CW-02.

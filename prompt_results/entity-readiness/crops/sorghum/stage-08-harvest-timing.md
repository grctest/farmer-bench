# Stage 8 – Harvest timing: right, too early, too late

**Stage question:** Is the Sep 15–Oct 31 window with 20–26% field moisture, 13–14% ideal, 13–13.5% safe storage, 56 lb/bu and an 18% severe gate applied, with early/late penalties consumed at settlement and a drydown forecast visible?

## Gate verdicts

| Gate | Verdict | Evidence class |
|------|---------|----------------|
| Exposed | Pass – harvest/drydown preview exposed | source-verified |
| Reachable | Pass – harvest in window | source-verified |
| Executed | Pass – moisture and loss functions run at completion | source-verified |
| Effective | Pass – moisture drives loss, dockage and grade | source-verified |
| Observable & recoverable | Pass – moisture preview + discount published | source-verified |
| Settled & durable | Pass – lot moisture/grade persisted | source-verified |
| Repeatable & economical | Pass | source-verified |

## Evidence matrix

| Claim | Location | Class | Verdict |
|-------|----------|-------|---------|
| Harvest window Sep 15–Oct 31 | `sorghum.json:45-57` | SV | as documented |
| Typical harvest 20–26%, ideal 13–14%, safe 13–13.5%, severe 18%, 56 lb/bu | `catalog/data/grain-handling.json:115-129` | SV | sorghum-specific profile |
| Field moisture estimate | `harvest-moisture.ts:30`; called `harvest-moisture.ts:300` | SV | live |
| Moisture-coupled loss | `harvest-moisture.ts:373`; called `crop-completion-harvest.ts:579` | SV | live |
| Drydown forecast | `harvest.ts:1036` (`drydownMoisture`) | SV | live in preview |
| Moisture discount | `harvest.ts:1031`; `elevator.ts:636` | SV | live |
| Shatter loss | `crop-completion-harvest.ts:601` (`shatterLossFactor`) | SV | live |
| Lodging loss | `timing-curves.ts` `lodgingStressFactor` (live path) | SV | live |
| 56 lb/bu in lot accounting | `crop-completion.ts:203`; `core/units.ts:31` | SV | sorghum = 56 |
| `grainGradeAfterDrying` | `drying.ts:491`; `storage.ts:960,1165` | SV | live |

## Trace

`harvest` work order → `estimateFieldHarvestMoisturePct` → `moistureCoupledHarvestLossPct` + `shatterLossFactor`/lodging → `harvestToInventory` (`harvest.ts:811`) → lot moisture/grade/test weight → `grainGradeAfterDrying` → sale settlement.

## Source-verified specifics

- The grain-handling profile is sorghum's own (`grain-handling.json:115-129`): test weight 56 lb/bu and severe gate 18%, not inherited from corn.

## Gaps

- Early-drying bill and late mycotoxin magnitudes are source-read; no runtime harvest was performed.

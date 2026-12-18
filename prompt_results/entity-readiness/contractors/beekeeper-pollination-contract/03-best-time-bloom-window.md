# Stage 3 - Best time to engage

**Gate (Effective/Reachable):** `pollinationOffers` publishes a start/end window that overlaps the crop's real bloom, the agent can see the bloom forecast and the offer window before committing, and an accepted contract lands while the crop is flowering - best practice being to accept before bloom begins.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Field window derives from crop GDD | `startOffset = ceil((gddTarget*0.5 - gddAccrued)/dailyGdd)`, `endOffset` at `0.7`; `startDay`/`endDay` are bounded to 1..365 (`src/farmbench/tools/livestock/registry-apiary-contracts.ts:94-108`) | source-verified |
| The window is the canonical flowering window | `STAGE_GDD_FRACTIONS` puts `flowering` at 0.5-0.7 and `grain_fill` at 0.7 (`src/farmbench/engine/phenology.ts:180-189`, `:534-548`) | source-verified |
| Nectar-season fallback is 60-240 | `apiary.json` `nectar_season_start_day: 60`, `nectar_season_end_day: 240` (`src/farmbench/catalog/data/apiary/apiary.json:14-15`); window length used at `src/farmbench/engine/bees.ts:1056-1059` | source-verified |
| Offer discloses the window and risk | `offers` returns `offerId`, `yearIndex`, `startDay`, `endDay`, `feeCentsPerHive`, `maxHives`, `fieldId`, `cropId`, `acres`, `requiredHives`, `observationOnly`, `settlementRisk` (`registry-apiary-contracts.ts:34-47`, `:176-207`) | source-verified |
| Accept is only before the window starts | Accept rejects when `offer.observationOnly === true` or `offer.yearIndex === clock.yearIndex && offer.startDay <= clock.day` with `POLLINATION_WINDOW_ELAPSED` (`registry-apiary-contracts.ts:399-413`) | source-verified |
| In-bloom offers are observation-only | `observationOnly` is set when the window start is at or before today; for a flowering stand the start offset falls back to `today - 7` (`:119`, `:100-102`) | source-verified |
| Bloom forecast is visible | Field observations publish `predictedFloweringDay` (`src/farmbench/engine/observe-views.ts:3856-3858`; `src/farmbench/engine/observe.ts:1246`) and anthesis percentiles (`src/farmbench/engine/phenology.ts:projectedAnthesisDayPercentiles`), documented as advisory in `lat.md/crops.md:44-48` | source-verified |
| Seams are placed at acceptance | So the field is bound from signing, before the window (`registry-apiary-contracts.ts:505-519`) | source-verified |
| Failed stands still get offers | The stand filter checks `cropStand`, `cropId` and pollination sensitivity but never `stand.stage === 'failed'` (`registry-apiary-contracts.ts:71-77`) | source-verified |
| Second field loses its current-year window | Once any contract exists for a year, every offer for that year is relabelled `yearIndex + 1` while retaining this year's GDD window (`registry-apiary-contracts.ts:144-152`) | source-verified |

## Trace

- **Public tool/action and exact schema:** `manage_bees action=offers` (`fieldId?`, `cropId?`) and `action=accept_contract` (`offerId`, `hiveCount`, `fieldId?`, `cropId?`).
- **Registration and availability predicate:** single `manage_bees` entry, `M/A/E`, no state predicate (`src/farmbench/tools/livestock/apiary.ts:40-52`).
- **Handler:** `pollinationOffers` (`registry-apiary-contracts.ts:59-208`), `accept_contract` (`:346-578`).
- **Engine mutation:** seams and contract written at acceptance; nothing at offer time.
- **Scheduler/Night caller:** `bloomOverlapDays` accrues in the apiary tick while a seam field is flowering inside the window (`src/farmbench/engine/bees.ts:1559-1580`).
- **Persisted state and invariants:** `apiaryContracts.startDay/endDay/acceptedDay`, guarded so `acceptedDay < startDay` for same-year contracts (`src/farmbench/engine/state/invariants-livestock.ts:789-790`).
- **Observation/alert:** offer list via `offers`; per-colony `bloomOverlapDays` and `deliveryBasis` after settlement; no pre-bloom contract reminder.
- **Ledger/NAV settlement:** none at offer time.
- **Exact source symbols:** `pollinationOffers`, `observationOnly`, `boundedDay`, `STAGE_GDD_FRACTIONS`, `stageForGdd`, `predictedFloweringDayFor`, `projectedAnthesisDayPercentiles`.
- **Evidence class:** source-verified.

## Assessment

**Partial.** The offer window is anchored to the real flowering stage (0.5-0.7 GDD) and the agent can see both the projected flowering date and the offer window before accepting; acceptance is correctly refused once the window has begun. Two source-derived defects undercut "best time": the window's `endDay` is the 70% boundary where a normal annual stand becomes `grain_fill`, so a contract accepted in good time can still be non-flowering on settlement day (BEE-H1); and after one contract every other field's current-season window is relabelled as next year's, so the second best-timed booking is made against a stale window (BEE-M13). Failed stands also remain bookable (BEE-M8).

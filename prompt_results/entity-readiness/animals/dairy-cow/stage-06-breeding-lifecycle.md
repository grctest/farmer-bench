# Stage 6 - Breeding and lifecycle timing: right, too early, too late

**Verdict: partial.** The dry-off clock has more than one authority. No runtime probe.

## Evidence matrix

| Requirement | Expected | Actual source | Class | Verdict |
|---|---|---|---|---|
| Gestation | 283 days | `src/farmbench/engine/livestock-breeding.ts#BREEDING_WINDOWS.cow.gestationDays = 283`; `herdBreedingSpecies('dairy_cow')` maps to `cow`; `get_livestock_guide` publishes 283 | source-verified | met |
| Lactation | 305 days | `CALIBRATED_DAIRY.lactationDays 305`; `woodLactationYieldLbPerDay` returns 0 past 305 | source-verified | met |
| Dry period | 60 days | `CALIBRATED_DAIRY.dryPeriodDays 60` | source-verified | met as a constant |
| Dry-off due day 245 | `dairyDryOffDue` | `DAIRY_DRY_OFF_LACTATION_DAY = 305-60 = 245`; `#dairyDryOffDue(dim) >= 245`; `dairy-operations.ts#shouldDryOff(dim, dryPeriod=60)` agrees; `productUnitsPerHead` returns 0 at ≥245; `manage_livestock action=dry_off` (`registry-livestock-husbandry.ts`) refuses before `shouldDryOff`; the tick emits `DRY_OFF` once. | source-verified | met |
| One dry-off authority | yes | `dryOffEconomics` is eligible from day **200**; replacement valuation treats day **305** as the dry-off due date; the Wood curve and `cullClassForHerd` use the **305** horizon; the tick/tool use **245**. With a 60-day voluntary wait plus 283-day gestation, calving lands near lactation day 343, so a fixed day-245 dry-off yields a ~98-day dry period, not 60. | source-verified | **split** (D-F1, DC-01) |
| Rebreeding wait enforced | 60 days after calving | `dairy-operations.ts#REBREEDING_WAIT_DAYS.cow = 60`; `#rebreedingStatus` is consulted by the breed handler (`registry-livestock-husbandry.ts` line 274/709) and the tick notice; the age/condition readiness gate defaults an undefined age to the 450-day window minimum (`readinessAge = herd.daysSinceBirth ?? readinessWindow.minAgeDays`), so a purchased cow with no persisted age passes it (D-F13). | source-verified | partial |
| Breeding too early loses lactation days | yes | `advanceHerdGestation` resets `lactationDay = 0` at calving; an early calving truncates the current lactation; `gestationLossProbability` prices thin/overconditioned dams (0.01 base + 0.06 thin + 0.04 low health + 0.05 disease, cap 0.25) with `thiConceptionPenalty` now live (prompt notes, not re-probed) | source-verified | met |
| Breeding too late / missing dry-off | shortens next lactation, pushes to 2190-day lifespan | `cullClassForHerd` culls on days open >120, lifespan 2,190, low yield; the tick keeps a dry cow idle after 305 until calved | source-verified | met |
| Lactation curve peak 85-100 lb at days 50-60 | yes | `woodLactationYieldLbPerDay`: `b=0.2`, `c=0.0035`, peak day `b/c = 57.14`; `calibratedPeakYieldKg` = 92.5 lb/day midpoint | source-verified | met (shape) |
| 305-day total supports RHA 24,500-26,500 | yes | Integrating the curve at 92.5 lb peak gives a 305-day total of ~23,453 lb (computed arithmetic), about 4-11% below the published RHA band; RHA is a herd rolling average, so this is not a direct contradiction but is short of the calibration | source-verified math | partial (D-F10) |
| Growth 40 -> 680 kg over 730 days at 6.5 FCR | yes | `livestock-growth.ts#SPECIES_GROWTH_CURVES.dairy_cow` `{ birthWeightKg 40, weanWeightKg 180, marketWeightKg 600, matureWeightKg 680, daysToMarket 730, peakDailyGainKg 0.9, feedConversionRatio 6.5, replacementRate 0.3, lifespanDays 2190 }` | source-verified | met |
| Calving resets lactation, calf recorded | yes | `advanceHerdGestation` returns `lactationDay: 0` for dairy on calving; `advanceHerdForTick` records birth movement and colostrum litres; `newbornHead` expires after 3 days on the birth stamp | source-verified | met |

## Trace

- Tools: `manage_livestock action=breed`, `dry_off`, `parturition (assist)`, `schedule_sync_protocol`, `transfer_embryo`, `get_advanced_reproduction_status`.
- Handler: `registry-livestock-husbandry.ts` (breed/dry-off/calving), `registry-livestock-followups.ts`.
- Engine: `livestock-breeding.ts#advanceHerdGestation`, `#gestationLossProbability`, `#BREEDING_WINDOWS`; `calibrated-livestock.ts#dairyDryOffDue`, `#woodLactationYieldLbPerDay`; `dairy-operations.ts#shouldDryOff`, `#dryOffEconomics`, `#rebreedingStatus`.
- Night: `advanceHerdGestation` on the Night tick; `advanceReproductionNight` for timed AI.
- Persisted: `HerdState.breeding {status, daysBred, species}`, `lactationDay`, `daysOpen`, `lastFarrowing*`, `newbornHead`.
- Observation: `DRY_OFF`, `REBREEDING_OVERDUE`, calving due date, breeding status in `HerdDetailView`.
- Ledger/NAV: parturition/vet fees; herd value grows with head.
- Invariants: `lactationDay` non-negative safe integer; breeding status bounded.

## Notes / limits

- `advanceHerdGestation` pins a non-bred dry cow back to day 245 each Night, so the stored day never passes 245 while dry and unbred - one more reason the 305-day horizon is a separate authority (D-F1).
- The 60-day dry period is a constant, not a calving-anchored schedule; a calving interval longer than 305 days yields a longer dry period.

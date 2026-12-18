# Gate 5 - Persistent

**Verdict: Partially functional.**

State survives day and year boundaries because guardian checks use absolute ordinals
(`yearIndex * 365 + day`), not day-of-year. Two seams are day-relative or record-capped and
therefore lose or invert meaning across a boundary.

## Trace tuple

- **Tool/schema**: `perform_species_chore`, `manage_predation`, `manage_livestock`,
  `buy_livestock`.
- **Availability**: `M/A/E`; reads `*`.
- **Handler**: `registry/species-husbandry.ts#speciesHusbandryToolEntries`,
  `registry/predation.ts#predationToolEntries`.
- **Engine**: `species-husbandry.ts#guardianWalkReduction`, `#advanceSpeciesChoresNight`;
  `predation.ts#advancePredationNight`, `#deadStockDisposalGate`, `#predationAlerts`.
- **Scheduler/Night caller**: `labor-system.ts#runNightDomainPasses`.
- **Persisted state**: `predation.{events,controls,guardianHerdIds,disposalMethod,beddingConditionPct,pestCount,lastHygieneDay,guardianWalkYearIndex,guardianWalkDay}`,
  `speciesDetail.lastGuardianWalk*`, `yardSiting`, `care.recentTasks`, `movements`,
  `tickMortalityDebt`, `incident`, `healthPct`, `head`, `valueCents`.
- **Observation/alert**: `predationAlerts` (deadline hours), `speciesChoreAlerts` (absolute
  due days), herd observation.
- **Recovery**: care, walk, water/repair yard, disposal, reassignment (unavailable), replacement.
- **Buyer/disposal gate**: deadstock refusal, quarantine/standstill.
- **Ledger/NAV**: persisted ledger and livestock book value.
- **Evidence class**: source-verified.

## Year-boundary behavior

| Seam | Arithmetic | Survives day 365? |
|---|---|---|
| Walk freshness | `stamp.yearIndex*365 + stamp.day` vs `clock.yearIndex*365 + clock.day` | **Yes**, decays correctly |
| Water freshness | same absolute ordinal | **Yes** |
| Yard siting | plain persisted booleans | **Yes** |
| Guardian assignment | persisted id list, append-only | **Yes** (and permanently) |
| Predation events | persisted array, capped 24, never pruned | **Yes** - and after 24 disables future draws |
| Disposal method | persisted enum | **Yes** |
| Carcass pairing | absolute ordinals of `death` movements vs `dispose` stamps | **Yes** |
| Dead-stock deadline | absolute ordinal in `deadStockDisposalGate` | **Yes** |
| Mortality debt | `HerdState.tickMortalityDebt` persisted | **Yes** |
| Herd incident | persisted severity/history, 25%/night residual | **Yes** |
| Chore due alerts | absolute `choreOrdinal` | **Yes** |
| Barn-hygiene overdue alert | `state.clock.day - lastHygieneDay - 14` (**day-of-year only**) | **No** - resets at year rollover (`GD-HYGIENE-YEAR-ROLLOVER`) |
| `predationRiskView.daysToPeak` | `peakDay - clock.day` (**day-of-year only**) | **No** - negative after peak, no wrap |
| Dog replacement | restock of an existing head-0 herd keeps predation walk stamp and `speciesDetail` walk stamp | **Yes - wrongly**: a new dog inherits the old dog's protection (`GD-SALE-LEAVES-STAMP`) |

## Required proof

- No silent reset of dog health, care ages, walk stamps, yard, assignments, predation history,
  mortality debt or liability at day 365: **met** for the absolute-ordinal seams; the hygiene
  alert and `daysToPeak` are advisory readouts that reset.
- Replacing a dog must not restore a prior dog's protection for free: **not met** - same-day or
  later restock into the retained head-0 herd preserves the walk stamps until they expire.
- No working dog may become a phantom product at sale: **not met** - `send_to_processing`
  schedules a `guardian_dog` product item (see gate 8).

## Evidence

Source-verified: `species-husbandry.ts` lines 116-172, 602-643; `predation.ts` lines 188-197,
819-874, 1076-1177; `care.ts#pairedDisposalClear` lines 720-743;
`registry-livestock-sales.ts#buyLivestock` lines 2153-2196.

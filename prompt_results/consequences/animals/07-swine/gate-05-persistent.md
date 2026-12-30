# Gate 5 — Persistent

**Verdict: Pass (source-verified).** Health, care ages, ration stamps, disease, quarantine,
withdrawal, manure debt and mortality history live on persisted `HerdState` and survive documented
day/year boundaries; replacement / split cannot launder the record.

## Trace tuple

| Element | Swine truth |
|---|---|
| Public tool/action | any mutation + `get_herd_status`, `buy_livestock` (replacement), `manage_livestock action:movement/sell` |
| Handler | `manageLivestock`, `buyLivestock`, `sellLivestock`, `cull_livestock`, `process_livestock`, `send_to_processing` |
| Engine mutation | `HerdState` writes in `advanceHerdForTick`, `recordCareTask`, `feedLivestock`, `quarantineHerd`, `vaccinateHerd`, `recordTreatment` |
| Scheduler / Night caller | `advanceHerdForTick` (Night); day rollover increments `state.clock` but does not clear herd fields |
| Persisted state | `healthPct`, `conditionScore`, `care` (year/day stamps), `feedLot.{components,lastRationChange*}`, `disease` (`daysRemaining`, `severity`, `withinHerdPrevalencePct`), `quarantineUntilDay`, `treatments` (withdrawal ticks), `manureKg`, `tickMortalityDebt`, `tickConditionOffset`, `conditionScoreHistory`, `daysSinceBirth`, `sowHead` |
| Observation / alert | `get_herd_status` reads the persisted values (care ages, withdrawal, standstill, health, BCS trend) |
| Recovery | any; reversal never erases `conditionScoreHistory` or `disease` history |
| Buyer / disposal | `livestockSaleGate` reads persisted withdrawal/quarantine/clinical-sick/standstill |
| Ledger / NAV | persisted ledger; `computeNav` reads live herd/carrying value |
| Source symbol & evidence | `herd-state.ts#HerdState`, `care.ts#clockOrdinal`, `livestock-disease.ts#advanceHerdDisease` (daysRemaining), `livestock-sale-gate.ts#livestockSaleGate`, `registry-livestock-sales.ts#migrateRetiredHerdStamps`; **source-verified** |

## Persistence proof

- **Care ages:** `care.lastFedYearIndex/Day`, `lastWaterCheck*`, `lastBedding*` use absolute
  year/day ordinals; `daysSince` computes across the year boundary; `careStatus` reads them back.
- **Ration stamp:** `feedLot.lastRationChangeYearIndex/Day` persists; `rationSwitchPenalty` compares
  `clockOrdinal` across years.
- **Disease / quarantine:** `disease.daysRemaining` decrements each Night until `<=0` removes the
  disease; `quarantineUntilDay` absolute; `treatments` store start tick + withdrawal ticks; the
  `withdrawalTicksRemaining` gate is tick-based.
- **Manure debt:** `manureKg` persists until `remove_manure`/`apply_manure` removes it.
- **Mortality debt:** `tickMortalityDebt` clamps `[-0.999, 0.999]` and persists between ticks.
- **Carcass grade history:** the minted `pork` lot carries `processingQuality.grade` from
  `swineCarcassGradeForHerd`; `sell_product` reads `gradedLotSaleGate`/`gradeMultiplier` from the
  lot and cannot re-grade to premium.
- **Replacement / split:** `buyLivestock` → `migrateRetiredHerdStamps` carries active withdrawals,
  quarantine, disease, evasion marker and material-vector ids to the replacement herd id; alias
  relabel (`canonicalSpeciesId`) does not change species.
- **Year-boundary reset check:** no code path clears these fields at `day 365` / year increment;
  `resetColostrumForYear` only rolls colostrum coverage (documented).
- **730-day horizon:** state is not age-capped except where a field's own clamp says so (e.g.
  `daysOpen ≤ 3650`; `manureKg` unbounded — F-08).

# Stage 6 — Calving

Path: `advanceHerdGestation` (Night) → `recordHerdBirth` → detail birth
station. Evidence class: **source-verified** only.

## Verdict

**Partially functional.**

- Assisted pregnancies use the same `breeding.status='bred'` seam as natural
  service, so `advanceHerdForTick` → `advanceHerdGestation` runs the normal
  gestation, loss roll (`gestationLossProbability`), litter, live-birth,
  colostrum reserve (`recordHerdBirth`) and herd-head path.
- **Defect:** on the live Night path the ET donor stamp is cleared and never
  applied to the newborn's genetics record; only the manual
  `manage_livestock action=calving` calls `writeHerdCalvingGenetics` (AR-03).

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed — same gestation seam | Pass | `advanceHerdGestation` treats `breeding.status==='bred'` identically regardless of origin | source-verified |
| Executed — Night gestation | Pass | `livestock-tick.ts#advanceHerdForTick` calls `advanceHerdGestation` under `night` phase | source-verified |
| Executed — gestation length & species | Pass | `BREEDING_WINDOWS` cow 283, ewe 147, doe 150, sow 114; feedlot is rejected/normalised | source-verified |
| Executed — loss roll | Pass | `gestationLossProbability` (0.01 baseline + condition/health/disease/THI, cap 0.25) rolled on `livestock` stream; loss reopens dam, mints no calf | source-verified |
| Executed — live births | Pass | `head = herd.head + litter`; `litterAccumulator` carries fractional litters; feedlot excluded | source-verified |
| Executed — colostrum | Pass | `recordHerdBirth(withDeaths, clock, birthGain * COLOSTRUM_LITRES_PER_CALF)` | source-verified |
| Effective — herd value / NAV | Partial | birth adds head but does not raise `valueCents`; NAV for a bought herd uses head × cull quote (`livestockNavValueCents`), for an opening herd head ratio capped 1.5× | source-verified |
| Effective — ET donor inheritance | **Fail** | `advanceHerdGestation` clears `embryoDonorGenetics`; Night detail birth `calveAnimals` has no donor EPD input | source-verified |
| Durable — records & invariants | Pass | `birth` movement appended; `scheduled` `parturition` row purged once herd open; invariants check herd/breeding shapes | source-verified |
| Observable — calving forecast | Pass | `scheduled` `parturition` row, `forecastOnly:true`; calving alert within 14 days | source-verified |

## Complete trace

| Element | Detail |
|---|---|
| Public tools | none required (Night calving); manual `manage_livestock action=calving` also exists |
| Exact schema | n/a |
| Registration/availability | livestock system + labor Night pass in `createStandardSystems` |
| Handler | n/a |
| Engine | `engine/livestock-breeding.ts#advanceHerdGestation`, `#gestationLossProbability`; `engine/livestock-tick.ts#advanceHerdForTick`; `engine/livestock-nutrition.ts#recordHerdBirth`; `engine/livestock-detail-tick.ts#...calveAnimals` |
| Engine mutation | `breeding` → open, `head + litter`, `litterAccumulator`, `lactationDay=0` (dairy), `colostrum`, `birth` movement |
| Scheduler/Night caller | `livestock` system during Night (`advanceHerdForTick`) |
| Persisted state | `herd.breeding`, `herd.head`, `herd.colostrum`, `herd.movements`, `scheduled` purge |
| Observation/alert | calving forecast alert from `scheduled`; `get_herd_status` shows colostrum |
| Ledger/NAV | no direct ledger posting on birth; NAV via `livestockNavValueCents` |
| Source symbols | `advanceHerdGestation`, `gestationLossProbability`, `advanceHerdForTick`, `recordHerdBirth`, `writeHerdCalvingGenetics` |

## Notes

- Newborn head does not raise `herd.valueCents`; hold/basis valuation only
  increases NAV for a purchased herd (head × default cull quote) and is capped
  at 1.5× for an opening-baseline herd. This is the key bridge to stage 7.


# Gate 3 - Progressive and bounded

**Verdict: PARTIAL.** Repeated omission worsens most clocks under published clamps, and one later chore cannot erase the damage already written into health, SCC, condition, machine wear or the ledger. Three defects keep the gate below PASS: the waste-collection omission stops progressing after its first due event (`F-02-04`), the missed-milking counter is reset by the next collect (`F-02-06`), and one dead-stock event can be charged again every sampled night (`F-02-07`).

Run identity: seed 1, `standard`, `full`, `herd`, `baseline`, `standard`, pragmatist, 365 days; 730-day behaviour reasoned from absolute-ordinal code, not executed.

## Progression and bounds

| Clock | Progression on repeated omission | Published clamp | What a later single action cannot undo | What it can undo | Exact symbol | Evidence |
|---|---|---|---|---|---|---|
| Care - feed | +0.5/day after day 1 | 2/day | health already lost; mortality already rolled | `lastFedDays` resets to 0 | `care.ts#careStatus` | source-verified |
| Care - water | +1/day after day 1 | 3/day | same | same | `care.ts#careStatus` | source-verified |
| Care - bedding | +0.25/day after 7 | 0.25/day | mastitis pressure history on SCC | `lastBeddingDays` | `care.ts#beddingStalenessPenaltyPerDay` | source-verified |
| Care - vet | +0.5/day when health < 70 and vet age > 7 | 0.5/day | health | `lastVetDays` | `care.ts#careStatus` | source-verified |
| Hunger / thirst | linear in shortfall | mortality rate bounded by causes; head loss integer | condition, weight, death | reserve level | `livestock-reserves.ts#dailyMortality`, `#conditionDrift` | source-verified |
| Mortality debt | fractional carry across ticks | debt clamped to +/-0.999 | head already removed | debt sign can recover with no loss | `livestock-tick-helpers.ts#settleMortality` | source-verified |
| Missed milkings | +1 per short day, cap 3 | 3 | mastitis cases and SCC uplift already added | the yield factor: `collect` writes `missedMilkings: 0` and Night recomputes from session count | `dairy-operations.ts#missedMilkingFactor`, `registry-livestock.ts` collect | source-verified; gap `F-02-06` |
| Mastitis / SCC | +40/session, +case uplift | SCC uplift 600 per tick | SCC is persisted and only decays at Night (x0.75 healthy, never below 80) | treatment clears cases once per phase | `dairy-operations.ts#mastitisRiskFromMissedMilking` | source-verified |
| Tank temperature | rises toward ambient per tick | ambient ceiling 20 C; full dump at 9 C | dumped milk already posted as loss | paid cooler service restores capacity, not past losses | `dairy-operations.ts#nextTankTempC`, `#TANK_TEMP_FULL_DUMP_C` | source-verified |
| Machine wear | +hours x factor x 0.1 | 5 condition points per application | engine hours and condition | repair restores condition; service resets the interval stamp but never engine hours | `machinery.ts#applyMachineWear` | source-verified |
| Breakdown hazard | rises with condition loss and hours | 0.25 standalone, 0.6 with neglect/cold uplift | breakdown/downtime already realized | repair removes out-of-service | `machinery.ts#breakdownHazard`, `#machineBreakdownProbability` | source-verified |
| Paused / overdue order | +1 priority per night | 7 bumps; cancel at 21 days | cancelled window and sunk seed | resume before the cap | `carry-over.ts#OVERDUE_BUMP_CAP`, `#OVERDUE_AUTO_CANCEL_DAYS`, `#AUTO_CANCEL_PAUSED_DAYS` | source-verified |
| Spill liability | accrues remainder each Night | 50,000 cents per tick; total = pollution liability net of rider | already posted fines | `contain_spill` stops future accrual, not past | `waste-system.ts#wasteNightLiabilityAccrualCents`, `#WASTE_NIGHT_LIABILITY_CAP_CENTS` | source-verified |
| Waste collection | **no progression**: one marker at the first due ordinal, never a second | no fine at all | nothing | nothing | `waste-system.ts#advanceWasteNightTick` | source-verified; gap `F-02-04` |
| Dead stock | inspection re-samples nightly; each sampled miss charges 22,000 | sample 3 of 11 duties; no per-carcass cap | already charged | disposal retires dead rows; past charges stay | `waste-system.ts#wasteInspectionOutcome`, `#advanceWasteNightTick` | source-verified; gap `F-02-07` |
| Owner fatigue | +6/h over 10 h, +6/h over overload, +4/night hour, -2 recovery | 0..100; capacity multiplier floor 0.5 | incident history not erased by rest; stress persists | rest reduces fatigue 18 and sleep debt 25 | `wellbeing-system.ts#advanceOwnerWellbeing`, `capacity.ts#fatigueCapacityMultiplier` | source-verified |

## Boundedness notes
- All per-day rates are finite and clamped; no unbounded integer growth was found in the traced clocks.
- The mortality path keeps a fractional debt bounded to +/-0.999, so one bad night cannot lose more than `ceil(head * rate)` + debt head.
- The care penalty sum has no explicit overall cap, but each component is capped, so the daily maximum is 5.75 points plus other health penalties. That is bounded but not published as a single number; noted as a documentation gap, not a defect.

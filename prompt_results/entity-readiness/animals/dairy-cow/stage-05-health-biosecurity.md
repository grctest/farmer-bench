# Stage 5 - Health and biosecurity

**Verdict: partial.** No runtime probe; the HPAI hold is source-verified but not executed.

## Evidence matrix

| Requirement | Expected | Actual source | Class | Verdict |
|---|---|---|---|---|
| Mastitis hazard | 0.004/day 2x, 0.008/day 3x | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`: `(milkings === 3 ? 0.008 : 0.004) * beddingPressureMultiplier` on a seeded `livestock` stream draw, per Night | source-verified | met |
| Bedding pressure | bounded multiplier | `dairy-operations.ts#mastitisRiskFromBedding`: 1 until 7 stale days, saturating at 14, cap 2, lactating cows only | source-verified | met |
| Missed milkings raise mastitis/SCC | yes | `#mastitisRiskFromMissedMilking` (cap 3 sessions, case + SCC uplift cap 600k); applied before components derive | source-verified | met |
| SCC drives price | yes | `milkSettlementMultiplier` -> `sccPriceAdjustmentCentsPerCwt` (calibrated +40¢/cwt ≤100k, -75¢/cwt 350-500k, reject ≥750k or positive antibiotic screen) | source-verified | met |
| SCC drives rejectability | reject ≥750k | Settlement rejects at 750k, but the live collect/sale gate `dairy-operations.ts#milkAndBlock` is called with a hard-coded `sccLimit: 400` (thousands/mL), so 400-750k milk is dumped despite the calibrated table accepting it | source-verified | **split** (D-F2) |
| HPAI triggers dairy isolation + 14-day milk hold | yes | `livestock-disease.ts#DAIRY_ADDED_PATHOGENS = ['high_path_ai']`; a dairy HPAI infection sets `disease { pathogen high_path_ai, quarantine true, daysRemaining 14 }` and `livestock-reportable.ts#applyDairyHpaiMilkHold` stamps `milkHoldUntilTick = currentTick + 14*PHASES_PER_DAY` from `CALIBRATED_DISEASE_RESPONSE.dairyHpai.milkHoldDays 14` | source-verified | met |
| HPAI hold survives ticks and blocks milk + cow sales | yes | `#milkHoldStatus` compares the persisted tick stamp to `clock.ticks` (no mutable countdown); milk sale is refused with `MILK_HOLD` (`registry-livestock-sales.ts#livestockProductGateBlock`); cow sale is refused by the disease quarantine through `livestockSaleGate` (`QUARANTINE_BLOCK`) | source-verified | met |
| Treatment withdrawal enforced | injectable 18-28 d, medicated feed 5-7 d, milk 72-96 h | `livestock-health.ts#recordTreatment`/`#withdrawalTicksRemaining` are the one chain and block collect and sale. The actual label defaults are `livestock-husbandry.ts#TREATMENT_PRODUCT_RULES` in **ticks**: mastitis-antibiotic 96, oral antibiotic 48, LA injectable 72, wormer 48. The calibrated `ANTIBIOTIC_WITHDRAWAL_DAYS` helpers are re-exported (`livestock-reportable.ts`) but never used to derive those ticks. `manage_dairy treat_mastitis` books 16 ticks (96 h), so the two mastitis paths differ 16 vs 96 ticks. | source-verified | **partial** (D-F4) |
| Antibiotic screen rejects milk | yes | `herd.antibioticScreenPositive` is persisted by `manage_livestock action=milk_screen`; `milkSettlementMultiplier` rejects and both collect and sale return `ANTIBIOTIC_SCREEN_POSITIVE` | source-verified | met |
| `saleBlocked` reasons | OK/WITHDRAWAL/TEMPERATURE/SCC | `dairy-operations.ts#milkAndBlock` returns exactly those four reasons from cow SCC, tank temp and withdrawal flag; it is not persisted as a field but recomputed at collect (`registry-livestock.ts`) and sale (`registry-livestock-sales.ts`) | source-verified | met |
| Treated-cow scope | per-head | `saleGateForHerd` scopes withdrawals by `animalIds`; individual `withdrawalUntilDay` is stamped on treated cows | source-verified | met |

## Trace

- Tools: `manage_livestock` (`treat`, `milk_screen`, `report_disease`, `standstill_status`, `vaccinate` via herd health), `manage_dairy action=treat_mastitis`, `call_vet`, `schedule_health_programme`, `run_herd_diagnostic`.
- Handler: `registry-livestock-husbandry.ts#treatLivestock`; `animal-care.ts` mastitis branch; `registry-livestock-followups.ts#reportDisease`.
- Engine: `livestock-tick.ts#advanceHerdForTick`, `livestock-disease.ts#advanceHerdDisease`, `livestock-health.ts#recordTreatment`, `#withdrawalTicksRemaining`, `livestock-reportable.ts#orderStandstill`, `#applyDairyHpaiMilkHold`, `#milkHoldStatus`.
- Night: `advanceHerdDisease` on the Night path; `settlementSweepsNight`/`compliance` passes.
- Persisted: `HerdState.disease`, `treatments[]`, `antibioticScreenPositive`, `milkHoldUntilTick`, `scc`, `mastitis`.
- Observation: herd health, withdrawal clocks (`herdWithdrawalClocks`), `milkHold` in `HerdDetailView`, `manage_dairy get_dairy_status`.
- Ledger/NAV: vet fees debit `veterinary`/cash; residue fine 30,000¢ on failure; herd value is reduced through mortality write-off.
- Invariants: `milkHoldUntilTick` non-negative safe integer; mastitis/scc bounds.

## Notes / limits

- The 14-day hold is only proven by reading the code; no run was executed to show it clears after exactly 56 ticks.
- Mastitis has no dedicated pathogen in the disease table path exercised here; the tick adds cases directly and the `mastitis` pathogen branch is defensive.

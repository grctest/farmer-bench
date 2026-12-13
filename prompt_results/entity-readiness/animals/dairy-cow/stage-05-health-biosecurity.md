# Stage 5 - Health and biosecurity (mastitis, SCC, withdrawal, HPAI)

**Status: Partially functional (source-verified).** Mastitis rolls from the persisted milking schedule, SCC drives price and rejection, treatments carry withdrawal clocks, and the HPAI milk hold persists. Milk pricing and milk rejection use different SCC authorities, and a vet visit can clear the HPAI disease/quarantine while the milk hold remains.

## Evidence matrix

| Claim | Public surface | Source symbol | Persisted state | Observation | Settlement | Evidence |
|---|---|---|---|---|---|---|
| Mastitis hazard 0.004/day at 2x, 0.008/day at 3x | Night | `livestock-tick.ts:1066` `(milkings === 3 ? 0.008 : 0.004) * beddingPressureMultiplier`; `dairy-operations.ts#mastitisRiskFromBedding`, `#mastitisRiskFromMissedMilking` | `mastitis`, `scc` | alerts | SCC uplift, yield | source-verified |
| Treatment + withdrawal | `treat`, health programme | `livestock-health.ts#recordTreatment`, `#withdrawalTicksRemaining`; `herd-health-programme.ts#runHealthDiagnostic`; `animal-care.ts` dairy mastitis treatment | `treatments[]`, per-animal stamps | withdrawal alert | sale/milk refusal | source-verified |
| `saleBlocked` reasons from persisted state | `milkAndBlock` | `dairy-operations.ts#milkAndBlock` (`WITHDRAWAL`/`TEMPERATURE`/`SCC`), `#milkGrade` | herd + tank | result | dump | source-verified |
| SCC premium/penalty/reject at settlement | `sell_product` | `calibrated-livestock.ts#sccPriceAdjustmentCentsPerCwt` (<=100k +40, 350-500k -75, >=750k reject) via `milkSettlementMultiplier` | lot quality | receipt | price | source-verified |
| Separate collection SCC block | `milkAndBlock` | `MILK_SCC_THRESHOLDS` (elevated 200k, mastitis 250k, limit 400k) | n/a | dump at >400k | milk lost | source-verified |
| HPAI order sets a 14-day milk hold that survives ticks | `report_disease`, sale | `livestock-reportable.ts#applyDairyHpaiMilkHold`, `#milkHoldStatus`; checked in `sellLivestockProduct`, `sellLivestock`, `collect` | `milkHoldUntilTick` | hold readout | milk and cow sale block | source-verified |
| Positive antibiotic screen rejects milk | sale | `milkSettlementMultiplier` reject; `ANTIBIOTIC_SCREEN_POSITIVE` | herd flag | rejection | no receivable | source-verified |
| HPAI quarantine clearable by vet | `call_vet` | `livestock/call-vet.ts#callVetLivestock` -> `clearHerdDisease` (no reportable guard) | disease removed | result | 8,000 c | source-verified |

## Trace

Each Night the milking schedule sets the mastitis draw; a case raises SCC through `mastitisSccUplift`, stale bedding multiplies the draw, and missed milkings add cases/SCC. SCC feeds `deriveMilkComponents` (fat/protein) and the collected lot. The sale path checks withdrawal, tank temperature and the 400k collection limit before it prices with the calibrated SCC bands. A reportable HPAI order stamps the 14-day milk hold separately from the disease record, so clearing the disease does not clear the hold.

## Findings

- **DC-02 (Medium):** two SCC authorities disagree. The collection gate dumps at
  >400k (`MILK_SCC_THRESHOLDS.limit`, `dairy-operations.ts#milkAndBlock`), while
  settlement prices with the calibrated bands (penalty only at 350-500k, reject at
  750k). A 450k lot is dumped at collection but would have been paid a penalty if
  sold; a 600k cow passes collection but would be rejected at settlement. Fix: make
  one table authoritative (import `CALIBRATED_DAIRY` into `milkAndBlock`).
  Positive regression: a 450k cow is treated the same at collection and settlement.
  Negative regression: a <=100k cow keeps the premium at both.
- **DC-05 (Medium):** mastitis-antibiotic withdrawal has three values:
  `TREATMENT_PRODUCT_RULES.mastitis-antibiotic.defaultWithdrawalTicks = 96`
  (24 days) in `treat`, `(milkDiscardMaxHours/24)*4 = 16` ticks (4 days) in
  `herd-health-programme.ts` and `animal-care.ts`, and the 72-96 h calibrated
  discard. The 96 is the *hour* value used as ticks. Fix: add a separate milk
  withdrawal (`milkDiscardHours`) beside the meat withdrawal and use it in every
  mastitis path. Positive: milk returns after 4 days and meat stays held.
  Negative: a non-mastitis antibiotic keeps its meat clock.
- **DC-08 (Medium):** a vet visit can clear a dairy HPAI order's quarantine (cow
  sale unblocks) while the milk hold remains. Fix: refuse to clear reportable
  orders (`high_path_ai`, `asf`, `prrs`) in `clearHerdDisease`. Positive: vet
  refusal keeps both blocks. Negative: a respiratory infection still clears.

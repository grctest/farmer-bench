# Stage 1 - Policy authority

Verdict: **fully functional** (source-verified).

APH, coverage and premium come from the persisted policy and the RMA catalog;
the filing and claim tools never accept a caller APH, coverage or guarantee.

## Evidence matrix

| Item | Value |
| --- | --- |
| Public tools | `enroll_crop_insurance` (not in this seam's focus), `report_crop_loss`, `claim_prevented_planting` |
| Registration | `src/farmbench/tools/registry/insurance.ts:334` (`report_crop_loss`), `:596` (`claim_prevented_planting`) |
| Availability | phase `M/A/E`; policy must exist, be current and cover the event day |
| Handler | `src/farmbench/tools/registry/insurance.ts` invoke at `:340` and `:602` |
| Engine authority | `insuranceGuaranteeCentsPerAcre` `src/farmbench/engine/insurance-engine.ts:245`; `aphYieldFromHistory` `:317` |
| Persisted state | `state.insurance.policies[]` (`InsurancePolicy.aph`, `coverageLevel`, `projectedPriceCents`, `harvestPriceCentsPerBu`) |
| Observation | notice `INSURANCE_CLAIM_FILED` / `INSURANCE_CLAIM_LATE` (`insurance.ts:559`) |
| Ledger/NAV | premium billing only (see stage 4); no policy authority in NAV |
| Evidence class | source-verified |

## Trace

1. `report_crop_loss` looks the policy up by id (`insurance.ts:342-353`); a
   missing policy returns `UNKNOWN_POLICY`.
2. Caller `documentsComplete`, `yearIndex`, `reportedDay` and a differing
   `lossDay` are pushed into `ignoredArgs` (`insurance.ts:403-421`); the year is
   always `state.clock.yearIndex` (`:386`).
3. Prevented planting derives the guarantee only from the policy:
   `insuranceGuaranteeCentsPerAcre(policy)` (`insurance.ts:677`), then the crop
   factor from the catalog (`:678`). Caller `guaranteeCentsPerAcre`/`factor` are
   reported as ignored (`:742-744`).
4. Acres are caller-sized but bounded by the filed acreage report and the
   policy's insured acres (`insurance.ts:654-676`).

No caller label can set APH, coverage or price.

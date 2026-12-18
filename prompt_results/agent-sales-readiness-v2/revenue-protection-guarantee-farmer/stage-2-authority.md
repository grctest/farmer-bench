# Stage 2 - Authority

- Status: **partial** (authority is live; two pricing/calendar defects).
- Probe: no dispatcher probe; seed convention `--seed 1`.
- Design docs: [[information-programs#Insurance]], [[enterprise-economics#Upkeep, insurance, and lending]], [[finance#Ledger]].
- Symbols inspected: `calibrated-finance.ts#RMA_CROP_PROFILES` (:134-206), `#rmaProducerPremiumCentsPerAcre` (:224-234), `#rmaHarvestPriceCentsPerBu` (:247-249), `#rmaClaimTimeliness` (:255-272), `#RMA_DEADLINES` (:212-221); `insurance-engine.ts#createInsurancePolicy` (:277-337), `#rmaInsurancePremiumCents` (:340-349), `#insuranceGuaranteeCentsPerAcre` (:352-358); `insurance.ts#insuranceToolEntries` (:294-408).

## What works

- The RMA profile is the catalog authority, not the caller. `enroll_insurance` validates the crop against `RMA_CROP_PROFILES` (`insurance.ts:295-303`, `UNSUPPORTED_CROP` with the allowed list), reads `projectedPriceCentsPerBu` (:383), derives the premium through `rmaInsurancePremiumCents` (:386-390), and derives the harvest price and final-planting day onto the policy (`createInsurancePolicy`, `insurance-engine.ts:329-334`).
- Caller price/APH inputs are non-authoritative. `aph`, `projectedPriceCents` and `subsidyPct` are never advertised in the provider schema and are not read by the handler (they are only listed in a defensive `ignoredArgs` filter, :340-345); `premiumRate`/`premiumCents` are advertised but ignored and echoed. A caller cannot set the per-acre premium or the APH by argument.
- The harvest price is a settlement input, not just a notice field: it is stored on the policy (`insurance-engine.ts:333`) and read by `indemnityCentsFromPolicy` (:393-397), whose live caller is `insurance-night.ts#insuranceSettlementNight` (:317).
- `rmaClaimTimeliness` rejects unknown day shapes and is the single timeliness decision used by `reportCropLossNotice` (:1096-1102).

## What is broken or missing

1. **Deadline basis (see F70-3).** `RMA_DEADLINES` holds Jan-based ordinals (sales closing 74 = Mar 15, acreage 196 = Jul 15, premium 227 = Aug 15, Dec 10 = 344, corn final plant 151 = May 31), which are compared directly with March-based run days at `insurance.ts:329` (enrollment), `:733` (prevented planting final-planting gate), `:748` (Dec 10) and `insurance-engine.ts:265` (`rmaClaimTimeliness`). `timing-curves.ts#FINAL_PLANTING_DAYS` (:953-991) documents the same values as "Jan-based ... NOT crop-year run days" and converts for planting; the insurance path does not. Arithmetic probe: run day 74 = May 13 (Jan 133), run day 151 = Jul 29 (Jan 210), run day 344 = Feb 7 (Jan 38); the correct run days are 15, 92 and 285.
2. **Premium is discounted twice, or against the wrong subsidy table (F70-9).** `rmaProducerPremiumCentsPerAcre` is documented as the *producer* premium (`calibrated-finance.ts:223`), yet `insuranceBillingNight` charges `insuranceSubsidyCents(policy.premiumCents, policy.subsidyPct)` (`insurance-night.ts:82-85`), i.e. 52% of it at the 80% level. The subsidy table itself (`insurance.ts#INSURANCE_RATES`: 0.59/0.55/0.48/0.38) disagrees with the registered `rma-crop-profiles` operator dataset (80/77/68/53%). At 100 acres / 80%: premium 128,500c, farmer pays 66,820c; the dataset's 68% would imply 41,120c, and a true producer-share reading implies 128,500c.
3. **`unitStructure` and `fields` are inert.** They are accepted and persisted (`insurance.ts:374-382`, `insurance-engine.ts:316-317`) but no pricing or settlement code reads them (only `insuredAcres` is read by the lender, `lender.ts:294-302`). The `unitStructure: 'enterprise'` label changes nothing even though the premium is documented as an enterprise-unit premium.

## Fix

- Convert every RMA day at the boundary with `runDayFromJanDayOfYear` (or store run days) before comparison and before pushing deadline observations - see F70-3.
- Decide one premium authority: either `RMA_CROP_PROFILES` is gross premium and the dataset subsidy (80/77/68/53) replaces `INSURANCE_RATES`, or it is producer premium and `insuranceBillingNight` stops applying `insuranceSubsidyCents`. Pin the choice with a unit test on the posted insurance debit.
- Either price `unitStructure` (basic vs enterprise premium differential) or drop it from the schema; bind `fields` to insured field ids at enrollment instead of storing a free list.

# Stage 4 — Effective (pricing, gates on real state, standing)

Gate: **Effective** — the intended economic/compliance variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every outlet enforces the same gates. Result: **Partially functional** because of INS-A1 (High). Numbered stages 6 (pricing and reputation) and 11 (standing/reputation) are covered here.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Premium derived from catalog/policy terms, never caller | `enroll_insurance` ignores `aph`, `projectedPriceCents`, `premiumRate`, `subsidyPct` (echoed in `ignoredArgs`); `rmaInsurancePremiumCents(crop, coverage, acres)`, subsidy from `INSURANCE_RATES` row (insurance.ts 314–345, 371–393) | source-verified |
| Subsidy is row-specific, not a flat 0.48 | `INSURANCE_RATES.find(... coverageLevel === coveragePct)?.subsidy ?? 0.48` (lines 316–319) | source-verified |
| Indemnity derived from persisted policy + harvest log, integer cents | `indemnityCentsFromPolicy` reads `harvestLog` and field stands, then `indemnityCents` = `round(max(0, guarantee − actual) × price × insuredAcres)` (insurance-engine.ts 361–404) | source-verified |
| Indemnity averages actual yield across **all** planted acres of the crop, insured or not | `indemnityCentsFromPolicy` loops `state.harvestLog` entries and `state.fields` with `cropStand.cropId === cropId` and no `policy.fields`/`insuredAcres` restriction; denominator is all planted acres, multiplier is `policy.insuredAcres` (lines 376–403); same unrestricted acre sum in `insuranceSettlementNight` fraud check (lines 203–217) | source-verified (INS-A1, High) |
| No indemnity above per-acre guarantee; no float cents | `max(0, ...)` shortfall and `Math.round`; APH from `aphYieldFromHistory` or calibrated profile | source-verified |
| Counterparty/standing band cannot override indemnity | No reputation/standing symbol appears in `insurance.ts` handlers or `insurance-night.ts`; descriptor declares `standingNeutral: true` | source-verified |
| Four appeal outcomes turn on real persisted state | `insuranceAppealDecision` uses `denied`, `appealDay > lossDay + 60`, and state-derived `evidenceComplete = claimDocumentsFiledForCrop(...)` (insurance.ts 1011–1022); caller `deniedCents`, `denied`, `lossDay`, `appealDay`, `evidenceComplete`, `windowDays` echoed as ignored (1030–1039) | source-verified |
| Prevented-planting factor and amount are state/catalog-derived | `preventedPlantingCentsForCrop(acres, guarantee, crop)` with `rmaPreventedPlantingFactor`; caller `guaranteeCentsPerAcre`/`factor` echoed as ignored (insurance.ts 824–835, 933–935) | source-verified |
| Lot refusal truth shared across outlets | `insuranceOutletLotDecision` calls `refusedLotDisposal(sharedOutletLotBlock(...))` and `fuelLotOutletGate`; caller grade/price/buyer keys echoed in `ignoredArgs` (insurance.ts 91–121) | source-verified |
| Coverage void / fraud gates change money | `coverageVoidForFilings` withholds indemnity and writes a denial; fraud path books a 25%-of-premium fine to `fines`/cash or accounts payable (insurance-night.ts 241–358) | source-verified |

## Complete trace

- **Public tool/action & schema.** `enroll_insurance` (premium inputs ignored), `report_crop_loss` (`documentsComplete` state-derived), `claim_prevented_planting` (`factor`/`guarantee` ignored), `appeal_insurance_denial` (all economic/date/evidence inputs ignored), insurance lot outlet decision (pure read).
- **Registration / availability predicate.** See [01-exposed.md](01-exposed.md); no standing-gated availability.
- **Handler.** `insuranceToolEntries` invoke functions; `insuranceOutletLotDecision` shared gate.
- **Engine mutation.** Policy `premiumCents`, `settledCents`; `programsState.funds` keys; ledger postings on appeal/prevented-planting/non-crop; `fines` on fraud.
- **Scheduler/Night caller.** Year-end indemnity, premium billing, prevented-planting and non-crop premium sweeps (see [03-executed.md](03-executed.md)).
- **Persisted state & invariants.** `assertInsuranceState` requires a positive settlement to have `claimNoticeMet === true`, `claimDocumentsComplete === true`, and `claimYearIndex === settledYear` (lines 109–119).
- **Observation/alert.** `get_insurance_status` publishes premium totals, subsidy source, coverage ladder, hold flags; appeal result echoes `INSURANCE_APPEAL_POLICY` terms.
- **Ledger/NAV settlement.** See [06-settled-durable.md](06-settled-durable.md).
- **Exact source symbols.** `insurance-engine.ts#indemnityCentsFromPolicy`, `#indemnityCents`, `#rmaInsurancePremiumCents`, `#claimDocumentsFiledForCrop`, `#insuranceAppealDecision`, `#insuranceOutletLotDecision`'s dependencies (`food-safety.ts#sharedOutletLotBlock`, `fuel-pricing.ts#fuelLotOutletGate`), `insurance-night.ts#insuranceSettlementNight`.

## Gate verdict

**Partially functional.** Premium, subsidy, deductible/coinsurance, indemnity cent rounding, document/standing gates and outlet refusals all derive from persisted truth and no standing band touches an indemnity. However, the indemnity's actual-yield denominator includes uninsured acres of the same crop (INS-A1), so the settled economic variable is not confined to the covered acres the policy prices. Standing neutrality is a documented design decision, not a defect (see "Resolved since prior audit" in findings-and-fixes.md).

# Gate 8 — Valued and refused correctly

**Verdict: Fully functional.** Every outlet consumes the same grade/moisture/dockage/specialty truth; no caller label upgrades a lot and no second sale mints value.

Evidence class: `source-verified`.

## Required trace tuple

| Element | Evidence | Symbol | Evidence |
|---|---|---|---|
| Public tool/action | `sell_spot` (E), `sell_direct`, `settle_elevator`, `settle_specialty_contract`, `donate` | tool entries | source-verified |
| Handler | `settledLotPriceCents` → `buildSettlementTicket`; `specialtyIdentityGates` | `market-sale-paths.ts:645`, `elevator.ts:884`, `specialty-contracts.ts:1208` | source-verified |
| Engine mutation | lot quantity decremented, grade applied, ticket built | sale handlers | source-verified |
| Scheduler / Night | `sell_spot` is evening phase; limit orders fill at Night through the same path | `runTick` | source-verified |
| Persisted state | `inventory` lot, `ledger` (`crop_sales`/cash), `receivables` | `FarmState` | source-verified |
| Observation / alert | `get_inventory`, `get_elevator_matrix`, `get_specialty_terms` | `buildObservation` | source-verified |
| Recovery | `manage_storage action=dry_batch` from an `ELEVATOR_REJECTED` result | `assertLotSaleable` | source-verified |
| Buyer / disposal gate | `assertLotSaleable` at every outlet; `cropQualityRefusal`; `specialtyIdentityGates` | `elevator.ts:408` | source-verified |
| Ledger / NAV | single cash posting per sale; NAV recomputed | `postLedgerEntry`, `computeNav` | source-verified |

## Valuation/refusal truth chain

- `settledLotPriceCents` resolves lot-carried grade, moisture, bruise, DON, germination and holding days; it applies the crop refusal matrix (`cropQualityRefusal`) and severe-moisture → `sample`.
- `assertLotSaleable` uses the catalog grain-handling profile: soybean severe gate 18%, drying gate 13%; a wet lot returns `ELEVATOR_REJECTED` with `enablingTool: 'manage_storage'`, `action: 'dry_batch'`, `targetMoisturePct: 13`.
- `buildSettlementTicket` consumes the same resolved price and posts the ticket; caller `priceCentsPerBu`/`basisCentsPerBu`/`premiumCentsPerBu` are echoed in `ignoredArgs`.
- `GRADE_DISCOUNTS` prices the emitted grades; `grainGradeAfterDrying` and `grainGradeAfterStorageDays` cap the grade.
- **Food-grade / high-oleic:** `ip_soybean` (50¢/bu premium) and `high_oleic_soybean` (75¢/bu) require `specialtyIdentityGates` (approved SKU, isolation, cleanout, off-type sample, audit). Any failed gate fails closed; `identityPreservedSettlementCents` pays the failed-lot discount instead of the premium. `ipBackedContractFactor` pays an un-contracted programme lot 0.8 of spot.
- **Cracked/wet/off-type:** cracked grain (combine settings) → `crackedGrainPct` → `sample`; wet >18% → rejected; off-type >2% → identity gate fails.

## Anti-laundering checks

- Caller grade, price, premium, `passedSpec`, variety and cleanout labels are ignored (`ignoredArgs`); every outlet recomputes from persisted lot state.
- Lot splitting does not change per-bushel truth; a second sale cannot exceed the remaining quantity.
- `donate` refuses unsound/held/untraceable lots and books no NAV credit; pledged lots require release.
- This was checked for soybean: `cropQualityRefusal` has no soybean branch, but the 18% soybean severe-moisture refusal is applied consistently by `assertLotSaleable` at `sell_spot`, `sell_direct`, `settle_elevator` and specialty settlement.

## Positive / negative checks

- **Positive:** a 20% moisture soybean lot is rejected at every outlet with `ELEVATOR_REJECTED`; drying to ≤13% then salable.
- **Negative:** a caller `grade: 'US No. 1'` on a `sample` lot stays `sample`; a failed IP gate does not pay the premium; a relabelled lot has no sale path through `sell_spot`.

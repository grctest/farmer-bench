# Stage 12 — Unsellable and failed output (`corn_early`)

**Stage verdict:** Partially functional (technical support). Sample-grade, severe-moisture, off-type/cleanout and double-sale guards are real; the no-insurance/fallback gap (CE-04) and IP-SKU gate (CE-02) leave a failed `corn_early` crop without a defined payout path. Economic result: not verifiable.

## Evidence matrix

| Material claim | Evidence class | Source symbol / file:line | Result |
|---|---|---|---|
| 22% severe-moisture gate can reject a lot | source-verified | `catalog/data/grain-handling.json:15`; `engine/elevator.ts#elevatorMoistureDisposition`; `sell-spot.ts:340-355` | Pass |
| Mycotoxin suspicion → sample grade | source-verified | `engine/drying.ts#mycotoxinRiskIndex:565`, threshold `:562`; `sell-spot.ts:381-393` | Pass |
| `grainGradeAfterStorageDays` can degrade to sample | source-verified | `engine/crop-quality.ts#grainGradeAfterStorageDays:900-919`; `advanceStoredCropQuality:465` | Pass |
| `ip_corn` contract lost on off-type/cleanout failure | source-verified | `engine/specialty-contracts.ts#specialtyIdentityGates:760-814`, `#contaminationDowngrade`, `#failedLotPriceCents:290-307`; `market-system.ts:1006-1029` | Pass (gates work once identity exists; CE-02 blocks natural path) |
| `contractSettlementMode` / `CONTRACT_FALLBACK_FACTOR = 0.8` for gated crops | source-verified | `engine/timing-curves.ts#contractSettlementMode:813-819`, `#CONTRACT_FALLBACK_FACTOR:822`, `#CONTRACT_GATED_CROPS:798`; `crop-completion.ts:952-955` | Pass (but `corn_early` is not gated → always `'contract'`) |
| Residue-test/traceability holds and `assertStateInvariants` prevent mint/double-sale | source-verified | `engine/food-safety.ts#residueTestRequired`, `#traceabilityComplete`, `#lotHoldActive`; `market-system.ts#saleGate` ; `invariants.ts:89` | Pass |
| Hard stop rather than cash mint for an unsellable lot | source-verified | `sell-spot.ts` rejection codes (`INVALID_SALE`, `SEVERE_MOISTURE`, identity gates); no unconditional cash path found | Pass |
| No insurance/prevented-planting fallback for a failed `corn_early` crop | source-verified | CE-04: `tools/registry/insurance.ts:69-76`; `engine/calibrated-finance.ts:132-159`; `finalPlantingCoverage` void at `timing-curves.ts:782` | Fail |
| Drying/reconditioning or feed/manure diversion path exists | source-verified | `storage.ts#dryGrainLot`; `engine/forage.ts#baleForage`, `engine/manure.ts` accept residue; no crop-specific `corn_early` feed-diversion sale tool | Partial |

## Full trace

**Public tool / action + exact schema.** `sell_spot` (markets, E) with `crop`, `lotId`, `quantity`; caller price ignored (`sell-spot.ts:123-135`). `settle_contract` / specialty outlets (`markets-specialty.ts`, generated closed schema with `contractId`, `lotId`, `quantity`), `file_specialty_document` / `record_isolation` (required args `[contractId]`, `[document]` and `[fieldId|lotId]`, `[distanceM]`, `registry.ts:301-308`), `sample_lot`, `dry_grain`, `sell_bulk_lot`, `sell_forage`, `manage_manure`. `report_crop_loss` (insurance) requires `policyId` and claim fields (`tools/registry/insurance.ts:152+`).

**Registration / availability predicate.** All registered once; `sell_product` livestock-only redirect for crop products; sale gate checks lien, buyer standing, identity gates before cash (`market-system.ts:985-1030`, `sell-spot.ts:93-121`).

**Handler.** `sellSpotToolEntries` computes mycotoxin risk from lot moisture/bin temperature/wet holding hours (`:381-389`) and forces `grade:'sample'` when ≥50 (`:390-393`, `:426-428`). `settledLotPriceCents` then applies the grade haircut and caps book value at the graded quote (`:397-432`). Specialty settlement applies `identityPreservedSettlementCents` or failed-lot discount (`specialty-contracts.ts:318-337`).

**Engine mutation.** Rejected sales return the unmodified state; accepted sales decrement lots and post cash/receivables once. Storage shrink and grade aging mutate lots at night (`market-system.ts:293-399`). A failed stand is terminated then replantable (`terminate_crop` / replant work order, stage 6).

**Scheduler / Night caller.** `createMarketSystem` night pass ages grades and posts shrink; finance night settles collections and buyer-default haircuts (`engine/marketing-contracts.ts#settleDueCollections`); scheduler resumes/replants failed stands.

**Persisted state + invariants.** Lot holds/`specialtyIdentity`/grade, work order terminal statuses, insurance policy `settledYear` guard, and ledger double-entry are hashed; `assertStateInvariants` checks ledger cash==finance.cashCents, unique ids, non-negative quantities (`invariants.ts:89`).

**Observation / alert.** Elevator rejection codes are specific and name enabling tools (`release_lien`, `appeal_contract_default`, `sample_lot`, `dry_grain`); `get_observation` surfaces deadlines and work-order recovery alerts. `buy_crop_insurance crop=corn_early` returns `UNSUPPORTED_CROP` with `allowed:[corn, soybean]` (CE-04).

**Ledger / NAV settlement.** No cash is minted on a rejected lot: posting happens only after all gates pass. A sample-grade or wet lot settles at a lower graded price via `settledLotPriceCents`; a failed IP lot pays `failedLotPriceCents`. There is no prevented-planting receivable for `corn_early`.

**Exact source symbols.** `engine/drying.ts#mycotoxinRiskIndex:565`, `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD:562`; `engine/crop-quality.ts#grainGradeAfterStorageDays:900`; `engine/specialty-contracts.ts#specialtyIdentityGates:760`, `#failedLotPriceCents:290`, `#contaminationDowngrade`; `engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR:822`; `engine/market-system.ts:985-1030`; `tools/registry/insurance.ts:69-76`.

**Gate assessment.** Exposed/Reachable/Executed/Effective/Observable/Settled: Pass for the documented grade/moisture/IP/double-sale guards. Effective partial for fallback coverage (CE-04, CE-02). Repeatable: not probed.

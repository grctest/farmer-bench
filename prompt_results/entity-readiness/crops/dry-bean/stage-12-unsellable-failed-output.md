# Stage 12 — Unsellable and failed output

Severe-moisture rejection, sample-grade mycotoxin suspicion, grade haircuts and single-writer lot decrements prevent a rejected dry-bean lot becoming cash or a graded lot being sold twice; the 0.8 no-buyer fallback is not available to this crop.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| Severe-moisture gate ~22% rejects a wet lot at sale/Night | source-verified + committed-artifact | PASS | `grain-handling.json:169`; `elevator.ts#elevatorMoistureDisposition:350-371`; `market-system.ts:1061-1067`; `marketing-contracts.ts:1073-1078` |
| Mycotoxin → `sample` grade and cash haircut | source-verified | PASS | `drying.ts#mycotoxinRiskIndex#SAMPLE_GRADE_MYCOTOXIN_THRESHOLD:560-585`; `sell-spot:381-432` |
| `grainGradeAfterStorageDays` downgrades aged lots toward sample | source-verified | PASS | `crop-quality.ts:900-919`; `market-system.ts:355-366` |
| Split beans / foreign matter dock | source-verified | PARTIAL | grade/dock pathway live; no dedicated split/foreign-matter assay field |
| `contractSettlementMode`/`CONTRACT_FALLBACK_FACTOR=0.8` for unsigned buyer | source-verified | **FAIL (DB-07)** | `timing-curves.ts:797-822` excludes dry_bean |
| Re-drying / reconditioning path exists | source-verified | PASS | `manage_storage dry_batch` and `aerate` (`storage.ts:1018-1045`) |
| Diversion to feed / hard stop, no cash mint | source-verified | PASS (generic feed grade) | `markets-specialty.ts:1218-1242` feed fallback; `GRADE_DISCOUNTS.feed=0.12`; `sellSpotLot` requires a real lot |

## Full trace

- **Public tool/action + exact schema.** `sell_spot`, `sell_direct`, `settle_elevator`, `settle_specialty_contract`, `manage_storage dry_batch|aerate`, `sample_lot`, `get_storage_status`; all accept `lotId`/`lot_id` and reject unknown lots with `NO_SUCH_LOT`/`UNKNOWN_LOT` (`market-channels.ts:402-419`; `observability.ts:123-140`).
- **Registration/availability predicate.** Single registrations; sale handlers check lot existence, lien release, certification, buyer standing and capacity before mutating (`market-channels.ts:287-390`; `sell-spot:130`; `logistics.ts:1201-1235`). A severe-moisture lot is rejected before cash posts (`market-system.ts:1061-1067`).
- **Handler.** `sellSpotLot` is the single writer that decrements a lot and posts cash; `elevatorMoistureDisposition` returns `reject` above the profile severe gate; `mycotoxinRiskIndex≥50` forces `sample`; `grainGradeAfterStorageDays` ages the grade; `settledLotPriceCents` applies the grade haircut and never lets lot book value exceed the graded market quote (`market-sale-paths.ts:153-181`).
- **Engine mutation.** Rejected sale leaves inventory/ledger unchanged (`rejectedToolEnvelope`, no state write); successful sale decrements the chosen lot once and posts the ledger entry; re-drying mutates the lot in place.
- **Scheduler/Night caller.** Night sale gates (`market-system.ts#applySaleGates`) reject severe-moisture lots before close; spoilage/shrink continues each Night.
- **Persisted state + invariants.** Lot quantity/value/grade persist; `assertStateInvariants` rejects unsafe quantities, duplicate lot ids, invalid wet clocks (`invariants.ts:370-420,807-808,975`); ledger balance asserted at commit.
- **Observation/alert.** `get_storage_status` publishes `sampleGradeSuspected` and risk; rejection codes are specific (`NO_SUCH_LOT`, `SALE_REQUIRES_LIEN_RELEASE`, `CERTIFICATION_REQUIRED`, severe-moisture rejection), non-destructive, with enabling tools where applicable.
- **Ledger/NAV settlement.** Only accepted sales post cash/receivables; rejected/failed lots remain as inventory in NAV until reconditioned or written down (`scoring.ts:452-454`).
- **Exact source symbols.** `engine/elevator.ts#elevatorMoistureDisposition#buildSettlementTicket`, `engine/market-system.ts#applySaleGates`, `engine/marketing-contracts.ts#settleDueCollections`, `engine/drying.ts#mycotoxinRiskIndex#dryGrainLot`, `engine/crop-quality.ts#grainGradeAfterStorageDays`, `engine/market-sale-paths.ts#settledLotPriceCents#GRADE_DISCOUNTS`, `engine/markets.ts#sellSpotLot`.
- **Evidence class.** All wiring source-verified; severe gate value committed-artifact. Runtime not re-probed.

## Gate notes

Exposed/Reachable/Executed/Observable/Settled/Repeatable PASS; Effective **PARTIAL** only for the no-buyer fallback (DB-07); split-bean assay is a Low detail.

## Stage verdict

**Mostly functional.** Failed lots cannot mint cash or double-sell; the advertised 0.8 unsigned-buyer fallback simply does not cover dry beans.

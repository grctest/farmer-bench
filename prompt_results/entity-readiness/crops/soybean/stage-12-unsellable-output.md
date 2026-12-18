# Stage 12 - Unsellable and failed output

Config record: seed `1`, ruleset `standard` (realism spatial defaults), opening scenario
`standard` 40-acre F-001, horizon 365 days. No runtime probe authorized - runtime paths are
**not re-probed**.

## Design intent (lat.md)

`lat.md/crop-operations.md#Quality grading` and `lat.md/marketing-channels.md#Specialty
contracts` make refusals explicit: a refused lot pays zero and clears only through a posted
disposal, and a specialty premium is an AND gate of evidence.

## Trace

| Failure | Detail | Exact source symbol | Evidence |
|---|---|---|---|
| Severe moisture | >18% soybean rejected at the elevator/spot/direct/specialty | `src/farmbench/engine/elevator.ts#assertLotSaleable`, `#elevatorMoistureDisposition` | source-verified |
| Sample grade | DON >= 50 risk or storage mycotoxin index >= 50 caps to sample at spot/elevator/direct | `drying.ts#effectiveGradeForLot`, `#mycotoxinRiskIndex`, `#SAMPLE_GRADE_MYCOTOXIN_THRESHOLD`; `src/farmbench/engine/crop-quality.ts#settlementGradeCapForLot` | source-verified |
| Specialty identity failure | `IDENTITY_GATES_FAILED` with failed gates and `sample_lot` enabling tool | `src/farmbench/tools/registry/markets-specialty.ts#settle_specialty_contract`; `src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates`, `#specialtyIdentityFailures` | source-verified |
| Contamination downgrade | `_downgraded` grade falls to the default 5% haircut | `#contaminationDowngrade`; `src/farmbench/engine/market-sale-paths.ts#DEFAULT_GRADE_DISCOUNT` | source-verified |
| Elevator rejection | Explicit code and fields, state untouched | `elevator.ts#assertLotSaleable` | source-verified |
| Contract fallback | `CONTRACT_FALLBACK_FACTOR` 0.8 for contract-discounted crops; soybean is not in that set, and an IP-labelled soybean lot without a market contract takes 0.8 via `ipBackedContractFactor` | `src/farmbench/engine/timing-curves.ts#contractSettlementMode`, `#CONTRACT_FALLBACK_FACTOR`, `#IP_BACKED_SOYBEAN_PROGRAMMES`, `#ipBackedContractFactor` | source-verified |
| Drying / reconditioning | `dry_batch` and aeration recondition a wet lot; grade regrade after drying | `src/farmbench/tools/registry/storage.ts`; `src/farmbench/engine/crop-quality.ts#grainGradeAfterDrying` | source-verified |
| Disposal instead of cash mint | Zero payable, once-keyed posted cost, lot removed | `src/farmbench/engine/food-safety.ts#refusedLotDisposal`, `#disposeRefusedLot`; exposed through forced-sale/donation/processing outlets | source-verified |
| Residue/traceability holds | Lot hold/quarantine gate reads persisted state; caller override keys ignored | `food-safety.ts#lotGradeHoldQuarantineBlock`, `#ignoredLotOutletArgs` | source-verified |
| Invariants | Duplicate lot ids, wet clocks, ledger balance, harvest summary reconcile | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified |
| Specialty label cannot be forged | Caller `contractKind` with no persisted identity is refused; caller `passedSpec`/premium/gates are ignored | `markets-specialty.ts` (ignored args), `specialty-contracts.ts#specialtyIdentityGates` | source-verified |

## Evidence matrix

| Gate | Result |
|---|---|
| Rejected lot cannot become cash | Yes in spot/elevator/direct - refusal returns zero payable with a disposal; specialty grade can be weaker (SOY-02) |
| Graded lot cannot be sold twice | Lot quantity is consumed; settlement marks contract `settledLotIds`; `ALREADY_SETTLED` refusal |
| Specialty gates cannot be bypassed by a label | Yes for identity labels; the oil-quality threshold does not exist at all (SOY-06) |

## Findings

- **SOY-02 (High)** - the specialty outlet can pay a premium on a lot the storage-mycotoxin gate would sample elsewhere.
- **SOY-05 (Medium)** - the 0.8 IP fallback is keyed to forward contracts and a post-harvest field label.

## Verdict

Supported with gaps. Failures are refused explicitly and cleared through a priced disposal
rather than minted into cash; the specialty channel is the weak outlet.

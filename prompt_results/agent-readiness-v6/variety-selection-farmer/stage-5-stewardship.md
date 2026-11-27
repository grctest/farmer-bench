# Stage 5: Stewardship

## Verdict

**Partially functional.** Refuge, cleanout, audit and seed-SKU gates are live in ordering/planting/market-specialty paths; actual planted refuge evidence is required rather than caller attestation.

## Public surface and trace

- **Public tool / action:** order_input refuge checks; plant_field seedLotId gate; file_specialty_document, record_isolation, relicense_seed
- **Exact schema / aliases:** Specialty document aliases; refuge acres/total; approvedSkuId.
- **Registration & availability predicate:** inputsToolEntries, marketsSpecialtyToolEntries (tools/registry/markets-specialty.ts).
- **Handler:** seedOrderRefugeCheck (input-market.ts:310), seedSkuGateMet (specialty-contracts.ts:592), relicenseSeedLot (input-market.ts).
- **Engine mutation:** Stewardship markers on seed lots/specialty chains.
- **Scheduler / Night caller:** stewardshipAudit consumed at order and market paths.
- **Persisted state & invariants:** programsState applications, seedLot specialtyIdentity.
- **Observation / alert:** Cleanout/refuge shortfall notices.
- **Ledger / NAV settlement:** Fine via stewardshipAudit(true) (inputs.ts:532).

## Gate matrix

| Gate | Status / evidence |
| --- | --- |
| Exposed | Multiple registries (source-verified). |
| Reachable | Specialty program prerequisites (source-verified). |
| Executed | Handlers live (source-verified). |
| Effective | Gates refuse non-compliant chains (source-verified). |
| Observable | Audit results (source-verified). |
| Settled | Fine posted (source-verified). |
| Repeatable | No probe. |

## Evidence matrix

| Claim | Evidence class | Exact source symbol |
| --- | --- | --- |
| REFUGE_REQUIRED_PCT 0.2 | source-verified | specialty-contracts.ts:375 |
| seedSkuGateMet/stewardshipAudit live at chain evaluation | source-verified | specialty-contracts.ts:1144, :1172 |
| Saved-trait seed audit fine path | source-verified | tools/registry/inputs.ts:532 |

## Notes

No additional stage-specific notes.

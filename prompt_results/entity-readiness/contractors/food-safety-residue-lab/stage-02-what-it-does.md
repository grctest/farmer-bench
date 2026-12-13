# Stage 2 - What it actually does versus what it only records

Verdict: **Functional.** A test changes real sale eligibility and can post a fine; it is not just a record.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Result is computed from persisted treatment and lineage state | `registry/food-safety-residue-lab.ts:103-135` (`matchingWithdrawalActive`, `traceabilityComplete`) | source-verified |
| Result is persisted on the lot | `food-safety.ts#withPersistedResidueResults:355-373` | source-verified |
| Sale gate consumes the persisted result | `food-safety.ts#lotConsumptionBlock:882-904` | source-verified |
| Every shared outlet reads the same gate | `#sharedOutletLotBlock:955-977`; `livestock-sale-gate.ts:202` uses `residueTestAcrossLots` | source-verified |
| Fee posts through the ledger | `food-safety-residue-lab.ts:145-167` | source-verified |
| Positive screen records a violation | `:168-179` (`recordViolation`) | source-verified |
| Fine posts only when cash covers it | `:180-201` (LAB-02) | source-verified |
| Apiary honey sale blocked from live apiary state | `food-safety.ts#apiarySaleBlocked:1008-1023` | source-verified |

## Trace

`run_residue_test` -> withdrawal/lineage -> `residueTestOutcome` -> persist on lot -> fee -> violation/fine -> later sale -> `lotConsumptionBlock` -> refusal.

## Notes

- The result is authoritative downstream: a failed screen blocks the lot at every outlet.
- The fine posting is the weak link (LAB-02).

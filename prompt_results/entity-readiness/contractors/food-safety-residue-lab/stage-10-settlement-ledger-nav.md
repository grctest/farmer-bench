# Stage 10 - Settlement, ledger and NAV

Verdict: **Partially functional.** The fee posts once and cash follows the ledger, but a failed lot keeps its full inventory value with no disposal path, and the fine may be unposted.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Fee posts through `postLedgerEntry` | `food-safety-residue-lab.ts:147-159` (professional_fees debit / cash credit) | source-verified |
| Cash recomputed from the ledger | `:160-167` | source-verified |
| Fine posts through the ledger when cash allows | `:180-201` | source-verified |
| Fine marker prevents a second fine | `:172-175`, `:212-226` | source-verified |
| Fee is once per lot | persisted result short-circuits (`:109-127`) | source-verified |
| Failed lot remains in inventory at book value | no disposal (LAB-03); `scoreFarmRun` values inventory | source-verified |
| No receivable is created for a blocked lot | only cash and income entries are posted | source-verified |
| State persists across ticks and years | lot field and marker are ordinary state | source-verified |

## Trace

Test -> fee ledger -> cash; positive -> violation (+ fine ledger); blocked lot -> inventory unchanged -> NAV includes it.

## Notes

- LAB-02 and LAB-03 are the settlement gaps: one penalty can vanish; one asset stays overvalued.

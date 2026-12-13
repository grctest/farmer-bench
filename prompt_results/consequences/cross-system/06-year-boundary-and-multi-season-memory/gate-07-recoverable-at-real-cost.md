# Gate 07 — Recoverable at real cost

Cleanup, ripping, pruning, repayment, treatment and disposal are priced once; history remains.

## Trace tuple

- **Public tool/action and schema**: tillage/ripping work orders, block pruning, `repay_loan`/pay obligations, `husbandry_task` (vet), disposal tools.
- **Registration / availability predicate**: [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]].
- **Handler**: field/perennial/finance/animal handlers.
- **Engine mutation**: bounded relief or payment.
- **Scheduler/Night caller**: n/a for the paid action.
- **Persisted state**: `compaction`/`deepCompaction` after tillage, block care stamps, ledger/obligations, treatment records.
- **Observation/alert**: recovery notice.
- **Recovery action**: the tool.
- **Buyer/disposal gate**: n/a.
- **Ledger/NAV settlement**: [[src/farmbench/engine/ledger.ts#postLedgerEntry]].
- **Exact source symbols**: [[src/farmbench/engine/soil-grading.ts#deepCompactionCarryover]], [[src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality]].
- **Evidence class**: source-verified.

## Assessment

- Tillage applies bounded compaction relief and costs fuel/labour; it does not erase history (yield history and field history remain).
- Pruning and block care cost labour and reduce care debt without resetting age or yield history.
- Repayment reduces the payable through the ledger once; the credit marker persists.
- Treatment keeps withdrawal history.

No free-carry-erasure path was found. No duplicate-charge path was found in the audited postings.

**Result: PASS.**

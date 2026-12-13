# Gate 07 — Recoverable at real cost

Treatment, diagnostic, isolation, disposal and depopulation are priced once and bounded; history remains.

## Trace tuple

- **Public tool/action and schema**: `husbandry_task` (vet), `issue_vet_script`, diagnostics, `process_livestock`/depopulation, disposal tools, `collect_waste`.
- **Registration / availability predicate**: [[src/farmbench/tools/registry.ts#TOOL_REGISTRY]].
- **Handler**: registry handlers.
- **Engine mutation**: `TreatmentRecord`, health gain, head removal, waste duty.
- **Scheduler/Night caller**: withdrawal decay in `livestock`.
- **Persisted state**: `HerdState.treatments`, `antibioticScreenPositive`, herd head, waste state.
- **Observation/alert**: recovery notice.
- **Recovery action**: the tool.
- **Buyer/disposal gate**: n/a.
- **Ledger/NAV settlement**: [[src/farmbench/engine/ledger.ts#postLedgerEntry]] once-keyed; [[src/farmbench/engine/waste-system.ts#chargeWasteDuty]].
- **Exact source symbols**: [[src/farmbench/engine/livestock-health.ts#recordTreatment]], [[src/farmbench/engine/waste-system.ts#chargeWasteDuty]].
- **Evidence class**: source-verified.

## Assessment

- Treatment is paid, records withdrawal, and keeps history after health recovery; the antibiotic screen clears only on a recorded compliant result (`registry-livestock.ts:3077-3080`).
- Depopulation/processing removes head and posts settlement once; disposal duty is charged through the waste inspection with per-day stamps.
- A failed residue test posts its fine once through the lot's persisted result.

The exactly-once care caveat from audit 02 applies to vet chores but does not create free biosecurity recovery.

**Result: PASS.**

# Stage 6 — Depopulation (biosecurity)

**Stage verdict:** Fully functional.

**Scope:** `manage_livestock depopulate`/`depopulation`/`depopulation_order` with `head`/`headCount` and `reason`; `depopulationPlan` authorization, remaining-head/value removal, `DEPOPULATION_INDEMNITY_RATE`, cash/government-payment posting, caller-rate rejection, notices and disposal obligations.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries`, `src/farmbench/tools/livestock/registry-livestock-followups.ts` (`depopulateFollowup`) | source-verified | M/A/E. |
| Provider schema / aliases | `src/farmbench/tools/input-schema-fallbacks.ts` (`head`, `headCount`, `reason`, `indemnityRate`) | source-verified | Keys exposed. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Routes to depopulate followup. |
| Handler | `src/farmbench/tools/livestock/registry-livestock-followups.ts` (454–477) | source-verified | Passes engine indemnity rate; ignores caller rate. |
| Engine mutation | `src/farmbench/engine/livestock-reportable.ts#depopulationPlan` (180–223), `#DEPOPULATION_INDEMNITY_RATE` (48) | source-verified | `indemnityCents = valueRemoved × 0.5`. |
| Scheduler / Night caller | `src/farmbench/engine/finance-system.ts#createFinanceSystem` | source-verified | Government payment settles. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified | Head/value bounded. |
| Observation | `src/farmbench/engine/observe-alerts.ts` | source-verified | Notice ids deduplicated. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | Balanced indemnity posting once. |

## Positive path

`depopulateFollowup` passes `indemnityRate: DEPOPULATION_INDEMNITY_RATE` (0.5) and lists any caller `indemnityRate` under `ignoredArgs` (followups.ts:473–477); `depopulationPlan` removes head/value and computes indemnity from value removed, posting once with deduplicated notice ids.

## Negative / guard path

Caller-supplied indemnity rate or severity cannot improve settlement; repeated same-day reports/depopulations do not crash on duplicate notice ids. No stage-specific defect source-verified.

## Findings

None.

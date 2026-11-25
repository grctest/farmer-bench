# Stage 5 — Health and breeding (chicken)

**Stage verdict:** Partially functional.

**Scope:** `manage_livestock treat/call_vet/report_disease/standstill_status`, `husbandry_task vaccinate/deworm`, `schedule_health_programme`/`run_herd_diagnostic`, species-relevant `fec_test`/`drench`/`fly_control`/`housing_check`/`programme_status`; withdrawal, quarantine, standstill, movement certificates and recovery at every sale outlet.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/herd-health.ts#herdHealthToolEntries`, `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#manageLivestockHusbandry` | source-verified | Program tools livestock-gated in `availableToolsForState`. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts:479-511` (`LIVESTOCK_ONLY_TOOLS`) | source-verified | Dairy/beef-specific tools hidden without livestock domain. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Phase/round gate applies. |
| Handler | `src/farmbench/tools/livestock/registry-livestock-parasites.ts#handleParasiteActions` | source-verified | Drench path present. |
| Engine mutation | `src/farmbench/engine/herd-health-programme.ts#runHealthDiagnostic`, `src/farmbench/engine/dairy-operations.ts` (withdrawal) | source-verified | Diagnostic state and treatment stamps persist. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` | source-verified | Reproduction/diagnostic passes run at Night. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-livestock.ts#assertPoultryState` | source-verified | Treatment records bounded. |
| Observation | `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` | source-verified | Named enabling tools on many alerts. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | Vet/parasite costs post to cash. |

## Positive path

Treat, vaccinate and health-programme actions write treatment stamps and post balanced vet/professional-fee lines; withdrawal holds are read by the unified `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` at sale outlets.

## Negative / guard path

Sale during withdrawal is rejected at the gate. `parasite drench` defaults to `wormer`, which `src/farmbench/engine/livestock-husbandry.ts` excludes for poultry, but the drench handler does not route through `assessTreatmentPrecision`, so the same product can bypass the species mismatch returned by `treat`.

## Findings

- No new stage-unique source-verified defect beyond the cross-cutting sale-integrity findings in [findings-and-fixes.md](findings-and-fixes.md).

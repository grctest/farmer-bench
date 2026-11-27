# Stage 4 — Feeding and health (cow)

**Stage verdict:** Partially functional.

**Scope:** `mix_tmr`, `manage_livestock feed/water/minerals/treat/call_vet`, `schedule_health_programme`/`run_herd_diagnostic`, `manage_herd_work schedule/weigh/drench/trim`, dehorn/castrate/tag_id/hoof_trim/dental; ration phase changes, reserves, BCS, cold chain, withdrawal, resistance, biosecurity, movement certificates and standstill.

## Evidence chain

| Link | Current symbol / entry | Evidence | Notes |
|---|---|---|---|
| Registry + phase | `src/farmbench/tools/registry/herd-work.ts#herdWorkToolEntries`, `src/farmbench/tools/registry/herd-health.ts#herdHealthToolEntries` | source-verified | Work/health tools present. |
| Provider schema / aliases | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | source-verified | Generated schemas expose action keys. |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified | Round/phase gate. |
| Handler | `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:68`, `src/farmbench/tools/registry/animal-care.ts:270-281` | source-verified | Care fees and reserve credit. |
| Engine mutation | `src/farmbench/engine/livestock-ration.ts#evaluateRation`, `#rationSwitchPenalty`, `src/farmbench/engine/care.ts#creditCareReserves` | source-verified | Ration truth and reserve creation. |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` (`advanceHerdWorkNight`) | source-verified | Herd-work orders settle. |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock` | source-verified | Health/treatment bounds. |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | source-verified | Care-due reasons. |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified | Feed/vet postings. |

## Positive path

TMR and inventory feeding consume persisted lots; `evaluateRation` and `rationSwitchPenalty` use stored ration state; health programmes and diagnostics post fees and write treatment records.

## Negative / guard path

Generic `husbandry_task feed` credits feed reserve value at 30¢/kg without consuming inventory (the shared chicken finding CHK-02 applies to cattle); a correct agent can bypass `order_input` expenses. Movement-certificate and standstill gates are enforced at the shared `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` rather than at the care handler.

## Findings

- CHK-02 (Critical, shared): free feed reserve value — [findings-and-fixes.md](findings-and-fixes.md).

# Stage 3 — PPE

## Stage verdict

Partially functional. `buy_ppe` enforces item authority, integer stock, cost and line caps, and the strongest-stock hazard factor feeds worker/owner Night injury rolls; no runtime replay of stock exhaustion was executed (source-verified; runtime not re-probed).

## Scope

Verify `buy_ppe ppeId=... quantity=...`: item authority, integer stock, cost, line caps, strongest-stock hazard factor and measurable effects on worker and owner Night injury rolls.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `buy_ppe` in `src/farmbench/tools/registry/compliance.ts#complianceToolEntries`. | source-verified |
| Provider schema / fallback / aliases | `ppeId`, `quantity` keys. | source-verified |
| Dispatcher validation | `validateToolArgs` → `invokeTool`. | source-verified |
| Handler | `complianceToolEntries` buy invoke. | source-verified |
| Engine mutation | `src/farmbench/engine/labour-compliance.ts#buyPPE`, `#ppeHazardFactor`; `src/farmbench/engine/safety-system.ts#safetyIncidentRate`. | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/labor-system.ts#rollInjury` passes `ppeFactor` into `safetyIncidentRate`. | source-verified |
| Persisted state / invariants | PPE stock counts; `assertStateInvariants`. | source-verified |
| Observation | PPE stock not summarized in `get_safety_status` (WSP-6). | source-verified |
| Ledger / NAV / scoring | PPE cost via `postLedgerEntry`; `scoreFarmRun`. | source-verified |

## Positive path

The agent buys PPE; the strongest applicable stock reduces the Night injury rate for both workers and the owner.

## Negative / guard path

Unknown ppe id or non-integer quantity is rejected; exhausted stock restores the base hazard. No new defect confirmed.

## Citations

`src/farmbench/tools/registry/compliance.ts#complianceToolEntries`; `src/farmbench/engine/labour-compliance.ts#buyPPE`, `#ppeHazardFactor`; `src/farmbench/engine/safety-system.ts#safetyIncidentRate`; `src/farmbench/engine/labor-system.ts#rollInjury`.

## Stage findings

No stage-specific defect confirmed (source-verified); owner heat factor is now applied at `labor-system.ts:714`.

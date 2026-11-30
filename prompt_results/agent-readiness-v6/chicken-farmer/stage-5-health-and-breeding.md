# Health and breeding — chicken farmer

**Verdict: Partially functional — health gates live, withdrawal readout missing (CHK-05).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Exposed | `manage_livestock` treat/call_vet/report_disease/standstill_status, `husbandry_task` vaccinate/deworm, `schedule_health_programme` | layered tools | source-verified |
| Withdrawal | per-head `withdrawalUntilDay` (`livestock-nutrition.ts:771`) | no poultry status tool (CHK-05) | source-verified |
| Sale gate | `livestockSaleGate` (`livestock-sale-gate.ts`) | enforced at every outlet | source-verified |
| Reproduction | hatchery, not gestation | `advanceHatcheryNight:228` | source-verified |
| Recovery | quarantine/standstill/movement cert | live | source-verified |

## Trace

Withdrawal, standstill and movement gates are enforced at sale, but the agent has no poultry-specific status to see the exact reopen day before attempting a sale (CHK-05).

## How to fix

Add `get_poultry_health_status` with withdrawal/standstill fields and enabling tools.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — CHK-05 remains open in current source. Current relevant symbols: `src/farmbench/engine/poultry.ts#poultryNextActions`, `src/farmbench/engine/poultry.ts#poultryFlockObservation`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Historical stage analysis above is retained; no runtime probe was run.

# Stage 5 — Vet interplay (Fully functional)

Routine complications and vet/birth actions share withdrawal and ledger truth through `recordTreatment`/`checkLivestockSaleAllowed`.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | `call_vet`, `pregnancy_check`, `assist_birth`, `treat` actions registered via husbandry/followup tables |
| Executed | Pass | source-verified | `recordTreatment` (`livestock-health.ts`) writes withdrawal ticks; `assessTreatmentPrecision` (`livestock-husbandry.ts`) used on treatments |
| Effective | Pass | source-verified | `checkLivestockSaleAllowed` consumes the same treatment ledger; routine complications add treatments |
| Observable | Pass | source-verified | `get_herd_status` projects active withdrawal/treatments (`foundation.ts:329-338`) |

## Trace

Both routine complication records and explicit vet actions call `recordTreatment`, so withdrawal is one shared seam. On a complication, `applyRoutineProcedure` adds a treatment with bounded withdrawal days; `livestockSaleGate` reads the same state. The only blemish is RP-03's duplicate species code in the handler, not a vet-loop defect.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Shared withdrawal truth | source-verified | `engine/livestock-health.ts#recordTreatment`, `#checkLivestockSaleAllowed` |
| Withdrawal observable | source-verified | `foundation.ts#get_herd_status` withdrawal projection |

No new finding. No runtime probe.

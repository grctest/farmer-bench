# Stage 8 — Termination timing: right, "too early", "too late"

**Verdict: Partially functional** (source-verified). No runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence class |
| --- | --- | --- |
| Termination window published | `get_field_status` `coverMix.terminationWindow` (`season: spring`, startDay 60, endDay 151); `get_crop_guide` `coverMixBulletin.terminationWindow` | source-verified |
| "Harvest" for cover_mix = termination, not grain | `harvestMeans: 'termination_or_grazing'`, `unsellable: true`, `nextTool: 'terminate_crop'` | source-verified |
| `terminate_crop` produces a real `terminate_cover` work order | `registry/field-work.ts` → `registry-work-orders.ts#createTerminateWorkOrder` / `#createZonedTerminateWorkOrder` | source-verified |
| Order binds machine/operator or queues with activation hint | `registry-work-orders.ts#maybeActivateCropWorkOrder` → `enablingTool: activate_work_order` when unbound | source-verified |
| Termination changes soil/residue, not just a notice | `crop-operations.ts#applyCoverTermination` writes soil N, residue, weed seedbank, service credit | source-verified |
| Early termination lowers N credit | whole-field `nitrogenKgHa = 38 × 1.12085 × biomassFraction`; biomass derives from GDD fraction | source-verified |
| Grazing alternative | `graze_cover_crop` handler (`intercropping.ts#grazeCoverCrop`), requires ruminant herd, rest interval, 800 kg/ha floor, returns manure N | source-verified |
| Companion termination age gate | `intercropping.ts#INTERCROP_MIN_TERMINATION_AGE_DAYS = 30` | source-verified |
| Companion termination N credit is flat 43 kg/ha (age-gated only) | `intercropping.ts#terminateIntercrop` | source-verified |

## Trace

- **Tools:** `terminate_crop` (domain `field_work`, phase `M/A/E`), `graze_cover_crop` (available only when `state.livestock.length > 0`), `terminate_intercrop` (domain `field_work`, phase `M/A/E`), `get_intercrop_status`.
- **Handler:** `createTerminateWorkOrder`; `applyFieldOperationCompletion` `order.operation === 'terminate_cover'`; zone commit `case 'terminate_cover'`.
- **Observation:** whole-field `coverMix.terminationWindow`; `intercropAlerts` for companion seams; **no alert** for a standing cover_mix later than the window (F5).
- **Ledger:** service credit via `postLedgerEntry` (see Stage 10).

## Gaps

- No termination-deadline alert for a `cover_mix` crop stand in `observe-alerts.ts`.
- Zoned stands do not publish the termination window in `get_field_status` (F5).
- "Too late" (seed set / weed problem) is represented only by calendar stage mapping (`winter_dormancy`/`spring_regrowth`); no seed-set or delayed-following-crop penalty is applied on termination after endDay 151.

**Verdict: Partially functional.** Termination work orders are real and effective on the whole-field path; timing is summary-only and zoned stands lack the window.

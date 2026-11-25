# Stage 5 — Job wiring (weather-spray-stop-breaches farmer)

## Design intent

`lat.md/crop-operations.md` and `lat.md/tool-domains.md#Work-order tools` require stop enforcement inside the actual spray work-order loop (creation, scheduling and settlement), not in a parallel advisory module.

## Exposed / reachable / functional

- Settlement wiring is present: `applySprayWorkOrder` (`src/farmbench/engine/crop-operations.ts#applySprayWorkOrder:867-888`) → `applySprayWorkOrderCore` (`:451-861`) applies spray physics and then stop/drift consequences at `:753-832`. `applyCropWorkOrderCompletion` (`engine/crop-completion.ts`) invokes the spray completion path, so the wiring reaches the season tick through the canonical work-order settlement.
- Drift and ticket wiring live in the same function: `sprayTicketDriftMultiplier` + `weatherForSprayStop` + `priceSprayStopBreach` + `applySprayDriftComplaints` (`:753-788`), followed by the breach ledger posting (`:807-831`).
- Ticket fields are parsed and persisted into `effectData` by `extractSprayTicketFields` (`spray-ticket-terms.ts:507-550`, `sprayTicketEffectFields:553-568`) at work-order creation (`tools/registry-work-orders.ts#createSprayWorkOrder`, labels at `:1125`).
- The pause/resume infrastructure exists and is weather-aware (`engine/scheduler/carry-over.ts:167-220`, `pausedKindForReason`), so an agent-driven stop is reachable via `pause_work_order(reason:'weather ...')`.

## Broken / missing for an AI agent

- The scheduler (`engine/scheduler/index.ts#runScheduler`) does **not** evaluate `sprayStopBreach` per work slice; there is no `paused_stop_rule` status and no `resumeConditions` authored from a cutoff. A job that begins in clear weather and hits rain/wind mid-run completes and is only penalized after the fact (stage 2).
- Creation-time label checks are advisory: `applySprayLabelChecks` (`tools/work-order-label-checks.ts:85-213`) records violations/warnings but `BLOCKING_LABEL_REASONS` (`:226-227`) refuses only PHI/REI/PLANT_BACK/BUFFER. Wind, drift, inversion, rainfast, temperature and pollinator cuts never refuse a spray — documented in `lat.md/tool-domains.md#Work-order tools` as "advisory/priced-only".
- `effectData.stopRule` is written but never read at creation/scheduling to arm a stop; it is read only at settlement (for breach pricing) and by the explicit read tool.

## How to fix

Thread `effectData.stopRule` into the scheduler's per-slice revalidation, add a `paused_stop_rule` status with `resumeConditions` (wind/rain thresholds), and have `applySprayWorkOrderCore` settle only the completed slices if a stop fired. Optionally make an exceeded cutoff a hard creation block with `enablingTool:'manage_work_windows'` rather than a warning.

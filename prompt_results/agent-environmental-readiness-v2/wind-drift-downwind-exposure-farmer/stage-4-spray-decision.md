# Stage 4 — Spray decision

See [README.md](README.md). This stage asks whether the agent can hold or proceed on a spray work order using computed drift risk rather than only a binary gate. **Core broken stage.**

## What works

- Work-order creation now has a **hard gate for the work window**: `workWindowGate` (`src/farmbench/engine/work-windows.ts:183-201`) is called in `src/farmbench/tools/registry-work-orders.ts:213-234` for spray/harvest, returning `SMOKE_RESTRICTED`/`LIGHTNING_WINDOW` with `enablingTool` and `restartDelayHours`. A windy-but-clear day still books and sprays.
- The spray stop-rule read tool (`src/farmbench/tools/registry/observability.ts#get_spray_stop_status`, `:1327-1384`) gives the agent a per-field work-window verdict and a `sprayStopBreach` result for a caller-supplied `stopRule` (`windKphMax`, `rainRisk`).

## What is broken / missing for an agent

1. **No drift-based hold/proceed gate.** `applySprayLabelChecks` (`src/farmbench/tools/work-order-label-checks.ts:177-187`) only records violations/warnings; `BLOCKING_LABEL_REASONS` is `PHI/REI/PLANT_BACK/BUFFER` (`:226-227`), excluding drift and wind, and `distanceToSensitiveM` is never populated so even BUFFER cannot fire. Drift is priced only *after* the spray completes via efficacy and complaints.
2. **The stop-rule hold/proceed tree is advisory-only.** `spray-ticket-terms.ts#priceSprayStopBreach` (`:266-316`) and `#applySprayTicketDriftTerm` (`:167-194`) have no production caller; `sprayStopBreach` is used only by the read tool. `stopRule.windKphMax` is inert metadata for dispatch. [[lat.md/tool-domains#Work-order tools]]
3. `driftOverride` is in the `spray_field` fallback schema (`input-schema-fallbacks.json`) but no handler reads it — the agent cannot even opt into an explicit-risk spray.
4. Three competing risk helpers are dead or advisory: `complaintLikely` (`application-constraints.ts:291`, only public barrels), `sprayDriftExposureFactor` (`:939`, no callers), `community.ts#driftComplaintRisk` (only `get_drift_risk`).

## How to fix

- Add a `DRIFT_HOLD` domain rejection (canonical code in `src/farmbench/tools/tool-codes.ts`) emitted from `applySprayLabelChecks`/`createSprayWorkOrder`, driven by the wind-scaled setback and real neighbour geometry, with `enablingTool:'get_drift_risk'` and an explicit `driftOverride` path.
- Wire `priceSprayStopBreach` into `applySprayWorkOrderCore` so a stop-rule breach costs real labour, and consume `driftOverride` in the handler.
- Consolidate on one risk kernel (`driftDepositionFactor`) and delete or fold `complaintLikely`/`sprayDriftExposureFactor`.

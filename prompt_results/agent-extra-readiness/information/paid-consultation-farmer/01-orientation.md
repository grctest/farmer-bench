# Stage 1 — Orientation

Question: do `buildObservation` and the info reads surface specialists, fees, confidence scopes and the enabling request tool?

## What works

- The `manage_consultation` `status` action returns `SPECIALISTS` (fee, lag, accuracy, bias, conflict), `SPECIALIST_TOPICS`, the per-year budget constants and each request's arrival/expiry/suggestion (source-verified, `src/farmbench/tools/registry/consultation.ts`).
- The tool description publishes the fee/lag/accuracy/bias/topic table for every specialist and names the cap (24/year, 6/specialist/year) plus the refund rule.
- `src/farmbench/engine/observe.ts#buildObservation` includes consultation alerts through `consultationAlerts` (`src/farmbench/engine/consultation.ts`) in the observation tail; `src/farmbench/tools/registry/consultation.ts` registers `manage_consultation` as the enabling tool.
- `request_consultation` is accepted as an alias (`CONSULTATION_TOOL_ALIASES`) that redirects to the one registered tool.

## What is broken or missing

- Nothing at orientation; the surface is explicit and bounded.

## Evidence

- Source-verified: `tools/registry/consultation.ts` lines 1–160; `engine/consultation.ts` lines 36–180.

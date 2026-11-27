# Stage 2 — Harvest moisture

Check: Trace `drydownMoisture` from field conditions into the lot and check whether the agent can observe it.

## What works

`drydownMoisture` is defined at `src/farmbench/engine/harvest.ts:148` and consumed by `moistureSettlementPreview` at `:707`; that preview is called from `observe-views.ts:644` and `src/farmbench/tools/registry/logistics.ts:1759`. Harvest persists realized moisture on the lot (`crop-completion.ts:2225`) and `readGrainLotQuality` exposes it (`harvest.ts:657-683`); observation surfaces `moisturePct` and `projectedMoisturePct` (`observe-views.ts:662,670`).

## What is broken or missing for an AI agent

No settlement path consumes `drydownMoisture`. Cash dockage is instead computed from buyer per-point terms (`elevator.ts:495,604`; `markets-tool-sell-spot.ts:390-393,448-478`). The source comment at `harvest.ts:685-690` explicitly labels this helper a "published wet-grain discount preview" to avoid double-counting; any doc presenting it as cash math is stale.

## How to fix

Keep the preview but rename its fields `previewMoistureDiscountCents` / `projectedFieldMoisturePct`, and add a companion `settlementDockageCents` computed from live buyer terms.

## Evidence

Source-verified by the cited file/symbol pairs and live-caller chains; no runtime dispatcher probe was executed.

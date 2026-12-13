# Flood waterlogging farmer - agentic readiness audit

Overall verdict: **READY-WITH-CAVEATS** (source-verified; no runtime probe was authorized, so
runtime behavior is *not re-probed*).

Technical result: prolonged rain does pond fields, tile drainage does remove water and reopen
ground, and flood events open real incidents whose playbooks post costs and protect assets.
The chain is wired end-to-end: `pondDepthMmForField`/`tileDrainageForSoilWater`
(`src/farmbench/engine/tile-drainage.ts:275`, `:229`) settle through
`updateSoilWithFlux` (`src/farmbench/engine/agronomy-field-weather.ts:321`), ponding feeds the
drown gates (`src/farmbench/engine/crop-kill-gates.ts:44`), trafficability gates fieldwork
(`src/farmbench/engine/scheduler/index.ts:629`), and flood events auto-open incidents
(`src/farmbench/engine/events.ts:1107`) that `respond_to_incident` settles.

Economic result: drainage carries a real installation cost and a bounded relief, but no committed
artifact measures whether drainage plus fast flood response outearns the cost. The scripted
reference year is unprofitable on every published seed (`README.md:3`), and the calibrated
major-flood band is only partly wired. Profit from this persona is therefore **not demonstrated**.

Fixed setup for any future runtime probe (not run here): seed 1, current ruleset, canonical
opening, 365-day horizon, public tool surface only, no live model provider.

## Index

- [01-drainage-and-trafficability-orientation.md](01-drainage-and-trafficability-orientation.md) - stage 1: what the agent can see about tile capacity, pond depth and access.
- [02-rainfall-ponding.md](02-rainfall-ponding.md) - stage 2: rain ponds fields and blocks work.
- [03-tile-drainage-and-reopening.md](03-tile-drainage-and-reopening.md) - stage 3: drainage removes water and reopens fields.
- [04-flood-incident-playbook.md](04-flood-incident-playbook.md) - stage 4: emergency playbooks exposed and effective.
- [05-replant-or-write-off.md](05-replant-or-write-off.md) - stage 5: drowned stands trigger replant or abandonment.
- [06-profit.md](06-profit.md) - stage 6: whether a fixed-seed year rewards drainage and fast response.
- [findings-and-fixes.md](findings-and-fixes.md) - severity-ranked findings, exact fixes and regression scenarios.

## Design anchors

- `lat.md/land-water.md#Drainage` - tile drainage, ponding, reopening, blowouts.
- `lat.md/weather.md#Daily weather` and `#Field weather` - prolonged rain and per-field settlement.
- `lat.md/environmental-systems.md#Environmental readiness integration` - flood incidents and stress.
- `lat.md/crops.md#Soil` and `#Planting timing and weather losses` - waterlogging, drowning, replant.
- `lat.md/tool-domains.md#Work-order tools`, `lat.md/tool-catalog.md#Info, compliance, and systems`.

## Prompt-note reconciliation

- "Former M-1 (observation ignored persisted pond depth) ... resolved" - **verified**:
  `observe-views.ts:2936`-`2938` publishes `pondedMm` from `field.drainage.pondDepthMm`, and
  `agronomy-field-weather.ts:376`-`391` computes and persists it.
- "L-1 (no replant advice)" - the replant path exists through the `replant_squeeze` incident
  playbook (`src/farmbench/engine/emergency-response.ts:137`-`154`, `:216`-`250`) and terminate
  orders for failed stands (`src/farmbench/tools/registry-work-orders.ts`), but
  `applyReplantFieldCompletion` itself has no caller (FLO-05).
- "[High] the calibrated major-flood band is still unwired to settlement and
  `applyReplantFieldCompletion` has no production caller" - **partly reproduced**:
  `majorFloodDurationTicks` is read only when a flood event is armed through
  `arm_disaster_campaign` (`events.ts:370`-`373`), while natural flood events keep the catalog
  12-tick duration, and the `lowlandYieldLoss` band is never read (FLO-02). The replant alias is
  dead, but the same effect is reachable via `respond_to_incident` (FLO-05).

## Scope and method

Source-only audit of `/workspace/farmer-bench` at HEAD. No app, dispatcher probe, model
provider or test suite was run. Every finding cites `file:line` and is source-verified.

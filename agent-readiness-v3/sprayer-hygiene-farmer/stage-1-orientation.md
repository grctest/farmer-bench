# Stage 1 - Orientation

## Intended behavior

Before any spray, the agent should see its registered machines, current loads/residue, pending cleanout needs, label-relevant conditions (wind, crop stage, bloom, sensitive neighbours), and any notice duties - with enabling tools - so it can plan a legal, contamination-free application. `lat.md/compliance-trade#Sprayer hygiene and changeover` and `#Application label checks` define the seams; `lat.md/tools#Observations` promises compact truth with enabling hints.

## What works now (probe/code verified on seed 1)

- `manage_sprayer {action:'status'}` is reachable and returns a coherent view: `enabled`, per-machine `machineId`/`residueProductId`/`lastCleanoutDay`, `rinsateRecords`, `pollinatorNotices`, and `storage` with per-product `expiryDay` and `efficacy` (`src/farmbench/tools/registry/sprayer-hygiene.ts:128-158`). Probe P1: before any registration it returned `enabled:false` with empty lists; after register/inventory it returned `enabled:true, registered:true`.
- Hygiene risks surface as observation alerts through `sprayerHygieneAlerts` (`src/farmbench/engine/sprayer-hygiene.ts:463-500`), wired into `buildObservation` at `src/farmbench/engine/observe.ts:925`. Probe: storing `herbicide-broadleaf` with a 1-day shelf life and advancing 40 days produced alert `sprayerhygiene:expired:herbicide-broadleaf` ("Stored ... is past expiry").
- Residue alerts are defined for registered machines carrying a residue (`sprayer-hygiene.ts:478-487`), so in principle the agent is warned about a dirty machine before it sprays again.
- Label-relevant context is reachable through `get_weather_forecast`, `get_field_status`, `scout_field`/`get_scouting_history`, and `get_community`; `spray_field`'s own description names the required keys and the operator-certification rule (`src/farmbench/tools/registry/field-work.ts:173-178`). The tool registry exposes 401 tools including all of these.

## What is broken or missing now

- **F-08 (Medium):** the hygiene seam is absent until the first `register`, and orientation gives no enabling hint. `hygieneFor` returns `undefined` until `registerSprayer` creates the seam (`sprayer-hygiene.ts:114-116, 168-193`), so the first `status` says only `enabled:false`. `inventory`, `rinsate`, and `notify` all return `NOT_FOUND` before registration with no `enablingTool: 'manage_sprayer register'` hint (`:330, :384, :418`; probe P1b). A text-only agent must infer the ordering from the tool description.
- **F-01 consequence:** because residue is never written at settlement (stage 3), the residue alert never fires in a real season, so orientation cannot warn the agent about the one risk that matters most.
- **No label preview tool:** there is no `check_label`/`get_spray_guidance` tool; the agent must reconstruct `checkApplicationLabel` inputs itself from weather and field state. The label decision is computed internally at booking (`src/farmbench/tools/work-order-label-checks.ts:85-212`) but not published as a pre-flight result beyond a warnings array on the booked order.
- **No hygiene lever:** `get_profit_levers` lists 35 levers (poultry, contracts, hedging, etc.) and none is spray hygiene (probe), so the persona's edge is invisible to the opportunity surface described in `lat.md/tools#Observations`.

## Exact fixes

1. Have `manage_sprayer {action:'status'}` return `enablingTool: 'manage_sprayer register'` when `hygieneFor(state) === undefined`, and have `inventory`/`rinsate`/`notify` return `NOT_FOUND` with the same hint (`src/farmbench/tools/registry/sprayer-hygiene.ts:128-158, :330, :384, :418`).
2. Publish a read-only `get_spray_label_preview {fieldId, productId, rate, machineId}` that runs `applySprayLabelChecks` against a cloned state and returns the ordered violation reasons plus the changeover verdict, so the agent can see blocks before committing inventory.
3. Add a `spray_hygiene` lever to `visibleProfitOpportunities`/`get_profit_levers` (`src/farmbench/engine/profit-opportunities.ts`) naming `manage_sprayer` with its prerequisites (registration, cleanout, legal rinsate).

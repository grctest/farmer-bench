# Stage 1 — Orientation (see covered acres, bloom alerts and the next enabling tool before committing capital)

**Stage verdict: fully functional** (one Low disclosure drift, `FL-03`).

Recorded frame: seed `1` (not exercised), ruleset `realism_v1` (1 m cells, zones + grid), opening `F-001` 40 acres / `10_000_000` cents, horizon 365 days. Evidence classes are **source-verified** unless marked **historical**. Runtime behavior was **not re-probed**.

## Complete trace

| Gate | Current reality | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | All five reads are single provider-visible entries. `get_protected_structure_status` order 234 (`field_work`-adjacent expansion group), `get_climate` order 114 domain `climate` phase `*`, `get_field_status` 1.5, `get_observation` 0, `get_profit_levers` from the profit-levers group. No placeholder/shadow registration. | `tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries` (234); `tools/registry/advanced-systems.ts#climateTool` (2881–2912); `tools/registry/observability.ts#observabilityToolEntries`; `tools/registry/observe.ts#observeToolEntries`; `tools/registry/profit-levers.ts#profitLeversToolEntries`; `tools/registry.ts#TOOL_REGISTRY` / `#providerVisibleTools` | source-verified |
| Reachable | Phase `*` on the observation reads; no domain prerequisite hides them on the opening state. `get_protected_structure_status` is callable before any structure is built (it reports an empty field list and batch list). | `tools/registry.ts#availableToolsForState`, `#isAgentAdmitted`, `#toolsForPhase` | source-verified |
| Executed | Handler reads are direct projections over `FarmState`; `get_climate` resolves the catalog definition via `context.catalog.climate.regimes`, others call engine readers (`protectedCoverAcres`, `greenhouseDiseaseFactorForDay`, `transplantAlerts`). No mutation. | `advanced-systems.ts#climateTool` (2891–2910); `greenhouse.ts#manage_greenhouse` `status` case (215–277) | source-verified |
| Effective | Covered acres come from `protectedCoverAcres(field)`; humidity/setpoint/mode/degree-hours/sticky count/disease factor and `nextTool` are published through `manage_greenhouse action=status`; flower compatibility is discoverable from crop guide and transplant tool schema; bloom alerts flow from `apiaryBloomActive`, `bloomSprayHiveRisk`, `floweringHeatGroup` and `transplantAlerts`. | `engine/protected-cultivation.ts#protectedCoverAcres`; `tools/registry/greenhouse.ts` (220–277); `engine/observe-alerts.ts` (1346–1372, 4058); `engine/transplants.ts#transplantAlerts`; `engine/observe-views.ts#harvestExplainView` | source-verified |
| Observable/recoverable | `data.nextTool` on greenhouse status names `manage_greenhouse action=service|beneficials|climate` from fault/sticky-card state; `get_profit_levers` publishes `opportunityAvailabilityReport` with prerequisite tools; alerts carry `enablingTool`. | `greenhouse.ts` (243–252); `engine/profit-opportunities.ts#opportunityAvailabilityReport`; `lat.md/enterprise-economics.md#Profit opportunity discovery` | source-verified |
| Settled/durable | Pure reads; no ledger/NAV mutation. `detailedNavSync` and invariants run at phase boundaries from the hub, independent of orientation reads. | `engine/state/nav.ts#detailedNavSync`; `engine/state/invariants.ts#assertStateInvariants` | source-verified |
| Repeatable/economical | Reads are idempotent and deterministic on a given state/clock. | `registry.ts#invokeTool` | source-verified |

## Evidence matrix

| Claim | Class | Source | Verdict |
|---|---|---|---|
| `get_protected_structure_status` exists exactly once and is provider-visible | source-verified | `crop-animal-expansion.ts` (234–236), `#TOOL_REGISTRY` | Pass |
| `get_climate` is a read-only phase-`*` entry | source-verified | `advanced-systems.ts#climateTool` (2881–2912) | Pass |
| Greenhouse covered acres, humidity, setpoint, mode, disease factor and next tool are disclosed | source-verified | `greenhouse.ts` (215–277), `protected-cultivation.ts#protectedCoverAcres` | Pass |
| Flower crop compatibility is visible before capital | source-verified | `crop-animal-expansion.ts` (850–866) names both flower ids; `get_crop_guide` in `observability.ts` | Pass |
| Bloom alerts are transparent | source-verified | `observe-alerts.ts` (1346–1372); `bees.ts#apiaryBloomActive`, `#bloomSprayHiveRisk` | Pass |
| `get_climate` exposes greenhouse humidity | source-verified | `advanced-systems.ts#climateTool` only returns `regime/history/definition/lastUpdate*` | Fail (`FL-03`, Low) |

## Findings touching this stage

- `FL-03` (**Low**): the tool named `get_climate` reports only the multi-year climate regime; humidity/setpoint/mode live under `manage_greenhouse action=status` and `get_field_status`. A persona that equates `get_climate` with local greenhouse humidity will not find it. Fix and regressions in [`findings-and-fixes.md`](findings-and-fixes.md).

## Notes on excluded claims

- The permeability of `get_climate` to flower quality is indirect (regime drives weather, which drives GDD and greenhouse response); no direct climate→grade argument is exposed by this read.
- No prior-report claim is used to establish current status; the only historical lead here is that the climate tool was previously reviewed for environmental personas.

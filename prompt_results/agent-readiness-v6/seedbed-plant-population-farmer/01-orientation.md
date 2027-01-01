# 01 — Orientation

Stage goal: read texture, water-filled pore space, trafficability, prior stand,
seed/lime/compaction state, emerged population and replant feasibility; confirm a blocked
field names its enabling operation.

## Stage verdict

**Partially functional** (source-verified). Soil, texture, WFPS, trafficability, compaction,
lime and seedbed state are all published. Emerged population, target population, crust and
replant advice are published **only from `field.cropStand`**, which is never written on the
default zoned field, so the stage's stand reads are blank on the live path. A trafficability
block is reported but names no enabling operation.

## Evidence matrix

| Gate | Public surface (schema) | Registration / availability | Handler | Engine read / mutation | Scheduler/Night | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Texture / WFPS / trafficability | `get_field_status` (`fieldId`/`field_id`, `include_zones`) | `observability.ts` order 6.6, phase `*`, domain `observe`, read-only | `get_field_status` invoke | reads `field.soil`, `waterFilledPoreSpace`, `soilTrafficabilityReason` | none | none (read) | publishes `soil.texture`, `waterFilledPoreSpace`, `trafficable`, `trafficabilityReason` | none | `src/farmbench/tools/registry/observability.ts:504`; `src/farmbench/engine/soil.ts:466` | source-verified |
| Soil report / texture prior | `get_soil_report` + `get_soil_status` alias | `observe.ts:976` / `observability.ts:2448`, phase `*`, read-only; alias shares action `get_soil_report` | `soilReportTool` invoke | reads `soilTests`, texture prior | none | none | publishes history + `soil_texture` prior | none | `src/farmbench/tools/registry/observe.ts:976` | source-verified |
| Prior stand, seed/lime/compaction, seedbed | `get_field_status` | same | same | reads `cropStand`, `lime`, `compaction`, `seedbedPrepared/Quality/Year`, `seedbedCurrentYear` | none | none | publishes each field | none | `observability.ts:504`, `:640-710` | source-verified |
| Emerged / target / crust / replant | `get_field_status`, `get_replant_advice` | `observability.ts:504`; `get_replant_advice` order 1.95, phase `*`, read-only | respective invokes | reads **`field.cropStand` only** | none | `field.cropStand` (zoned field never has one) | `emergedPlantsPerAcre: null`, `targetPlantsPerAcre: null`, `crustLossPct: null`, `replantRecommended: null` on a zoned field | none | `observability.ts:715-730`; `observability.ts:2892` | source-verified |
| Replant feasibility / crust advice | `get_replant_advice` | same | `get_replant_advice` invoke | `replantTriggered`, `crustingEmergenceLossFraction`, `replantFeasibleForDay` on `stand` | none | none | returns nulls when `field.cropStand` undefined | none | `observability.ts:2892`; `timing-curves.ts:450,559` | source-verified |
| Zone rows | `get_field_status` (`include_zones`) | same | `detail.zones.map` | reads `zone.cropStand?.stage`, `yieldPotentialPct` | none | none | zone rows expose only `zoneId, acres, cropId, stage, yieldPotentialPct` — no population / emerged / replant | none | `observability.ts:562-575` | source-verified |
| Blocked field names enabling operation | `plant_field` rejection `FIELD_NOT_TRAFFICABLE` | withdrawn at ticket time | `createPlantingWorkOrder` | `isTrafficable` false | none | no state mutation | `data: { fieldId, soilTrafficBlock }` — **no `enablingTool`**, no pointer to `trafficOverride`; no traffic decision card in `fieldDecisionProjection` | none | `registry-work-order-planting.ts` whole-field `FIELD_NOT_TRAFFICABLE`; `observe-alerts.ts:3856` | source-verified |

## Operational narrative (source-verified)

- `get_field_status` returns `trafficabilityReason` derived from `soilTrafficabilityReason`
  (`frozen` / `saturated` / `trafficable`), WFPS and compaction — the agent can read whether
  the field is open.
- `fieldDecisionProjection` (`observe-alerts.ts:3856`) covers lime, nutrients, water, bloom,
  but has **no trafficability or planting-window decision block**; the agent's only
  trafficability read is the raw field status and the ticket refusal.
- Because `attachRealismZonesToField` and `buildOpeningStripZonesForField` run for every
  opening field (`scenario.ts:725-744`), `field.cropStand` is never set on the opened field.
  All emergence/replant reads are therefore `null`/`false` in the default run.

## Gate summary

| Gate | Result |
|---|---|
| Exposed | yes for all four read tools; `get_soil_status` alias registered |
| Reachable | yes (phase `*`, observe read-only) |
| Executed | yes (reads only) |
| Effective | partial — stand-population reads are inert on zoned fields |
| Observable & recoverable | partial — trafficability block names no enabling operation |
| Settled & durable | n/a (read-only stage) |
| Repeatable & economical | n/a |

## Findings touched

- F-SP-05 (zoned stand not projected into field status / zone rows)
- F-SP-11 (trafficability block names no enabling operation / no decision card)
- F-SP-02 (no catalog-default target population → thin-stand/replant advice dead)

## Post-remediation status (2026-12-31)

**Functional.** F-SP-05: `get_field_status` now publishes an acres-weighted zone stand
roll-up (`emergedPlantsPerAcre`, `targetPlantsPerAcre`, `crustLossPct`,
`replantRecommended`) when `field.cropStand` is absent, and zone rows publish per-zone
values; `get_replant_advice` reads zone stands. F-SP-11: a trafficability refusal names
the enabling read and the `trafficOverride` recovery, and `fieldDecisionProjection`
carries a `trafficabilityDecision` block. F-SP-02: the catalog-default target population
is persisted so the replant advice is live from the first agronomy tick. Verified in
`tests/unit/agent-readiness-v6-seedbed-plant-population-farmer.test.ts`.

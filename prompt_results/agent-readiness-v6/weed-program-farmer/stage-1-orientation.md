# Stage 1 — Orientation

**Verdict: Partially functional** (source-verified reads and enabling gates; one
material scouting-focus friction; runtime not re-probed).

Before a second pass the persona can read seedbank, carryover, spray-derived
resistance, crop stage and scouting precision. `get_field_status` publishes an
explicitly advisory `weedRisk` block; `scout_field` publishes cost-ordered ladder
and resistance advice and persists a bounded free-walk record;
`scout_field_visit focus=weed` persists a paid weed-focused record;
`get_scouting_history` reads both. The only defect found is that the *free* walk
labels its record with the selected pest guild, which for a herbicide booking
may not be `weed` (M-41-2).

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| `get_field_status` is the single observability entry at order 1.5, phase `'*'`, provider-visible, with `fieldId(s)`, `cursor/offset/limit`, `include_zones` keys | `src/farmbench/tools/registry/observability.ts#getFieldStatus`, `#observabilityToolEntries`; `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | source-verified |
| `weedRisk` exposes persisted seedbank/stage/carryover/resistance plus a 3-season projection and is labelled advisory, never a settlement | `src/farmbench/tools/registry/observability.ts#weedRiskView` (lines 428–493) | source-verified |
| `scout_field` (order 17.5, phase `'*'`) returns weed ladder, resistance, precision/noise and writes a 12-entry-capped field scouting history | `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries` (lines 696–1027) | source-verified |
| `scout_field_visit` (order 81, domain `observe`, phase `'*'`) accepts `focus=weed`, charges 1,500¢ + 25¢/acre and 0.5–4 owner hours, appends a paid record | `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries` (lines 625–786) | source-verified |
| `get_scouting_history` (order 81.5) merges paid visits and field walks with a latest-read summary | `src/farmbench/tools/registry/info-economy.ts` (lines 789–854) | source-verified |
| A spray booking with no fresh matching scouting read is refused `ENABLING_TOOL_REQUIRED`/`SCOUT_REQUIRED` with `enablingTool: scout_field` | `src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock` (lines 118–177); `src/farmbench/tools/registry/field-work.ts#spray_field` (lines 417–421) | source-verified |
| The free walk stamps `focus` from the selected profile's guild, not from a caller's weed intent | `src/farmbench/tools/registry/field-work.ts` lines 763, 916–941; `src/farmbench/engine/pests.ts#profileForCropState` (lines 517–564) | source-verified |
| `buildObservation` applies basis labels, redaction and enabling-tool normalization to field/pest reads | `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/observe-alerts.ts#weedManagementAlerts` | source-verified |
| Exactly one registry name is admitted; duplicates throw at construction; aliases share one name authority | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#TOOL_BY_NAME`, `#providerVisibleTools`, `#exportToolSchemas`, `#findTool` | source-verified |
| Dispatcher admits/blocks by phase and state before any handler runs; read-only tools are admitted in reflection | `src/farmbench/runner/dispatcher.ts#invokeToolCore` (lines 1084–1310); `src/farmbench/tools/registry.ts#availableToolsForState` | source-verified |

## Complete trace

| Trace field | Result |
| --- | --- |
| Public tool / exact schema | `get_field_status` — `fieldId`/`field_ids`/`fieldIds`, `cursor`, `offset`, `limit`, `include_zones`; `scout_field` — `fieldId`/`field_id`, optional `zoneId`/`zone_id`; `scout_field_visit` — `fieldId`, `focus ∈ {pest,weed,nutrient,moisture,stand}`; `get_scouting_history` — `fieldId`, `cursor`, `limit`; `get_observation`, `get_fields`, `get_work_orders`, `get_notices`, `get_soil_report` from `observeToolEntries`. |
| Registration / availability predicate | One entry per name in `observabilityToolEntries`, `fieldWorkToolEntries`, `infoEconomyToolEntries`, `observeToolEntries`; `phase '*'` for all reads except nothing gated here; `isAgentAdmitted` filters placeholders; no livestock prerequisite for these tools. |
| Handler | Registry invoke bodies in `registry/observability.ts`, `registry/field-work.ts`, `registry/info-economy.ts`; read handlers call engine readers directly. |
| Engine mutation | `scout_field` prepends a `source:'walk'` record (cap 12); `scout_field_visit` debits cash/owner-hours and prepends a paid record; the other tools are read-only. |
| Scheduler / Night caller | None for reads; scouting records are consumed later by `sprayThresholdBlock` and `fieldPestQuality`. |
| Persisted state / invariants | `field.scoutingHistory`, `extendedSystems.infoNetwork.scoutingHistory`; bounded by `SCOUTING_HISTORY_LIMIT` (12) and `assertFieldChemicalState` for the seedbank/carryover reads. |
| Observation / alert | `buildObservation` + `weedManagementAlerts` publish persisted weed/resistance/carryover rows and an advisory projection; `noticeEnablingTool` resolves hints against the live registry. |
| Ledger / NAV settlement | No posting from this stage; `get_nav_breakdown` is a read. |
| Exact source symbol | `src/farmbench/tools/registry/observability.ts#weedRiskView`, `#getFieldStatus`; `src/farmbench/tools/registry/field-work.ts#scout_field`; `src/farmbench/tools/registry/info-economy.ts#scout_field_visit`, `#get_scouting_history`; `src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock`; `src/farmbench/engine/observe.ts#buildObservation` |
| Evidence class | source-verified for every row; runtime not re-probed |

## Gate classification

| Gate | Verdict | Basis |
| --- | --- | --- |
| Exposed | Pass | Single registry entry per tool; closed provider schemas generated from handler keys; no placeholder/shadow registration. |
| Reachable | Pass | Phase `'*'` reads; no domain/cash gate except the paid visit's `INSUFFICIENT_FUNDS`/owner-hour checks, which name `borrow_operating_line`. |
| Executed | Pass (static) | Handlers read persisted truth; writes go through the transactional dispatcher. Runtime not re-probed. |
| Effective | Pass | Seedbank/carryover/resistance come from engine state, not caller labels. |
| Observable and recoverable | **Partial** | Scouting precision, stage and resistance are visible; a free walk can still fail the enabling gate for a herbicide pass (M-41-2). The paid `focus=weed` visit is the recovery path. |
| Settled and durable | n/a | No ledger/NAV posting in this stage. |
| Repeatable and economical | Pass | Reads are deterministic; the walk is free, the visit is bounded and priced. |

## Stage findings

- **M-41-2** — free `scout_field` may not produce a weed-guild record; see [findings-and-fixes.md](findings-and-fixes.md#m-41-2).
- **L-41-4** — the `weedRisk` projection shown here uses fixed assumptions; see [findings-and-fixes.md](findings-and-fixes.md#l-41-4).

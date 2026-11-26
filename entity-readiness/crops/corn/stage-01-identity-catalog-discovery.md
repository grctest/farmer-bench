# Stage 1 — Identity, catalog and discovery

Persona: seed `3`, ruleset `standard`, opening `standard`, horizon 365 d. Runtime not re-probed.

**Stage verdict: Fully functional (technical, source-verified).** Every named identity
object resolves to a distinct choice; `ip_corn` gates have live callers. Discovery has one
Low observability gap (F-CORN-04).

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| `corn` loads via `loadCropCatalog` and resolves via `findCropDefinition` | S | `src/farmbench/catalog/crops.ts#loadCropCatalog:10`, `#findCropDefinition:165` |
| `CROP_IDS` includes `corn` and `corn_early` as distinct ids | S | `src/farmbench/catalog/schemas.ts#CROP_IDS:43-45` |
| Display name `Corn (field)`, GDD 10/30/1425, no vernalization | S | `catalog/data/crops/corn.json:2-10` |
| `corn_early` distinct: name, 1250 GDD, earlier window, 195 bu/ac ceiling | S | `catalog/data/crops/corn_early.json:2-9,11-30,59-62` |
| `SEED_BUSHEL_CROP.corn_early = 'corn'` (bushel-weight alias only) | S | `catalog/seed-populations.ts#SEED_BUSHEL_CROP:82-91` |
| `waterStressCropIdFor` aliases both corn ids to the `corn` Ky group | S | `engine/yield.ts#waterStressCropIdFor:202-206` |
| `corn-95rm`/`105rm`/`115rm` are three distinct varieties with different RM, cost, yield | S | `engine/varieties.ts#VARIETIES:29-62`, `#varietiesForCrop:100` |
| `ip_corn` resolves to approved SKU `seed-corn`, +50¢/bu, 2% off-type, isolation/cleanout docs | S | `engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS:584-609`, `OFF_TYPE_TOLERANCE_PCT:273` |
| Identity gates are live at planting and sale | S | `tools/registry-work-order-planting.ts#seedSkuGateMet:821`, `engine/market-system.ts:1022`, `tools/registry/markets-specialty.ts:626,981` |
| `get_crop_guide` omits catalog window | S | `tools/registry/observability.ts#getCropGuide:774-881` (F-CORN-04) |

## Full trace

- **Public tool / action + schema.** `get_field_status` (`domain: observe`, `phase: '*'`,
  `action: get_field_status`, paginated `field_ids[]` / `cursor` / `limit` /
  `include_zones`) at `tools/registry/observability.ts:182-376`; `get_crop_guide`
  (`domain: observe`, `phase: '*'`, `action: get_crop_guide`, arg alias `crop|cropId|crop_id`)
  at `observability.ts:774-881`. Registration is in `tools/registry.ts#TOOL_REGISTRY:380`;
  schema projection in `#exportToolSchemas:586`; argument aliases normalized by
  `tools/registry-types.ts#normalizeToolArgKeys:276` (via `TOOL_ARG_ALIASES:206`).
- **Registration / availability predicate.** Single ordered entry per tool; duplicates
  rejected at `registry.ts#TOOL_BY_NAME:432-441`. Both are `phase: '*'` and carry no
  domain prerequisite, so `availableToolsForState` (`registry.ts:498`) exposes them from
  the opening state; `providerVisibleTools` (`:520`) hides only `placeholder` entries.
- **Handler.** `getFieldStatus.invoke` maps fields into soil/stand rows (`:191-362`);
  `getCropGuide.invoke` builds the bulletin (`:783-878`). Dispatcher gates:
  `runner/dispatcher.ts#invokeTool:798`, `#invokeToolCore:881`, `validateToolArgs`
  (`runner/tool-validation.ts:39`), fallback keys `tools/input-schema-fallbacks.ts#fallbackArgKeysFor:574`.
- **Engine mutation.** Read-only: the handlers return the same `state` object. Identity
  resolution is pure (`findCropDefinition`, `varietiesForCrop`, `specialtyIdentityGates`).
- **Scheduler / Night caller.** None — discovery is an agent-round read. The identity
  gates it describes are consumed later by the planting work-order path
  (`tools/registry-work-order-planting.ts:723,740,814,821,1272`) and by the Night market
  system (`engine/market-system.ts:1022`).
- **Persisted state + invariants.** `field.cropStand.cropId` is the persisted identity
  key (`engine/state/field-state.ts`); `assertStateInvariants`
  (`engine/state/invariants.ts:89`) and catalog-reference checks
  (`engine/state/catalog-reference.ts`) validate ids at commit boundaries.
- **Observation / alert.** `get_field_status` publishes `crop.id`, `stage`,
  `predictedFloweringDay` (`:303`, `:312-314`). `get_crop_guide` publishes GDD target and
  generic stages (`:787`, `:824-876`) — F-CORN-04 is the missing structured window.
- **Ledger / NAV settlement.** No direct posting. Identity economics settle downstream
  through `identityPreservedSettlementCents`
  (`engine/specialty-contracts.ts:318`, live at `tools/registry/markets-specialty.ts:1108`)
  and the graded sale paths of stage 10.
- **Exact symbols.** `catalog/crops.ts:10,165`; `catalog/schemas.ts:43`;
  `catalog/seed-populations.ts:82,207`; `engine/varieties.ts:29,100`;
  `engine/specialty-contracts.ts:273,318,503,538,584,760`; `tools/registry/observability.ts:182,774`.

## Gate assessment

Exposed ✓ · Reachable ✓ · Executed ✓ (dispatcher read path) · Effective ✓ (distinct ids
and SKUs resolve; gates have callers) · Observable+recoverable ✓ (F-CORN-04 partial) ·
Settled+durable ✓ (identity persists on stand/lot) · Repeatable+economical — not
runtime-probed.

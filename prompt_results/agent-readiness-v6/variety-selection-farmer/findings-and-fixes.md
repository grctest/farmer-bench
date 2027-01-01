# Findings and fixes

Re-derived **2026-12-29** from current source for
`prompts/scenario-prompts/56-variety-selection-farmer.md`.

Evidence classes: `source-verified` for all static claims; two pure, non-mutating boundary reads
(`exportToolSchemas` / `validateToolArgs`) are marked `runtime-probed (pure boundary read)` and
establish only schema acceptance, not dispatcher, scheduler or economic behaviour. No fixed-seed
public-dispatcher probe was run. Severity scale: Critical → High → Medium → Low.

## Resolved since the prior pass (re-verified in source)

| id | Prior status | Current source evidence |
|---|---|---|
| VS-02 (High) | fixed | `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder` now enumerates free machines/operators, activates a capable pair, and falls back to `queueWorkOrder(order,'phase_capacity')`; `createPlantingWorkOrder` calls `maybeActivateCropWorkOrder(..., { requireRunnable: true })` (`registry-work-order-planting.ts:1723`). |

VS-01 is only **partially** addressed: `get_variety_ranking` accepts `fieldId` and applies
`soilClassYieldMultiplier` at the tool layer (`observe.ts:1760`), but `rankVarieties` still takes
only `cropId`, `remainingSeasonGdd` and `frostRisk` and no ranking decision is persisted. Kept open
below.

## Open findings

### VS-01 — Ranking is per-crop maturity/cold only; no field-stress/market input, no persisted decision (Medium)

- **Where:** `src/farmbench/engine/varieties.ts#rankVarieties` (line 255),
  `#rankVarietiesCanonical` (336); `src/farmbench/tools/registry/observe.ts#observeToolEntries`
  `get_variety_ranking` (1702, handler 1713–1795).
- **Current behaviour:** the only per-field input is `field.soilClass` folded at the tool layer.
  Compaction, stone load, lime status, water, disease pressure and market destination
  (`get_specialty_terms` `approvedSkuIds` / premium, `get_market_offers`) are not consumed, and the
  chosen ranking is not persisted (a pure read).
- **Effect:** a variety "fit" edge cannot be expressed in one call; the agent must cross-reference
  `get_field_status`, `get_soil_status` and `get_specialty_terms` by hand. Nothing records which
  ranking drove a planting.
- **Fix:** add optional `fieldStress` (compaction, stoneLoad, lime, water) and `destination`
  (programme approved seeds/premium) inputs to `rankVarietiesCanonical`/`get_variety_ranking` (or
  accept and document that the call is soil-class-only), and persist a small
  `varietyRankingDecision` keyed by year/field when a planting is created.
- **Positive regression:** with a class-B field, `get_variety_ranking` reports
  `assumptions.soilClassYieldMultiplier === 0.85` and every `expectedYieldFactor` scaled by 0.85.
- **Negative regression:** passing a destination programme must not be silently ignored — it is
  either consumed or echoed in `ignoredArgs`.

### F-VS-01 — `get_variety_ranking` provider schema strips `remainingGdd` and `frostRisk` (High)

- **Where:** `src/farmbench/tools/registry.ts#READ_ARG_ALLOWLIST` (305–334) and
  `#readToolArgKeys` (352–392), applied by `#fallbackInputSchema` (449–469) to the `get_variety_ranking`
  entry (`observe.ts:1702`).
- **Observation (`runtime-probed (pure boundary read)`):**
  - `validateToolArgs(findTool('get_variety_ranking'), { crop_id:'corn', remainingGdd:900 })` →
    `ok:false`, "must NOT have additional properties";
  - same for `{ crop_id:'corn', frostRisk:0.2 }`;
  - `{ crop:'corn' }` → rejected; `cropId` / `crop_id` → accepted; `field_id` / `fieldId` → accepted.
- **Effect:** the handler's explicit-assumption branch (`observe.ts:1715–1745`, `assumptions.remainingGdd`
  and `assumptions.frostRisk`) is unreachable from the provider surface. The description advertises
  "supplied remainingGdd/frostRisk override those assumptions" while the closed schema rejects them.
  The agent silently falls back to the calendar/forecast defaults.
- **Fix:** give `get_variety_ranking` a hand-written closed schema (crop/cropId/crop_id, fieldId/field_id,
  remainingGdd, frostRisk) or add the keys to the read-tool allowlist so the provider surface matches
  the handler; also allow the documented `crop` alias.
- **Positive regression:** `validateToolArgs` accepts `{crop_id:'corn', remainingGdd:900, frostRisk:0.2}`;
  the handler echoes both in `assumptions`.
- **Negative regression:** unknown keys still fail with "additional properties"; a read tool must not
  accept an arbitrary caller-priced field.

### F-VS-02 — `get_soil_report` field-scoped call rejected by the provider schema (High)

- **Where:** `src/farmbench/tools/registry/observe.ts` `get_soil_report` (976–...; handler reads
  `fieldId`/`field_id` at 988) + `registry.ts#readToolArgKeys`.
- **Observation (`runtime-probed (pure boundary read)`):**
  - `validateToolArgs(get_soil_report, {field_id:'F1'})` → `ok:false` ("additional properties");
  - the exported schema has only `cursor, days, from_day, limit, mode, to_day, year_index, zone_id`;
  - the `get_soil_status` alias does accept `field_id` (its description names `fieldId`).
- **Effect:** the primary soil read cannot be scoped to a field through the provider schema, so
  per-field soil-test history from `get_soil_report` is unreachable; only `get_field_status` (pH,
  texture) or the `get_soil_status` alias work.
- **Fix:** add "Optional fieldId/field_id returns one field" to the `get_soil_report` description,
  or declare an explicit schema; keep `get_soil_status` as the alias.
- **Positive regression:** `validateToolArgs(get_soil_report,{field_id:'F1'})` passes and returns one field.
- **Negative regression:** an unknown field returns `VALIDATION_ERROR` ("field does not exist") rather
  than silently returning every field.

### F-VS-03 — Refuge compliance rests entirely on caller-supplied acre numbers (High)

- **Where:** `src/farmbench/tools/registry/inputs.ts` `order_input` refuge args →
  `src/farmbench/engine/input-market.ts#refugeOrderGate` (1252–1333) and `#placeInputOrder` (635,
  `specialtyIdentity`); settlement reads the same persisted numbers in
  `tools/registry/markets-specialty.ts#deriveIdentityRecord` (280–370). The plant-time path
  `createPlantingWorkOrder` (1679–1720) also calls `seedOrderRefugeCheck`, though the provider
  schema for `plant_field` currently rejects refuge args.
- **Current behaviour:** on the first seed order for a refuge-requiring programme there is no
  persisted identity, so `refugeOrderGate` uses `attested.refugeAcres` / `attested.refugeTotalAcres`
  from the caller. `placeInputOrder` then stores those numbers on the scheduled lot's
  `specialtyIdentity`, and every later order/settlement treats them as the persisted truth.
- **Effect:** a caller can satisfy a signed refuge obligation (and the settlement gate) with
  arbitrary acreage numbers; no field, crop, or planted refuge cover is validated. The published
  "refuge acres are persisted through order_input" posture is honest about persistence but does not
  make the refuge real.
- **Fix:** record refuge against an actual field/acres (e.g. require a refuge field/zone record with
  a non-host crop) or check a persisted refuge cover/acreage source at `refugeOrderGate` and at
  settlement; echo any unattached caller numbers in `ignoredArgs`.
- **Positive regression:** sign an ip_corn contract, order seed with `{refugeAcres:20, refugeTotalAcres:100}`
  and no matching planted refuge field → `REFUGE_REQUIRED`, not `OK`.
- **Negative regression:** after a real refuge field/zone is recorded, the order and settlement pass
  and `refugeComplianceMet` is true.

### F-VS-04 — Repeated stewardship fine for one saved-trait breach (Medium)

- **Where:** `src/farmbench/tools/registry-work-order-planting.ts:1220`,
  `src/farmbench/tools/registry-work-order-activation.ts:734`,
  `src/farmbench/tools/registry/inputs.ts:541` (`relicense_seed`),
  `src/farmbench/engine/specialty-contracts.ts#postStewardshipFine` (646, no once-key).
- **Effect:** a failed plant and a later activate/`relicense_seed` each post the 50,000-cent fine, so an
  agent that follows `enablingTool: 'relicense_seed'` pays twice for the same breach.
- **Fix:** key the fine once per seed lot (e.g. an application/ledger marker
  `stewardship_fine:<seedLotId>`) or charge only in `relicense_seed` and make the refusal paths
  read-only.
- **Positive regression:** the first unlicensed plant attempt posts 50,000c; the retry and the
  relicense charge nothing further for that lot.
- **Negative regression:** relicensing a never-fined lot still charges the 50,000c fine once.

### F-VS-05 — `order_input` refuge readout ignores persisted refuge state (Medium)

- **Where:** `src/farmbench/engine/input-market.ts#placeInputOrder` (the `seedOrderRefugeCheck`
  call around 985–1000 passes only `refugeAcres`/`refugeTotalAcres`, no `state`/`productId`/`policy`).
- **Effect:** when a signed programme required refuge and the real persisted gate passed, the response
  still reports `refugeChecked:false, refugeCompliant:null` because the reporting helper never saw the
  state. The agent cannot tell the gate was enforced.
- **Fix:** call `seedOrderRefugeCheck({policy:'strict', state, productId, ...})` or spread the
  `refugeOrderGate` result (`required`, `compliant`) into the order response.
- **Positive regression:** with a signed refuge programme and persisted compliant refuge, the order
  response reports `refugeCompliant:true` (and `required:true`).
- **Negative regression:** with a shortfall the order returns `REFUGE_SHORTFALL` and no scheduled item,
  no ledger posting and no cash debit.

### F-VS-06 — `supplierOrderFill` has no production caller (Low)

- **Where:** `src/farmbench/engine/input-market.ts#supplierOrderFill` (144); only referenced by
  `tests/unit/engine/input-macro-stockout.test.ts`.
- **Effect:** the published helper is dead; the live path uses `inputAvailability` +
  `supplierConstrainedQuantity` + `supplyShockRationingPct` inline.
- **Fix:** call `supplierOrderFill` from `placeInputOrder` in place of the inline min/floor, or remove
  it from the public engine surface.
- **Positive regression:** an oversize order above `INPUT_STOCK_CAPS` still returns `PARTIAL_FILL`.
- **Negative regression:** an order at/below stock with 100% availability fills fully.

### F-VS-07 — Order-side refuge docstring contradicts the live hard gate (Low)

- **Where:** `src/farmbench/engine/input-market.ts#seedOrderRefugeCheck` JSDoc (324–328) says
  "Order-side only — it checks and reports; the planting-side block is owned by planting activation".
- **Effect:** `placeInputOrder` (line 635) and `createPlantingWorkOrder` both hard-gate on
  `refugeOrderGate`, so the comment is stale.
- **Fix:** update the comment to describe the fail-closed gate.

### F-VS-08 — `varietyOrderAvailability` sell-out branch unreachable through `order_input` (Low)

- **Where:** `src/farmbench/catalog/varieties.ts#varietyOrderAvailability` (189+);
  `src/farmbench/tools/registry/inputs.ts` `order_input` (226) passes only `varietyId` and `orderDay`.
- **Effect:** `demandIndex` always defaults to 0.5 and `availableUnits` to infinity, so the
  `demand >= 0.95 && orderDay > 120` stock-out branch and the per-SKU stock cap are dead through the
  tool. The availability test is also day-only, not year-scoped.
- **Fix:** derive a deterministic demand/availability from state (supplier stock, programme
  popularity) and include the year index, or delete the dead branch.
- **Positive regression:** a hot SKU after day 120 returns `STOCK_OUT` from `order_input`.
- **Negative regression:** a normal SKU on day 50 returns the early-order discount in `varietyAvailability`.

### F-VS-09 — Zoned settlement omits variety stress-trait reweighting (Low)

- **Where:** `src/farmbench/engine/crop-zones.ts` applies `varietyYieldFactor` and `varietyId`
  (519, 548, 572) only; `src/farmbench/engine/crop-completion.ts#resolveVarietyTraits` computes
  drought/disease tolerance (870) and reweights sensitivities (1075–1100) for whole-field stands.
- **Effect:** on a field with management zones (`field.zones` present), a variety's drought and
  disease resistance do not reweight stress; the same variety behaves differently by field shape.
- **Fix:** resolve variety traits in `crop-zones.ts` and apply the same water/pest weight scaling, or
  explicitly document the divergence.
- **Positive regression:** a drought-tolerant variety on a zoned field loses less yield under water
  stress than on the equivalent whole field.
- **Negative regression:** a variety with no traits keeps the baseline weights on both paths.

### F-VS-10 — `v6.logistics.pendingInputs` counts the wrong scheduled kind (Low)

- **Where:** `src/farmbench/engine/observe.ts#v6ObservationViews` (460–465) filters
  `item.kind === 'input_order' || item.kind === 'fuel_delivery'`; actual input deliveries are kind
  `input_delivery` (`engine/input-market.ts#placeInputOrder`). The top-level
  `Observation.pendingInputs` (`observe-views.ts:7011`) correctly uses `input_delivery`.
- **Effect:** the v6 logistics slice always reports `pendingInputs: 0` for seed/input orders.
- **Fix:** filter `input_delivery` in `v6ObservationViews`.
- **Positive regression:** an `order_input` order increments `v6.logistics.pendingInputs` to 1.
- **Negative regression:** delivery removes it.

## Regression-scenario convention

All regressions above are proposed as source-unit tests in the existing suites
(`tests/unit/engine/input-macro-stockout.test.ts`, `tests/unit/engine/soil-grading.test.ts`,
`tests/unit/engine/varieties.test.ts`, `tests/unit/tool-schema-parity.test.ts`). None were run in this
pass (audit constraint: no `bun test`).

## Implementation status (remediation pass, 2026-12-31)

Every open finding was re-derived against current source before editing. Four had already been
remediated by earlier seed/soil passes; the rest were fixed at the root cause. All findings are
**Implemented and verified** unless noted.

| id | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| VS-01 | Medium | Implemented and verified | `src/farmbench/engine/varieties.ts` (`VarietyFieldStress`, `VarietyDestinationFit`, `fitAdjustedChoice`, `rankVarietiesCanonical`); `src/farmbench/tools/registry/observe.ts` (`get_variety_ranking` schema + field-stress/destination folding + `assumptions.fieldStress/destination`); `src/farmbench/engine/state/types.ts` (`VarietyRankingDecisionState`, `ExtendedSystemsState.varietyRankingDecisions`); `src/farmbench/tools/registry-work-order-planting.ts` (`recordVarietyRankingDecision` on whole-field and zoned planting); `src/farmbench/tools/input-schema-fallbacks.ts` (`AUDITED_TOOL_ARG_KEYS.get_variety_ranking`); `lat.md/enterprise-economics.md` | `tests/unit/agent-readiness-v6-variety-selection-farmer.test.ts` VS-01 cases: class-B 0.85 scaling, stress penalty, destination echo/rejection, persisted `varietyRankingDecisions` decision. |
| F-VS-01 | High | Implemented and verified | `src/farmbench/tools/registry/observe.ts` (`get_variety_ranking` explicit closed `schemaWithExtraArgs` with `remainingGdd`, `frostRisk`, `crop`/`cropId`/`crop_id`, `fieldId`/`field_id`, `fieldStress`, `destination`); `src/farmbench/tools/input-schema-fallbacks.ts` (audited args) | Boundary reads: `validateToolArgs(get_variety_ranking, {crop_id:'corn', remainingGdd:900, frostRisk:0.2})` now `ok:true`; unknown key still `additional properties`; handler echoes `assumptions.remainingGdd`/`frostRisk`. |
| F-VS-02 | High | Implemented and verified (already present) | `src/farmbench/tools/registry/observe.ts` (`get_soil_report` `schemaWithExtraArgs` with `fieldId`/`field_id`, `stalenessRule`; unknown field returns `VALIDATION_ERROR`) | Boundary read `validateToolArgs(get_soil_report, {field_id:'F1'})` `ok:true`; test asserts scoped OK and unknown-field `VALIDATION_ERROR`. |
| F-VS-03 | High | Implemented and verified | `src/farmbench/engine/input-market.ts` (`plantedRefugeAcresForProduct`, `refugeOrderGate` now rejects a compliant-looking attestation not backed by planted non-host cover and echoes `ignoredArgs`); `src/farmbench/engine/input-market.ts` JSDoc; `src/farmbench/tools/registry/inputs.ts` still forwards verified acres | Tests: unbacked `refugeAcres:20/refugeTotalAcres:100` → `REFUGE_REQUIRED`; planted soybean refuge → `OK`; shortfall → `REFUGE_SHORTFALL` with no scheduled item / ledger / cash change. `tests/strict-policy-gates.test.ts` and SSR-02 updated to the planted-cover contract. |
| F-VS-04 | Medium | Implemented and verified (already present) | `src/farmbench/engine/specialty-contracts.ts#postStewardshipFine` once-key; callers `registry-work-order-planting.ts` and `registry-work-order-activation.ts` use `saved-trait-seed-fine:<lotKey>`; `registry/inputs.ts#relicense_seed` uses the same key | Test `F-VS-04` asserts a second post for the same once-key reports `alreadyPosted` and adds no ledger row; SSR-03 exercises plant/relicense. |
| F-VS-05 | Medium | Implemented and verified | `src/farmbench/engine/input-market.ts#placeInputOrder` calls `seedOrderRefugeCheck({policy:'strict', state, productId, ...})` for refuge-requiring programmes and returns `refugeRequired`, `refugeCode`, `refugeRequiredPct` | Test: a backed refuge order returns `refugeChecked:true`, `refugeCompliant:true`, `refugeRequired:true`. |
| F-VS-06 | Low | Implemented and verified (already present) | `src/farmbench/engine/input-market.ts#placeInputOrder` calls `supplierOrderFill` for the order-level fill; `inputAvailability` also delegates to it | Test: an order above the 20,000,000 seed cap returns `PARTIAL_FILL` with `fulfilledQuantity:20000000`; `input-macro-stockout.test.ts` passes. |
| F-VS-07 | Low | Implemented | `src/farmbench/engine/input-market.ts#seedOrderRefugeCheck` JSDoc now describes the fail-closed gate, not "order-side only" | Source-verified; no runtime branch affected. |
| F-VS-08 | Low | Implemented and verified | `src/farmbench/catalog/varieties.ts` (`varietyOrderDemandIndex`, `varietyOrderAvailability` `yearIndex` + deterministic demand); `src/farmbench/tools/registry/inputs.ts` passes `yearIndex`, deterministic demand and supplier stock | Test: hot `corn_full_110rm` on day 150 returns `STOCK_OUT`; cool `corn-105rm` on day 150 orders `OK`; early day-30 call keeps discount. |
| F-VS-09 | Low | Implemented and verified | `src/farmbench/engine/varieties.ts#varietyStressSensitivities` shared helper; `src/farmbench/engine/crop-zones.ts#plantZone` resolves `resolveVarietyTraits` and writes sensitivities; `src/farmbench/engine/crop-completion.ts` uses the shared helper | Test: zoned `corn-115rm` stand has lower water sensitivity than the neutral zone stand. |
| F-VS-10 | Low | Implemented and verified (already present) | `src/farmbench/engine/observe.ts#v6ObservationViews` filters `input_delivery` | Test: `buildObservation(order_input state).v6.logistics.pendingInputs === 1`. |

### Intentional behavior changes

- Ordering trait seed with a refuge obligation now requires an actual planted non-host refuge field
  (live stand or active planting order) backing the attested acres. Caller numbers with no planted
  cover return `REFUGE_REQUIRED` and are echoed in `ignoredArgs`.
- `get_variety_ranking` with `fieldId` now folds the field's persisted stress (compaction, stone,
  stale lime, water shortfall) into `expectedYieldFactor` and reports it under `assumptions.fieldStress`.
- A variety SKU with deterministic dealer demand >= 0.95 sells out after day 120 through
  `order_input` (the previously dead sell-out branch).
- Planting persists `extendedSystems.varietyRankingDecisions[yearIndex:fieldId]`.

### Verification commands (narrow)

- `bun test tests/unit/agent-readiness-v6-variety-selection-farmer.test.ts` — 15 pass, 0 fail.
- `bun test tests/unit/engine/crop-zones.test.ts` — 14 pass, 0 fail.
- `bun test tests/unit/engine/input-macro-stockout.test.ts` — 12 pass, 0 fail.
- `bun test tests/unit/engine/specialty-input-depth.test.ts` — 10 pass, 0 fail.
- `bun test tests/strict-policy-gates.test.ts` — 8 pass, 0 fail.
- `bun test tests/unit/agent-readiness-v6-seed-supply-refuge-farmer.test.ts` — 27 pass, 0 fail (SSR-02 updated to the planted-refuge backing contract; SSR-14 updated to the SSH-01 rationing contract where substitute recovery recovers a share of the shortfall and the order is a `PARTIAL_FILL`).
- `bunx biome check <13 touched files>` — 0 errors (warnings only).
- `lat check` — no new errors from the touched lat sections (pre-existing repo-wide errors remain).

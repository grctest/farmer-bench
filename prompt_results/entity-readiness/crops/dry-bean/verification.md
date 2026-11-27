# Verification — `dry_bean` individual-entity audit

## Scope contract compliance

- Read the full prompt `plan-prompt/crops-10-dry-bean.md`; worked only inside `/workspace/farmer-bench`; no web/network.
- Read all non-test `lat.md/*.md` (excluded `lat.md/tests/**` and `lat.md/.cache/**`) plus root `README.md` and `CHANGELOG.md`. Current map used: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`. `plans/` and `deferred/` were not used for status.
- Source-first: findings were formed from current `src/` before consulting any prior audit; prior reports were not consulted for status in this audit (only the sibling deliverable format was inspected).
- No source, tests, catalogs, configuration or `lat.md/` files were modified; no sibling folders were touched.
- Did **not** run `bun test`, the full check chain, or any live provider. No dispatcher probe was performed: runtime is **not re-probed**.

## Persona, seed, ruleset, horizon

- Seed **3**, ruleset `standard`, canonical standard opening, horizon 365 days / one crop year; a second season was examined analytically for rotation memory only.
- Published reference (`docs/reference/scripted-year-baseline.json`, committed artifact): seeds 1–3 = −2,103,118 / −2,968,792 / +431,722 cents; only seed 3 profitable. This is a generic scripted reference — the shipped scripted driver has **no `dry_bean` path** and cannot establish dry-bean profitability.

## Evidence classes used

- **source-verified** — direct reading of current `src/farmbench/**` symbols and callers; the majority of claims here.
- **committed-artifact** — dated catalog JSON (`dry_bean.json`, `grain-handling.json`, `markets.json`, `equipment.json`) and the reference baseline artifact.
- **historical** — prior audit IDs/probes only; not used to establish current status.
- **runtime-probed** — none in this audit. Any sentence that could read as a runtime success is explicitly qualified as source-only.

## Seven-gate coverage (aggregate)

| Gate | Result | Notes |
|---|---|---|
| Exposed | PASS | All named tools have one registry entry, correct phase/domain, provider-visible schema; uniqueness asserted at `tools/registry.ts:432-441`. |
| Reachable | PASS | Reads are phase `*`; mutations bind resources or queue with `enablingTool`; no hidden livestock prerequisite; standard opening supplies field, cash and machinery. |
| Executed | PASS | `validateToolArgs` → `normalizeToolArgKeys` → `invokeTool` → real handler; work orders execute in `runScheduler`; Night runs in fixed system order. |
| Effective | PARTIAL | Core physics/settlement live; DB-01/02/03/04/06/07/09/10 are real effectiveness gaps. |
| Observable & recoverable | PARTIAL | `get_field_status`/`get_storage_status`/`buildObservation` rich; `get_crop_guide` generic (DB-05); rejection codes specific and non-destructive. |
| Settled & durable | PASS | `postLedgerEntry` balanced postings, inventory/receivables/NAV buckets, `assertStateInvariants` each tick and at persistence boundaries. |
| Repeatable & economical | PARTIAL (technical) / NOT VERIFIABLE (economic) | Source-level second season and guard paths described; no authorized fixed-seed dry-bean run. |

## Trace-chain completeness

Every stage document records: public tool/action + exact schema, registration/availability predicate, handler, engine mutation, scheduler/Night caller, persisted state + invariants, observation/alert, ledger/NAV settlement, exact source symbols with `file:line`, evidence class, and a stage verdict. The chain followed throughout:

`TOOL_REGISTRY` (`tools/registry.ts:380-429`) → `providerVisibleTools` (`:519-522`) / `exportToolSchemas` (`:586-609`) → `availableToolsForState` (`:498-517`) → `validateToolArgs` (`runner/tool-validation.ts`) / `normalizeToolArgKeys` (`tools/registry-types.ts:208-235`) → `invokeTool` (`runner/dispatcher.ts:798-820,881+`) → handler → engine mutation → `runTick`/scheduler/Night (`engine/tick.ts:80-105`; `engine/systems.ts:166-207`) → observation (`engine/observe.ts:1669`) → ledger/scoring (`engine/ledger.ts:132`; `engine/scoring.ts:813`) → invariants (`engine/state/invariants.ts:89`).

## Named-symbol audit results (§4 cross-check)

| Required symbol | Result |
|---|---|
| `catalog/crops.ts#loadCropCatalog`, `catalog/schemas.ts#CROP_IDS`, `catalog/seed-populations.ts#seedPopulationForCrop` | PASS — dry_bean resolvable, 105,000 seeds/ac, 0.875 stand, 60 lb/bu profile present |
| `engine/timing-curves.ts#PLANTING_SLOPES#soilTemperatureGate#FINAL_PLANTING_DAYS` | PASS — May window, 10 °C gate, day 170 live and consumed |
| `engine/phenology.ts#createCropStand`, `engine/yield.ts#WATER_STRESS_KY#waterStressFactor`, `engine/crop-nutrients.ts#applyCropNutrientUptake`, `engine/nutrient-demand.ts#cumulativeBetaUptake`, `engine/crop-quality.ts#rotationPathogenPressure` | PARTIAL — stand/uptake live; Ky and cross-crop pathogen pressure not dry-bean applicable |
| `engine/harvest.ts#harvestToInventory#moistureDiscountCents`, `engine/harvest-moisture.ts#estimateFieldHarvestMoisturePct`, `engine/drying.ts#estimateDrying#safeStorageMoisture#mycotoxinRiskIndex`, `engine/crop-quality.ts#advanceStoredCropQuality`, `engine/storage-logistics.ts#binMixingSpoilageShare#siloHeatingRisk` | PASS — 16–22% moisture path and Night rot persist; 35 °C ceiling absent (DB-02) |
| `engine/market-sale-paths.ts#settledLotPriceCents#GRADE_DISCOUNTS`, `engine/elevator.ts#buildSettlementTicket`, `tools/registry.ts#exportToolSchemas` | PASS — all live outlets pay settled truth; no caller grade/price override |
| `engine/tick.ts#runTick`, `engine/observe.ts#buildObservation`, `engine/ledger.ts#postLedgerEntry`, `engine/scoring.ts#scoreFarmRun`, `engine/state/invariants.ts#assertStateInvariants` | PASS — lot/quality/receivable/NAV survive ticks and year boundary |

## Explicit non-claims

- No claim that a fixed-seed dry-bean dispatcher run succeeded, settled cash or reached terminal NAV.
- No claim that dry beans are profitable; generic reference profitability is not entity-specific.
- No claim that the 35 °C drying-air ceiling, the `storage_sensitive` flag, the sunflower Sclerotinia penalty or the dry-bean fungicide window currently change cash or NAV — each is a documented source-verified gap.
- No claim from committed artifacts that today's source behaves identically at runtime; artifacts are dated evidence only.

## Final verdict

- **Overall: Partially functional**
- **Technical support: mostly supported with dry-bean-specific gaps**
- **Economic viability: Not verifiable (source-only)**

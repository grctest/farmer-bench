# Findings and fixes — variety-selection farmer (v3)

All findings below were re-derived from the current tree and fresh seed-1 dispatcher probes. There is no v1/v2 `variety-selection-farmer` folder, so there are no legacy finding IDs to restate; the Status column records how each item relates to the verified post-v2 current state. "Probe" means reproduced through `createRun({seed:'1'})` → `createSession` → `invokeTool`; "code-read" means confirmed by direct source inspection.

## Severity-ranked findings

### V-12 — Critical — still-open — No profitable year; matched planting loses more than idling

- Evidence (probe): four full 365-day `scoreFarmRun` runs on seed 1 — no plant −5,407,987c; `corn-95rm` −5,793,255c; `corn-105rm` −5,824,161c; `corn-115rm` −5,878,352c. Best match is **385,268c worse than doing nothing**. Reference baseline seed 1 = −5,634,594c (`docs/reference/scripted-year-baseline.json`).
- Why: fixed household/rent, seed, and harvest costs swamp the yield gain; `scripts/check-reference-year.ts` verifies but does not enforce a profit floor, and `lat.md/agent-readiness#Final remediation pass` defers fixed-cost/yield calibration pending external data.
- Fix: supply external economic calibration for fixed costs and yields, then add a profitability floor to `scripts/check-reference-year.ts` and `src/farmbench/validity/baselines.ts#evaluateBaselineReleaseGate`. Do not patch constants arbitrarily. After calibration, re-probe the matched vs no-plant delta.

### V-03 — High — NEW — Ranking tool's decisive inputs are not exposed

- Evidence (probe): `get_variety_ranking({crop:'corn'})` → `VALIDATION_ERROR: remaining season GDD must be finite and non-negative`. `grep` finds `remainingGdd`/`frostRisk` only in the tool and engine signature.
- Source: `src/farmbench/tools/registry/observe.ts:1275-1281` (defaults `NaN`), `src/farmbench/engine/varieties.ts:108-115` (`RangeError` on non-finite).
- Fix: derive both values from calendar + crop `gdd` target + forecast in the tool when omitted; add a `remainingSeasonGdd`/`frostRisk` view to `buildObservation` (`src/farmbench/engine/observe.ts:643-683`). Keep explicit overrides for tests.

### V-04 — High — NEW — Two disjoint variety vocabularies; catalog ranker is dead code

- Evidence (code-read + probe): `get_variety_ranking` ranks only 6 engine `VARIETIES` (`src/farmbench/engine/varieties.ts:24-91`); the 5 catalog SKUs in `src/farmbench/catalog/data/varieties/varieties.json` are what `order_input` (`src/farmbench/tools/registry/inputs.ts:77-133`) and `plant_field` (`src/farmbench/tools/registry-work-order-planting.ts:162-190`) accept. `rankCatalogVarieties` (`src/farmbench/catalog/varieties.ts:224-281`) has zero `src/` callers.
- Fix: unify the ranker — merge engine and catalog SKUs, or route the tool through `rankCatalogVarieties`; add a catalog-SKU ranking test so the "purchasable = rankable" invariant is enforced.

### V-05 — High — NEW — Catalog-variety traits inert at settlement; catalog SKUs zeroed on seed 1

- Evidence (probe, same field/rate/date): engine `corn-95rm` → `seedQuality 0.6437`, `yieldPotentialPerAcre 83.72`; catalog `corn_early_95rm` → `0 / 0`; catalog `corn_full_110rm` → `0 / 0`.
- Source: `src/farmbench/engine/crop-completion.ts:453` resolves traits via engine-only `varietiesForCrop`; `:468` (cold germination) and `:538-545` (drought/disease sensitivity) receive `undefined` for catalog ids. `varietyYieldFactor`/`varietyGddTarget` still flow from `:390-397`.
- Fix: build one `resolveVarietyTraits(id, cropId)` helper that checks catalog SKUs first and maps `yield_potential_pct`, `disease_resistance_pct`, `maturity_offset_days` onto the settlement inputs; use it in `crop-completion.ts:450-455` and in the plant effect builder. Add a parity test: same-maturity engine and catalog early SKU settle the same cold-seedbed seed quality.

### V-06 — High — NEW — Refuge shortfall is notice-only; promised planting-side block absent

- Evidence (probe): order with `refugeAcres: 2, refugeTotalAcres: 40` → `OK` + `SEED_REFUGE_SHORTFALL` "planting-side block applies at planting"; the subsequent `plant_field` succeeded. `grep -i refuge` in the planting tool, `crop-completion.ts`, and `crop-operations.ts` → zero matches.
- Source: `src/farmbench/engine/input-market.ts:781-813` (notice), `src/farmbench/engine/specialty-contracts.ts:224-242` (`REFUGE_REQUIRED_PCT = 0.2`, correct helper).
- Fix: persist `refugeAcres/refugeTotalAcres` on the scheduled order and the plant `effectData`; gate `activate_work_order` and `plant_field` on `refugeComplianceMet`, returning `REFUGE_SHORTFALL` with `enablingTool: 'order_input'`. Remove the misleading notice once the gate exists.

### V-01 — High — NEW — `get_field_status` omits class, compaction, stone load

- Evidence (probe): row contains water/temp/GDD/crop/history/plough/zones/prescriptions/sensor; raw field has `soilClass: 'B'` and no `compaction`/`stoneLoad` keys.
- Source: `src/farmbench/tools/registry/observability.ts:158-192`. Class is available only via `get_soil_report` (`src/farmbench/tools/registry/observe.ts:935-945`).
- Fix: add `soilClass`, `soilClassYieldMultiplier`, `compaction: ?? null`, `stoneLoad: ?? null` to the row; test both a bare and a fully-seamed field.

### V-02 — Medium — NEW — No per-field stress history

- Evidence: `get_field_status` history entries are `{cropId, yearIndex, yieldPerAcre}` only (`src/farmbench/tools/registry/observability.ts:171-177`); `buildObservation` has no stress-history view.
- Fix: surface the `soilMemoryYieldFactor` inputs (`src/farmbench/engine/yield.ts:209-218`) as a bounded `soilMemory` observation, without publishing hidden per-day truth.

### V-07 — Medium — NEW — Seed stock cap non-binding

- Evidence (probe): 25,000,000-seed order → `INSUFFICIENT_FUNDS` (18,000,000c vs 9,999,820c cash), no fill/rationing code.
- Source: `src/farmbench/engine/input-market.ts:234-245` (`INPUT_STOCK_CAPS.seed = 20_000_000`), cash check precedes cap in `placeInputOrder`.
- Fix: evaluate `supplierOrderFill`/cap before the cash gate, or lower the cap into the reachable range; document the intended reachability.

### V-08 — Medium — NEW — Seeding rate not published; under-seeded orders settle near-zero

- Evidence (probe): 200 seeds / 40 ac → `populationFactor 0.000149`, `yieldPotentialPerAcre 0.0115`, `OK`.
- Source: `src/farmbench/tools/registry-work-order-planting.ts:303-304`; `get_crop_guide` has no seed rate (`src/farmbench/tools/registry/observability.ts:1035-1054`); rate is 33,500 seeds/ac (`src/farmbench/catalog/seed-populations.ts:186-197`).
- Fix: add `seedRatePerAcre`/`recommendedSeedUnits` to `get_crop_guide` and warn/reject below-band `populationFactor` in `createPlantingWorkOrder`.

### V-09 — Low — NEW — `LICENSE_REQUIRED` lacks recovery hint

- Evidence (probe): response data `{seedLotId, fineCents, reason}` only.
- Source: `src/farmbench/tools/registry-work-order-planting.ts:410-418`, `src/farmbench/tools/registry-work-order-activation.ts:341-350`.
- Fix: add `enablingTool: 'relicense_seed'` to both responses.

### V-10 — Medium — NEW — Lime staleness advisory-only

- Evidence (code-read): `limeStaleStatus` callers are a re-export (`src/farmbench/engine/soil.ts:1047`) and the observe tool (`src/farmbench/tools/registry/observe.ts:963`). Settlement at `src/farmbench/engine/crop-completion.ts:427` uses `soilClassYieldMultiplier(field.soilClass)` only.
- Fix: apply `ceilingDragRetained` in settlement (e.g. pass lime state into the class multiplier) with a stale-vs-fresh yield test.

### V-11 — Medium — NEW — Stone damage is harvest-time, root-crop-only, and stone load is invisible

- Evidence (code-read): `stoneDamageProbability` is used only at `src/farmbench/engine/crop-completion.ts:1081-1095` under `STONE_SENSITIVE_CROPS` (potato/sugar beet), gated on `rockOutcome.damageCostCents > 0`; stone load appears in tools only as a planting warning (`src/farmbench/tools/registry-work-order-planting.ts:634-637`).
- Fix: add an establishment roll for stone-sensitive ground and publish `stoneLoad` in field reads.

## Current-state context (verified, not blindly trusted)

- Post-v2 fixes that are present and working: work-order bind-or-queue and seed-consumption guard (`src/farmbench/tools/registry-work-order-planting.ts:303-353`), settled-sale path, domain-rejection result codes, saved-seed licence seam, `pendingInputs` and opportunity slices in `buildObservation` (`src/farmbench/engine/observe.ts:740,1142,1162`). None of them close V-01 through V-11.
- Open-by-design items carried into this audit: profitability floor / fixed-cost and yield calibration (V-12) and advisory-only seams (V-10, V-11) require external data or a product decision, consistent with `lat.md/agent-readiness#Final remediation pass` and `lat.md/validity-evidence#Baselines`.
- Verified working with no fix required: variety-differentiated stand settlement, class-scaled yield potential, variety sensitivity reweighting for engine ids, supplier shock/ETA notices, seed deposits, saved-trait fine and relicense path, and relative full-year NAV ordering by variety fit.

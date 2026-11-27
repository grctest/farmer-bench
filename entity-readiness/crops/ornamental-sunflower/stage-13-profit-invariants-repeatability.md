# Stage 13 — Profit, invariants and repeatability

**Gate result:** Exposed ✓ (generic tick/NAV) · Reachable ✗ · Executed ✗ · Effective ✗ · Observable ✗ · Settled ✗ · Repeatable ✗ → **Not functional**; economic verdict **Not verifiable** (source-only).

## Persona

Seed `1`, `standard`, default opening, 365-day horizon; a second season would be required for repeatability. **source-verified** current code; **committed-artifact** reference figures from `README.md:3`. No fixed-seed ornamental season was run; **runtime-probed: none**.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| Fixed four-phase clock, 16-system tick order and invariants each tick | `tick.ts#CANONICAL_SYSTEM_ORDER:26-43`, `#runTick:80-106`, `assertStateInvariants:102-104` | source-verified | Repeatable ✓ (generic) |
| Seed/fertility/hive/hire/labour/cooler/packaging costs post for known crops | `registry-work-order-planting.ts#postPlantingSeedExpense:381`; `crop-operations.ts`; `labor-system.ts#dailyLaborCycle:134`; `equipment-acquisition.ts#leaseMachineCostCents:107`; `infrastructure-assets.ts:1393` | source-verified | Settled ✓ (generic) |
| NAV/scoring reconcile inventory, receivables, growing crops | `scoring.ts#computeNav:757`, `#scoreFarmRun:968`, `#navAssetTotalCents:1022`, `#navLiabilityTotalCents:1048`, `#terminalNavAssessment:1292` | source-verified | Settled ✓ (generic) |
| No ornamental enterprise: indicators return null (no SKU, no bunch price) | `economics.ts#cropEconomicIndicators:167`, `#grossRevenueCentsPerAcre:61`, `#seedCostCentsPerAcre:89` | source-verified | **Effective ✗** (SF-01/05/07) |
| Oilseed 25¢/lb × 2,200 lb/ac must not be counted as stem revenue | `catalog/data/crops/sunflower.json`; `markets.ts#marketCrop:535` | source-verified (source-derived arithmetic) | Effective ✗ (SF-07/09) |
| No hired-hive cost/benefit test exists for stems | `bees.ts#POLLINATION_CROP_HIVES:512`; `pollinationFactor:568` | source-verified | Effective ✗ (SF-06) |
| No second-season rotation/Sclerotinia persistence for the flower crop | `crop-quality.ts#refinedRotationQualityFactor:571`, `#rotationPathogenPressure:1220`; `crop-completion.ts:2394` | source-verified | Repeatable ✗ |
| Published whole-farm reference is not a flower result | `README.md:3` | committed-artifact | Economic **Not verifiable** |
| Guard paths fail safely generically but no flower alias guard exists | `dispatcher.ts:832`; `harvest.ts:538`; `market-sale-paths.ts:123`; `SF-09` | source-verified | Partial |

## Full trace

- **Public tool / action + schema.** A full ornamental season would use `get_crop_guide`, `get_field_status`, `order_input`, `plant_field`, `fertilise_field`, hive arrangement, a stem cut, cooling, graded bunch sales, `end_phase`/`end_day`. Only generic versions exist; the stem cut and bunch sale do not.
- **Registration / availability predicate.** `registry.ts:578,635,714,736`; `invokeTool:832` enforces phase/budget/idempotency/rollback. No flower path reaches them.
- **Handler.** Per-stage handlers in stages 1–12; no flower branch in `crop-completion.ts:2394`.
- **Engine mutation.** Generic completion and night passes run for existing crops only.
- **Scheduler / Night caller.** `tick.ts:26-43`; `scheduler/index.ts:234`; `labor-system.ts#runNightDomainPasses`.
- **Persisted state and invariants.** `FarmState.fields[].cropStand`, `inventory`, `ledger`, `market.prices`; `assertStateInvariants:102`, ledger balance and catalog-reference checks. No flower state.
- **Observation / alert.** `buildObservation:2280`; no per-cut revenue, hive benefit, cull share or margin for flowers.
- **Ledger / NAV settlement.** `postLedgerEntry:141`, `computeNav:757`, `scoreFarmRun:968` are live but have no flower sale/cost/asset to reconcile.
- **Exact symbols.** `tick.ts:26,80,102`; `scoring.ts:757,968,1022,1048,1292`; `economics.ts:61,89,167`; `bees.ts:512,568`; `crops/sunflower.json`; `README.md:3`.

## Defects

All 13 stages fail their flower-specific gate. SF-01…SF-09 are core-loop blockers; SF-10/SF-11/SF-12 are observation/effect/fallback gaps. Economic verdict is **Not verifiable** because there is no bunch-basis enterprise and the oilseed reference is explicitly out of scope. The alias audit in `verification.md` finds no silent alias today but no guard against one after implementation (SF-09).

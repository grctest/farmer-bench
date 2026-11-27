# Stage 13 — Profit, invariants and repeatability

**Gate result:** Exposed ✓ (generic tick/NAV) · Reachable ✗ · Executed ✗ · Effective ✗ · Observable ✗ · Settled ✗ · Repeatable ✗ → **Not functional**; economic verdict **Not verifiable** (source-only).

## Persona

Seed `1`, `standard`, default opening, 365-day horizon; a second season would be needed for the repeatability gate. **source-verified** current code; **committed-artifact** reference figures from `README.md:3` and `lat.md/agent-readiness.md` (whole-farm, not flower-specific). No fixed-seed flower season was run; **runtime-probed: none**.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| Fixed four-phase clock, 16-system tick order and invariants each tick | `tick.ts#CANONICAL_SYSTEM_ORDER:26-43`, `#runTick:80-106`, `assertStateInvariants:102-104` | source-verified | Repeatable ✓ (generic) |
| Seed, N/P/K, lime, protection, hire and freight costs post to the ledger for existing crops | `registry-work-order-planting.ts#postPlantingSeedExpense:381`; `crop-operations.ts`; `scheduler/index.ts`; `markets-tool-sell-spot.ts:94` | source-verified | Settled ✓ (generic) |
| NAV and scoring reconcile inventory, receivables and growing crops | `scoring.ts#computeNav:757`, `#scoreFarmRun:968`, `#cropValueCents`, `#navAssetTotalCents:1022`, `#navLiabilityTotalCents:1048` | source-verified | Settled ✓ (generic) |
| `cropEconomicIndicators` would return null for a flower crop (no SKU, no price) | `catalog/economics.ts#cropEconomicIndicators:167`, `#grossRevenueCentsPerAcre:61`, `#seedCostCentsPerAcre:89` | source-verified | **Effective ✗** (CF-01/08) |
| No flower cost stack: no cutter hire, per-cut labour, cooler nights, packaging/cull | `work-orders.ts:16`; `labor-system.ts#dailyLaborCycle:134`; `equipment-acquisition.ts#leaseMachineCostCents:107`; `infrastructure-assets.ts:133` | source-verified | Settled ✗ |
| No four graded flower sales or bunch revenue to reconcile | `market-sale-paths.ts:123`; `grade-discounts.ts:19` | source-verified | Settled ✗ |
| Published whole-farm reference profit is for the scripted grain/hen year, not flowers | `README.md:3`; `docs/reference/scripted-year-baseline.json` | committed-artifact | Economic **Not verifiable** |
| Guard paths fail safely generically (unknown crop, untrafficable field, zero quote, lien) but no flower guard exists | `dispatcher.ts:832`; `soil.ts:630`; `market-sale-paths.ts:137`; `lender.ts:661` | source-verified | Partial |

## Full trace

- **Public tool / action + schema.** A full flower season would use `get_crop_guide`, `get_field_status`, `order_input`, `plant_field`, `fertilise_field`, `apply_lime`, `spray_field`, a flower-cut order, `manage_storage`, four graded sales, `end_phase`/`end_day`. Only the generic versions exist; the cut and graded bunch sale do not.
- **Registration / availability predicate.** `TOOL_REGISTRY:578` unique by name (`:635`); `providerVisibleTools:736`; `availableToolsForState:714`; `invokeTool:832` enforces phase/budget/idempotency/rollback. No flower path reaches them.
- **Handler.** Per-stage handlers in stages 1–12; no flower handler in `crop-completion.ts:2394`.
- **Engine mutation.** `crop-completion.ts`, `agronomy.ts`, `labor-system.ts`, `market-system.ts`, `finance-system.ts` night passes run for existing crops only.
- **Scheduler / Night caller.** `tick.ts:26-43`; `scheduler/index.ts:234`; `labor-system.ts#runNightDomainPasses`.
- **Persisted state and invariants.** `FarmState.fields[].cropStand`, `inventory`, `ledger`, `market.prices`; `assertStateInvariants:102`, ledger balance and catalog-reference assertions. No flower state to persist.
- **Observation / alert.** `buildObservation:2280`; no per-cut revenue, cost, cull share or margin for flowers.
- **Ledger / NAV settlement.** `postLedgerEntry:141`, `computeNav:757`, `scoreFarmRun:968` are live but have no flower sale, cost or asset to reconcile.
- **Exact symbols.** `tick.ts:26,80,102`; `scoring.ts:757,968,1022,1048`; `economics.ts:61,89,167`; `crop-completion.ts:2394`; `README.md:3`.

## Defects

All 13 stages fail their flower-specific gate. CF-01…CF-09 are core-loop blockers; CF-10/CF-11 are observability/effect gaps. The economic verdict is **Not verifiable** because there is no bunch-basis enterprise and no fixed-seed flower NAV — the scripted whole-farm reference (`README.md:3`) is a committed-artifact, not proof for this entity.

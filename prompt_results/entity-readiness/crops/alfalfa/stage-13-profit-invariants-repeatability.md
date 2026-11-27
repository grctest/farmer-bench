# Stage 13 — Profit, invariants and repeatability

**Gate result:** Exposed ✓ · Reachable ✓ · Executed ✓ · Effective (partial) · Observable ✓ · Settled ✓ · Repeatable (partial) → **Partially functional**; economic verdict **Not verifiable** from source alone.

## Persona

Seed `1`, `standard`, default opening, 365-day horizon; year-2/year-3 behavior read from source (perennial stand persists until year 4 night). **source-verified** current code; **committed-artifact** reference numbers from root `README.md:3-5` and `CHANGELOG.md` (dated, not proof of today's behavior). No fixed-seed alfalfa-only run was executed; **runtime-probed: none**.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| Fixed 4-phase clock, 1460 ticks/year, canonical 16-system tick order, invariants each tick | `engine/clock.ts`; `engine/tick.ts#CANONICAL_SYSTEM_ORDER:26-43`, `#runTick:80-106` | source-verified | Repeatable |
| Seed (17.5 lb/ac), lime, P/K, protection, fuel, baling, freight, insurance and custom-work costs post to ledger | `registry-work-order-planting.ts#postPlantingSeedExpense:272`; `crop-operations.ts#applyLime:304`, `#applyFertilizer:146`; `scheduler/index.ts` fuel/wear; `forage.ts:513`; `markets-tool-sell-spot.ts:505` friction; `finance-system.ts` | source-verified | Settled |
| Four graded cuts persist grade, value, receivable and NAV across tick/year boundary | `crop-completion.ts:1152-1248`; `engine/markets.ts#sellSpotLot:654`; `engine/ledger.ts#postLedgerEntry`; `scoring.ts#cropValueCents:943` and inventory NAV | source-verified | Settled |
| Perennial stand persists across years; `alfalfaStandAgeFactor` decays -8%/yr and reaches management quality/harvest grade | `crop-completion.ts:1262-1283` (regrowth), `:1522-1529` (expiry); `agronomy.ts:1323-1329`; `crop-quality.ts#alfalfaForageQuality:305` | source-verified | Repeatable |
| Rotation +2% to next crop survives via field history | `crop-quality.ts#refinedRotationQualityFactor:354`; `crop-completion.ts#withFieldHistory:1263` | source-verified | Effective |
| **0.65 floor unreachable before year-4 expiry** | `crop-quality.ts#alfalfaStandAgeFactor:301` (floor at age ≥5.375); `crop-completion.ts:1522-1529` | source-verified (source-derived arithmetic) | **Repeatable ✗** (ALF-10) |
| **20,000¢/t is a catalog reference; spot quote is 15,000¢/t, so 6 t/ac full-yield gross is not 120,000¢/ac at settlement** | `catalog/data/crops/alfalfa.json:45-49`; `engine/markets.ts#BASE_PRICES_CENTS.alfalfa:245-249`; `markets-tool-sell-spot.ts:150-151` | source-verified (source-derived arithmetic) | **Effective ✗** (ALF-14) |
| **No fixed-seed alfalfa-only year NAV is committed; published reference NAVs/profit flags are for the whole scripted farm, not this crop** | root `README.md:3-5`, `CHANGELOG.md:3-9` | committed-artifact | Economic **Not verifiable** |
| Guard paths fail safely (late seeding, untrafficable field, failed stand, caller pricing, lien/standing) but not rain-on-hay, wet bale or unsold-lot | `registry-work-order-planting.ts:149-167`; `registry-work-order-harvest.ts:54-74`; `markets-tool-sell-spot.ts:123-135`; vs ALF-02/06/11 | source-verified | Partial |

## Full trace

- **Public tool/action + schema.** Full alfalfa season uses `get_crop_guide`, `get_field_status`, `order_input`, `plant_field`, `fertilise_field`, `apply_lime`, `manage_forage`, `harvest_field`, `manage_storage`, `sell_spot`/`sell_forage`, `end_phase`/`end_day`; schemas are generated closed fallbacks with common arg merge (`tools/input-schema-fallbacks.ts#fallbackArgKeysFor`), validated by `runner/tool-validation.ts#validateToolArgs` and normalized by `registry-types.ts#normalizeToolArgKeys`.
- **Registration/availability predicate.** `TOOL_REGISTRY:380` unique by name (`:432-441`); `providerVisibleTools:520`; `availableToolsForState:498` applies phase + prerequisite + domain predicates; `exportToolSchemas:586` exposes exact schemas; `invokeTool` enforces phase lock, budget, idempotency and rollback (`runner/dispatcher.ts`).
- **Handler.** Per-stage handlers listed in stages 1–12: registry work-order variants, forage tool entries, sale tools.
- **Engine mutation.** `applyCropWorkOrderCompletion` and `applyForageWorkOrderCompletion`; `agronomy.ts`, `labor-system.ts`, `market-system.ts`, `finance-system.ts` night passes.
- **Scheduler/Night caller.** `runTick` canonical order (`tick.ts:26-43`); `scheduler/index.ts#runScheduler`, `labor-system.ts#runNightDomainPasses:597`, `finance-system.ts#createFinanceSystem`.
- **Persisted state and invariants.** `FarmState.fields[].cropStand`, `fieldHistory`, `inventory`, `ledger`, `market.prices`, `forage`; `assertStateInvariants` (`tick.ts:103`), `assertLedgerBalanced`, `assertNoCatalogReferences`.
- **Observation/alert.** `buildObservation` (`observe.ts`) with opportunities/deadlines; `get_observation({mode:'delta'})`; `SaleableLotObservation`.
- **Ledger/NAV settlement.** Double-entry postings (`ledger.ts#postLedgerEntry`); NAV `scoring.ts#scoreFarmRun` with `perennialStandValueCents` and inventory lot value; receivables collected in Night marketing contracts (`marketing-contracts.ts#settleDueCollections`).
- **Source symbols.** `engine/tick.ts#runTick:80`; `engine/crop-completion.ts:1152`, `:1522`; `engine/scoring.ts#cropValueCents:943`; `engine/crop-valuation.ts#perennialStandValueCents:60`; `engine/crop-quality.ts#alfalfaStandAgeFactor:299`; `engine/markets.ts#BASE_PRICES_CENTS.alfalfa:245`; `runner/dispatcher.ts#invokeTool`.

## Defects

ALF-10 (Medium), ALF-14 (Low); the economic verdict is **Not verifiable** because source-only arithmetic cannot demonstrate a dispatcher-season result and no committed alfalfa-specific fixed-seed NAV exists. The published whole-farm reference (`README.md:3`) is a **committed-artifact**, not proof for this entity.

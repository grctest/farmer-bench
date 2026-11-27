# Stage 6 — Seed expense and the enterprise budget

**Gate result:** Exposed ✓ (generic economics) · Reachable ✗ · Executed ✗ · Effective ✗ · Observable ✗ · Settled ✗ · Repeatable ✗ → **Not functional** (SEED-01, SEED-07).

## Persona

Seed `1`, `standard`, default opening, 365-day horizon. **source-verified** current code; **committed-artifact** intent from `lat.md/enterprise-economics.md`, `lat.md/nutrient-herd-detail.md`. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol (file:line) | Evidence class | Gate |
|---|---|---|---|
| `seedCostCentsPerAcre` derives cost from catalog rate × SKU price | `catalog/economics.ts#seedCostCentsPerAcre:89-120`; `#findSeedProduct:239-244` | source-verified | Effective ✓ (generic) |
| Floor-priced per-seed SKUs use the 10%-of-gross fallback | `economics.ts#FLOOR_PRICED_SEED_COST_SHARE:28`, `:97-108` | source-verified | Effective ✓ (generic) |
| `cropEconomicIndicators` aggregates gross/seed/N/variable/margin | `economics.ts#cropEconomicIndicators:167-200` | source-verified | Effective ✓ (generic) |
| `grossRevenueCentsPerAcre` requires matching yield/price units | `economics.ts#grossRevenueCentsPerAcre:61-80` | source-verified | Effective ✗ (no bunch row) |
| `provenanceGaps` reports low-confidence/estimate fields | `economics.ts#provenanceGaps:203-216` | source-verified | Effective (no flower row) |
| No flower SKU → seed cost `null`, margin `null` | `economics.ts:93-96,175-184` | source-verified | **Effective ✗** (SEED-07) |
| Seed expense posts once on delivery/planting for known crops | `input-market.ts:938`; `registry-work-order-planting.ts#postPlantingSeedExpense:381`; `ledger.ts#postLedgerEntry:141` | source-verified | Settled ✗ (flower) |
| `scoreFarmRun`/`computeNav` reconcile costs for known crops | `scoring.ts#scoreFarmRun:968`, `#computeNav:757` | source-verified | Settled ✗ (flower) |

## Full trace

- **Public tool / action + schema.** `get_crop_guide` (`observability.ts:1438`) publishes `advisoryEconomics` via `cropEconomicIndicators` (`:1508-1524`) for known crops; no flower row → `null`.
- **Registration / availability predicate.** `registry.ts:714`; economics tools are observation-only and reachable; the underlying data is absent.
- **Handler.** `cropEconomicIndicators:167` calls `grossRevenueCentsPerAcre:61`, `seedCostCentsPerAcre:89`, `nitrogenCostCentsPerAcre:123`; all resolve from catalog rows.
- **Engine mutation.** None in the economics helpers; expense posting occurs in `placeInputOrder:938` and `postPlantingSeedExpense:381` for known crops.
- **Scheduler / Night caller.** `tick.ts:26-43` finance/scoring slots.
- **Persisted state and invariants.** Ledger entries and NAV validated at `state/invariants.ts:102`; no flower entries.
- **Observation / alert.** `get_crop_guide` advisory economics is `null` for flower crops.
- **Ledger / NAV settlement.** `postLedgerEntry:141`, `computeNav:757`, `scoreFarmRun:968` have no flower cost to reconcile.
- **Exact symbols.** `economics.ts:28,61,89,123,167,203,239`; `observability.ts:1508`; `input-market.ts:938`; `registry-work-order-planting.ts:381`; `scoring.ts:757,968`.

## Defects

SEED-07 (Medium): seed expense/enterprise indicators null for flowers. SEED-01 (Critical): no SKU to price.

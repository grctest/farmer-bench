# Stage 8 - Products and quality grading

## Verdict

**Fully functional** for honey grading and pollination service pricing, with one Low catalog-drift finding (HB-09): the catalog `pollination_fee_cents_per_colony` (5,000c) is never read; offers use the calibrated midpoint (7,750c).

## Evidence matrix

| Gate | Evidence | Exact symbol | Class |
|---|---|---|---|
| Exposed | `manage_bees action=grade/honey_grade` (state-derived), `action=extraction` (quote only), `action=storage`, `action=standing`, `action=harvest`; honey sale through `sell_product` | `manageBeesGrade`, `manageBeesExtraction`, `manageBeesStorage`, `manageBeesStanding`, `harvestApiaryHoney` | source-verified |
| Reachable | Harvest needs evening phase, a colony with honey, capacity and a worker; sale needs a honey lot | `harvestApiaryHoney`, `src/farmbench/tools/livestock/registry-livestock-sales.ts` | source-verified |
| Executed - grade | Grade is computed from persisted state only: moisture (default from storage humidity, clamped 14-24%), floral purity (default 92/88/80 by bloom), health penalty below 70, residue flag and smoke taint. Caller `moisturePct`, `floralPurityPct`, `crystallized`, `residueViolation` are rejected/echoed. | `src/farmbench/engine/apiary-quality.ts#honeyGradeFromHiveState`, `#honeyGrade` | source-verified |
| Executed - thresholds | A: moisture <= 18.6 and purity >= 90 and not crystallized; B: <= 20 and >= 80; C: <= 22; else processing. Multipliers A 1.0, B 0.9, C 0.72, processing 0.4. Smoke taint > 0 downgrades A to B, > 8 to C, >= 25 to processing. | `honeyGrade` | source-verified |
| Effective - harvest lot | Lot grade is the worst field grade and stored grade across harvested colonies; lot multiplier is the minimum of the grade multiplier and every storage price multiplier; value = lb * 500c * multiplier | `harvestApiaryHoney` | source-verified |
| Effective - sale | The sale takes the worst of the settled lot grade and the live apiary state grade, applies buyer-standing multiplier and the channel cap; caller `honeyGrade` is echoed as ignored | `src/farmbench/tools/livestock/registry-livestock-sales.ts` (`honeyStateGrade`, `buyerChannelGate`) | source-verified |
| Effective - smoke taint | Smoke index >= 55 accumulates taint each tick and debits health; harvest grades the taint; `clean_storage` removes 25% for 1,200c | `src/farmbench/engine/bees-winter-storage.ts`, `manageBeesCleanStorage` | source-verified |
| Effective - pollination | The pollination product is a service settled through contracts at the calibrated band (6,500-9,000c, midpoint 7,750c), not a catalog product | `src/farmbench/engine/calibrated-livestock.ts#calibratedPollinationFeeCentsPerHive` | source-verified |
| **Catalog drift** | `pollination_fee_cents_per_colony: 5000` is validated by the schema but has no TypeScript reader | `src/farmbench/catalog/schemas.ts#ApiaryCatalogSchema` | source-verified (HB-09) |
| Observable | Grade, multiplier, storage loss and buyer band are returned by grade/harvest/sale; alerts name smoke taint and treatment gates | `manageBeesGrade`, `apiaryAlerts` | source-verified |
| Durable | Lot grade/value live on the inventory lot; colony grade, moisture, purity, storage days and buyer standing live on `ApiaryState` | `harvestApiaryHoney` | source-verified |

## Trace

Grading is one-way from state to price. Harvest writes the lot grade and value; sale re-reads both the lot and the live hive state and charges the worse. Storage quality can only lower the grade. The 1.0/0.9/0.72/0.4 multipliers are applied exactly once at lot valuation and again only as a ratio when `storage` revalues an existing lot (`newMultiplier / max(0.25, priorMultiplier)`).

Smoke taint is consequential rather than advisory: it lowers the lot multiplier, and a high index can push a lot to `processing` (0.4). A caller cannot force a better grade on either the harvest or the sale path.

## Findings

- **HB-09 (Low)** - the apiary catalog's pollination fee is dead data; the contract offer uses the calibrated midpoint instead.
- **HB-10 (Low, shared with stage 10)** - `manage_bees` has no exported input schema, and the `sell_honey`/`sell`/`trade` aliases run the sale gate but then fall through to `VALIDATION_ERROR`.

# Stage 6 - Hazards

Contaminated feed, mineral correction, copper toxicity, treatment records and withdrawal.

## Evidence matrix

| Gate | Result | Evidence |
|------|--------|----------|
| Exposed | Pass | `manage_livestock action=feed` with `moldRisk`; `minerals`; `set_mineral_deficiencies` (`src/farmbench/tools/livestock/livestock.ts:91`). |
| Reachable | Pass | Feed path requires a real lot. |
| Executed | Pass | `assessFeedHazard` (`src/farmbench/engine/livestock-ration.ts:391`); `assessCopperPoisoning` / `applyCopperPoisoning` (`src/farmbench/engine/livestock-nutrition.ts`). |
| Effective | Partial | Mold hazard and copper treatment are live (`registry-livestock.ts:700-776`); `feedHazardFromCatalog` only knows the SKUs in `FEED_COMPOSITION_CATALOG` (`livestock-ration.ts:346-365`) - two entries (RF-49-C). |
| Observable | Pass | `FEED_HAZARD_REFUSED` names hazard, note, assay and enabling action (`registry-livestock.ts:706-725`). |
| Settled | Pass | Copper treatment posts a balanced veterinary entry and a withdrawal record (`:754-773`). |
| Repeatable | Pass | `copperDoseKey` stamp prevents double treatment in one day (`:735-753`). |

## Trace

- Tool/schema: feed `moldRisk`, `allowHazard`; minerals action.
- Handler: `feedLivestock` hazard branch (`registry-livestock.ts:683-776`);
  `supplementMinerals` / `mineralBalancingDose` (`livestock-nutrition.ts`).
- Engine mutation: health penalty, treatment record, `copperDoseStamps`, dairy milk hold.
- Scheduler/Night caller: `feedHazardHealthFactor` in `herdDiscipline`
  (`src/farmbench/engine/livestock-health.ts:257`); withdrawal consumed by the sale gate.
- Persisted state/invariants: treatments and dose stamps bounded.
- Observation/alert: hazard rejection + mycotoxin notices.
- Sale outlet parity: `livestockSaleGate` (`src/farmbench/engine/livestock-sale-gate.ts`) is called
  by `sell`, `cull_livestock`, `process_livestock`, `send_to_processing`, `sell_product`, auction and
  processor delivery (callers at `src/farmbench/tools/livestock/registry-livestock-sales.ts:833`,
  `registry-livestock.ts:1609`, `animal-care.ts:2306`, `foundation.ts:365`, `w3-read-tools.ts:428`).
- Source symbols: `assessFeedHazard` `src/farmbench/engine/livestock-ration.ts:391`,
  `COPPER_TOXICITY_WITHDRAWAL_DAYS` `src/farmbench/engine/livestock-nutrition.ts`.
- Evidence class: source-verified.

## Findings

- **RF-49-C (Low)** - feed hazard catalog only recognizes a couple of SKUs (prior RF-03).

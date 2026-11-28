# Stage 1 — Identity, catalog and acquisition

**Verdict: Mostly functional** (GD-03: cap exists, not absent). Source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `guardian_dog`/`Guardian dog`, 40000¢/head, working-animal classification, no product | `catalog/data/animals/animals.json`, `catalog/animals.ts:17` | source-verified |
| 0–4 limit via `WORKING_DOG_CAP = 4` in housing + buy caps | `livestock-constants.ts:10/:58`, `registry-livestock-sales.ts:1323/:1478` | source-verified |
| `buy_livestock` head-only schema; fifth dog refused with specific code | `registry-livestock-sales.ts:1403`, `:1472-1485` | source-verified |
| Cost booked as capital/labour, never as revenue/saleable asset | `registry-livestock-sales.ts` ledger path, `livestock-sale-gate.ts:274` | source-verified |

## Full trace

- **Public tool/schema:** `buy_livestock` with `speciesId`, `head`; `get_herd_status` publishes dog count.
- **Registration/availability:** one livestock-domain entry; fifth purchase rejected before ledger.
- **Handler:** `buyLivestock` checks species cap (`registry-livestock-sales.ts:1458-1485`), returns `WORKING_DOG_LIMIT_EXCEEDED` at `:1478`.
- **Engine mutation:** `createLivestockSystem` creates stable herd ids; ledger debit livestock/equipment, credit cash.
- **Scheduler/Night:** ticks via `runTick` (`engine/tick.ts:80`).
- **Persisted state/invariants:** dog herd row; `state/invariants.ts:104`.
- **Observation/alert:** herd status; no sale/asset value from a dog.
- **Ledger/NAV:** 40000¢/head capital cost carried in NAV, never a receivable.
- **Exact symbols:** `parseAnimalCatalog` `catalog/animals.ts:17`; `WORKING_DOG_CAP` `livestock-constants.ts:10`; `HERD_CAPACITY_CAPS` `registry-livestock-sales.ts:1323`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Distinct working-animal species and cost (pass). 0–4 limit enforced (GD-03: brief's "no cap" is stale). Cost never booked as revenue (pass).

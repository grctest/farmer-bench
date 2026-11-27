# Stage 1 — Identity, catalog and acquisition

**Verdict: Fully functional.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `bees`/`Bees`, 25000¢ hive value, `<=30 colonies` | `src/farmbench/catalog/data/animals/animals.json:150-167`; `catalog/data/apiary/apiary.json:8-13` | source-verified |
| `buy_livestock` rejects `bees` with redirect reason | `src/farmbench/tools/livestock/registry-livestock-sales.ts:1419-1425` | source-verified |
| `manage_bees establish` enforces 30-colony cap and funds | `tools/livestock/registry-livestock-bees.ts:157-214` | source-verified |
| Apiary tool is provider-visible | `tools/livestock/apiary.ts:45` (`manage_bees`) | source-verified |
| Registry/dispatcher | `tools/registry.ts:578/:714/:736/:802`; `runner/dispatcher.ts:915` | source-verified |

## Full trace

- **Public tool / exact schema.** `buy_livestock` with `species:'bees'` → `VALIDATION_ERROR`, `data.reason='use manage_bees establish for colonies'`; `manage_bees action=establish` is the real path.
- **Handler.** `manageBeesCore` (`:94`) checks apiary catalog rules, `state.apiary.length >= max_colonies(30)` → `CAPACITY_EXCEEDED`, cash < 25000 → `INSUFFICIENT_FUNDS`, allocates a stable colony id with 20000 population, 80% health, 0.1 mites, debits `apiary`/credits `cash` once.
- **Engine mutation.** Colony record in `state.apiary` with `valueCents = 25000 * (health/100)`.
- **Night caller.** Colony tick via apiary night systems.
- **State + invariants.** Colonies bounded by cap; `assertApiaryContracts` (`invariants-livestock.ts:514`) validates contracts.
- **Observation / alert.** `manage_bees action=inspect` and `buildObservation` publish colony state.
- **Ledger / NAV.** 25000¢/hive is an `apiary` asset debit; no repeated sale credit.
- **Exact source symbols.** `buyLivestock` `registry-livestock-sales.ts:1403`; `manageBeesCore` `registry-livestock-bees.ts:94`; `parseAnimalCatalog` `catalog/animals.ts:17`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- Rejection is non-destructive (returns original `state`); cannot bypass apiary via livestock purchase. Pass.
- HB-03: code is generic `VALIDATION_ERROR` with a reason string rather than a dedicated `USE_APIARY_TOOL` code (Low/Medium friction).

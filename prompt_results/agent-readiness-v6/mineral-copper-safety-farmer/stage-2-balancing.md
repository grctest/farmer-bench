# Stage 2 - Balancing

Does `manage_livestock action=minerals` (aliases `mineral`, `mineral_supplement`, `supplement_minerals`) validate the inventory lot and positive quantity, accept only `mineral-mix`/`sheep-mineral`, debit inventory, settle `clearDeficiencies`, change health and feed Night reserve consumption?

## Evidence matrix

| Gate | Result | Basis |
|---|---|---|
| Exposed | Pass | four action aliases |
| Reachable | Pass | herd + inventory lot required |
| Executed | Pass | `mineralsFollowup` |
| Effective | Pass | inventory/value and mineral state mutate |
| Observable/recoverable | Pass | specific rejections; caller clears ignored |
| Settled/durable | Pass | lot quantity/value persist |
| Repeatable | Pass | multiple doses |

## Trace

- **Tool/schema:** `minerals` (`inventoryLotId`, `quantityKg`, `clearDeficiencies`).
- **Registration/availability:** `registry-livestock-followups.ts` action table (`:1528-1534`); advertised enum in `registry-livestock.ts` (`:220-223`).
- **Handler:** `mineralsFollowup` (`:625-819`).
- **Engine mutation:** `supplementMinerals` (`:209`), `mineralBalancingDose` (`:285`), `setMineralDeficiencies` (`:241`), `applyCopperPoisoning` for sheep/cattle-bag.
- **Scheduler/Night caller:** `applyMineralTick` consumes reserve on Night (`:134`).
- **Persisted state/invariants:** inventory lot and `herd.minerals`.
- **Observation/alert:** result includes `minerals` and `balance`.
- **Ledger/NAV:** copper vet cost posts veterinary/cash.
- **Source symbols:** `src/farmbench/engine/livestock-nutrition.ts#supplementMinerals`, `#mineralBalancingDose`, `#applyMineralTick`; `src/farmbench/tools/livestock/registry-livestock-followups.ts#mineralsFollowup`.
- **Evidence class:** source-verified (read `registry-livestock-followups.ts:624-819`).

## Assessment

Functional. Invalid lot/product/unit returns `INSUFFICIENT_INVENTORY`; non-positive or over-lot quantity returns `VALIDATION_ERROR`; `clearDeficiencies` is echoed as `ignoredArgs` and never settles - only the balancing rule can clear one oldest flag.

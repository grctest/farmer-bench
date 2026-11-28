# Stage 1 — Identity, catalog and acquisition

**Verdict: Mostly functional** (HB-03 generic rejection code). Source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `bees`/`Bees`, 25000¢ hive value, 30-colony ceiling | `catalog/data/apiary/apiary.json:9-10`, `catalog/animals.ts:17` | source-verified |
| `buy_livestock` rejects `bees` with `manage_bees establish` redirection | `tools/livestock/registry-livestock-sales.ts:1419-1425` | source-verified |
| `manage_bees establish` charges 25000¢, enforces 30 colonies, writes `apiary.json` | `tools/livestock/registry-livestock-bees.ts:157-215` | source-verified |
| Rejection specific/non-destructive (no mint) | `registry-livestock-sales.ts:1419-1425` | source-verified |

## Full trace

- **Public tool/schema:** `buy_livestock` (rejects bees); `manage_bees action=establish` is the real path.
- **Registration/availability:** `apiaryToolEntries` (`tools/livestock/apiary.ts:50`) reachable; livestock path refuses bees.
- **Handler:** `buyLivestock` species check (`:1419`); `establish` handler charges `hive_value_cents` (`:176-215`), checks cash and colony cap.
- **Engine mutation:** colony record in `apiary.json`; ledger debit apiary/credit cash.
- **Scheduler/Night:** colony advanced by `updateColony` (`bees.ts:325`) via `runTick`.
- **Persisted state/invariants:** colony population/health/mites; `assertApiaryContracts` (`state/invariants-livestock.ts:514`).
- **Observation/alert:** apiary status in `buildObservation`.
- **Ledger/NAV:** 25000¢ asset at acquisition, not repeated sale.
- **Exact symbols:** `parseAnimalCatalog` `catalog/animals.ts:17`; `buyLivestock` `registry-livestock-sales.ts:1403`; apiary establish `registry-livestock-bees.ts:157`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

Bees resolvable but redirected (pass). Establish real/reachable and charges once (pass). Rejection uses generic code (HB-03); non-destructive (pass). No bypass through livestock path (pass).

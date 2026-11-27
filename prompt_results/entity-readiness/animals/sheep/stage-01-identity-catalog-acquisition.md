# Stage 1 — Identity, catalog and acquisition

**Verdict: Fully functional** (Exposed, Reachable, Executed, Effective, Observable, Settled). Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `sheep`/`Sheep`, 8–80 head, 25000¢/head, 2 kg feed, 5 L water, 1 kg manure | `src/farmbench/catalog/data/animals/animals.json:77-94` | source-verified |
| `parseAnimalCatalog` loads and rejects duplicate IDs | `src/farmbench/catalog/animals.ts:9`, `:17-29` | source-verified |
| Buy caps: max 80, **min 8**, both enforced before mutation | `src/farmbench/tools/livestock/registry-livestock-sales.ts:1315-1337`, `:1426-1441`, `:1472-1485` | source-verified |
| Housing cap is authoritative even with a large structure (no bypass) | `registry-livestock-sales.ts:1469-1504` | source-verified |
| `buy_livestock` exposed in livestock domain | `src/farmbench/tools/livestock/livestock.ts:99` | source-verified |
| Registry uniqueness / provider visibility / schema export | `src/farmbench/tools/registry.ts:578` (`TOOL_REGISTRY`), `:714` (`availableToolsForState`), `:736`, `:802` | source-verified |
| Dispatcher validation + alias normalization + idempotency | `src/farmbench/runner/dispatcher.ts:915` (`invokeToolCore`); `tools/registry-types.ts:325` | source-verified |
| Ledger debit `livestock`/credit `cash`; stable herd + prem ids | `registry-livestock-sales.ts:179-219`, `:1402-1847` | source-verified |
| Invariants: unique herd ids, non-negative head/reserves | `src/farmbench/engine/state/invariants.ts:104` → `invariants-livestock.ts` | source-verified |

## Full trace

- **Public tool / exact schema.** `buy_livestock` (`livestock` domain) at `livestock.ts:99`; generated closed input schema accepts `species`/`speciesId`, `head`/`headCount`, `housing`/`housingId` via the fallback schema in `src/farmbench/tools/input-schema-fallbacks.ts`.
- **Registration / availability.** One registration; no availability predicate (a correct agent can start from an empty farm). `availableToolsForState` at `registry.ts:714`; `providerVisibleTools` at `:736`.
- **Handler.** `buyLivestock()` at `registry-livestock-sales.ts:1403`; canonicalizes `ewe`/`lamb`/`sheep` to `sheep` (`:1360-1399`), rejects unknown species (`:1416-1418`), rejects `bees` on this path (`:1419-1425`), checks integer head (`:1426`), min 8 (`:1429-1441`), housing type (`:1444-1457`), species cap (`:1458-1485`), structure headroom (`:1486-1504`), cash, then posts balanced ledger and creates stable ids.
- **Engine mutation.** `createLivestockSystem`/`updateLivestock` in `src/farmbench/engine/livestock.ts`; tick owner `advanceHerdForTick` at `src/farmbench/engine/livestock-tick.ts`.
- **Scheduler/Night caller.** Acquisition is a synchronous dispatcher action; tick systems run through `runTick` (`src/farmbench/engine/tick.ts`).
- **Persisted state + invariants.** Herd row carries `id`, `speciesId`, `head`, `valueCents`, `feedReserveKg`, `waterReserveL`, `healthPct`, `manureKg`, `housing`, `premisesId`; `assertStateInvariants` (`invariants.ts:104`) sweeps bounded/non-negative fields.
- **Observation / alert.** `get_herd_status` and `buildObservation` (`src/farmbench/engine/observe.ts`) expose herd rows; no sheep-specific pre-purchase siting brief.
- **Ledger / NAV settlement.** Purchase posts `equipment`/`livestock` debit and `cash` credit, cash recomputed from ledger; NAV includes `herd.valueCents` (`src/farmbench/engine/scoring.ts`).
- **Exact source symbols.** `parseAnimalCatalog` `catalog/animals.ts:17`; `HERD_CAPACITY_CAPS` `registry-livestock-sales.ts:1315`; `HERD_MIN_CAPACITY_CAPS` `:1332`; `buyLivestock` `:1403`; `TOOL_REGISTRY` `tools/registry.ts:578`; `invokeToolCore` `dispatcher.ts:915`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- **8–80 range:** both bounds are live (`:1332`, `:1472`). An earlier claim that 1 head succeeds is **stale** — record as a corrected status, not a current defect.
- **Distinct choice:** `sheep` is its own catalog row and `canonicalSpeciesId` maps `ewe`/`lamb` to it, not to cattle. Pass.
- **Cap enforcement:** species cap is checked *before* any `housingId` branch (`:1469-1472`). Earlier "cap bypass via structure" claim is **stale/refuted**.
- **Unfunded/out-of-range:** rejected with `VALIDATION_ERROR`/`BATCH_BELOW_MINIMUM`/`HOUSING_CAP_EXCEEDED`/`INSUFFICIENT_FUNDS`, no state touched. Pass (source-verified).

# Stage 1 — Identity, catalog and acquisition

**Verdict: Fully functional** (Exposed, Reachable, Executed, Effective, Observable, Settled). Source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `sheep`/`Sheep`, 25000¢/head, 8–80 head, 2 kg feed, 5 L water, 1 kg manure | `catalog/data/animals/animals.json:77-94` | source-verified |
| `parseAnimalCatalog` loads and rejects duplicate IDs | `catalog/animals.ts:9`, `:17-29` | source-verified |
| Caps: max 80 / min 8 enforced before mutation | `tools/livestock/registry-livestock-sales.ts:1315`, `:1332`, `:1429-1441`, `:1458-1485` | source-verified |
| `buy_livestock` one livestock-domain entry, provider-visible | `tools/livestock/livestock.ts:99`, `tools/registry.ts:578/:714/:736` | source-verified |
| Dispatcher validation + alias normalization + idempotency | `runner/dispatcher.ts:915`, `tools/registry-types.ts:325` | source-verified |
| Ledger debit + stable herd/premises ids | `registry-livestock-sales.ts:179-219`, `:1402-1847` | source-verified |
| Non-negative head/reserve invariants | `engine/state/invariants.ts:104` → `invariants-livestock.ts` | source-verified |

## Full trace

- **Public tool / schema:** `buy_livestock` (livestock domain, `livestock.ts:99`); closed input schema accepts `species`/`speciesId`, `head`/`headCount`, `housing`/`housingId` via `input-schema-fallbacks.ts`.
- **Registration/availability:** single registration; no hidden opening-state prerequisite (empty farm can buy). `availableToolsForState` `registry.ts:714`, `providerVisibleTools` `:736`.
- **Handler:** `buyLivestock()` (`registry-livestock-sales.ts:1403`); `canonicalSpeciesId` maps `ewe`/`lamb`→`sheep` (`:1360-1399`); rejects unknown species, `bees` (`:1416-1425`), non-integer head, sub-8 flock, bad housing, over-cap, over-structure cash (`:1426-1504`).
- **Engine mutation:** `createLivestockSystem`/`updateLivestock`, `engine/livestock.ts`; tick owner `advanceHerdForTick` `engine/livestock-tick.ts`.
- **Scheduler/Night:** synchronous dispatcher action; subsequent ticks via `runTick` `engine/tick.ts:80`.
- **Persisted state/invariants:** `id`, `speciesId`, `head`, `valueCents`, `feedReserveKg`, `waterReserveL`, `healthPct`, `manureKg`, `housing`, `premisesId`; swept by `assertStateInvariants`.
- **Observation/alert:** `get_herd_status` + `buildObservation` (`engine/observe.ts:2377`) expose herd rows; no sheep-specific pre-purchase siting brief (SH-04).
- **Ledger/NAV:** debit livestock/equipment, credit cash; NAV includes `herd.valueCents` (`engine/scoring.ts`).
- **Exact symbols:** `parseAnimalCatalog` `catalog/animals.ts:17`; `HERD_CAPACITY_CAPS` `:1315`; `HERD_MIN_CAPACITY_CAPS` `:1332`; `buyLivestock` `:1403`; `TOOL_REGISTRY` `tools/registry.ts:578`; `invokeToolCore` `dispatcher.ts:915`.
- **Evidence class:** source-verified; no runtime probe.

## §3 checks

8–80 range live at `:1332`/`:1472`; distinct catalog row (not a generic alias); cap enforced before `housingId` branch; out-of-range/unfunded rejected with specific codes and no state touch. Pass.

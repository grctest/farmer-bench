# Stage 3 — Ration and nutrition (good and bad)

A guardian dog has no `SPECIES_RATIONS` entry; the feeding path deliberately returns "complete" for unknown species (no crash, no minted feed), and the daily tick persists the catalog's 0.5 kg feed / 4 L water / 0.5 kg manure per head.

## Evidence matrix

| Gate | Result | Evidence class |
|---|---|---|
| Exposed | Feed/water through `manage_livestock` actions; no dog-specific ration tool. | [S] |
| Reachable | `buy_livestock` seeds 3 days of feed/water from catalog rates; care tasks can credit reserves from an inventory lot. | [S] |
| Executed | `advanceHerdForTick` calls `updateLivestock` with per-head feed/water/manure from the catalog row. | [S] |
| Effective | Feed/water reserves and `manureKg` persist; no ration-output multiplier for an unknown species (`evaluateRation` returns 1). | [S] |
| Observable + recoverable | `get_herd_status` publishes reserve-cover days and empty-reserve reasons via `careStatus`; feed hazard codes are specific. | [S] |
| Settled + durable | Feed value moves inventory → `feed` debit / `inventory` credit in `creditCareReserves`; manure stock checked non-negative each tick. | [S] |
| Repeatable + economical | Repeatable daily; underfeeding degrades reserves but there is no dog growth/output to damage. | [S] |

## Full trace

- **Public tool / action + exact schema.** `manage_livestock` feed/water actions; `husbandry_task` feed/water; `buy_livestock` starter reserves. Fallback schemas admit `speciesId`, `head`, `quantityKg`, `inventoryLotId`.
- **Registration / availability predicate.** `livestockToolEntries` / `animalCareToolEntries`; livestock mutation tools gated on herd existence via `state.available` predicates.
- **Handler.** `creditCareReserves` (`care.ts:379`) credits one day of feed/water, inventory-backed (no value minted at `:418-420`); water credited at `:398-405`.
- **Engine mutation.** `advanceHerdForTick` (`livestock-tick.ts:1050-1091`) passes `feedKgPerHead`, `waterLPerHead`, `manureKgPerHead: animal.daily_manure_kg_per_head / 4` (`:1070-1087`). `updateLivestock` accumulates `manureKg = group.manureKg + head * update.manureKgPerHead` (`livestock.ts:294`).
- **Scheduler / Night caller.** Daily tick is a `TickSystem` in `runTick`; four ticks/day × 0.125 = 0.5 kg/day/head manure.
- **Persisted state + invariants.** `feedReserveKg`, `waterReserveL`, `manureKg` non-negative checked at `invariants-livestock.ts:265-273`. No growth curve: `SPECIES_GROWTH_CURVES` (`livestock-growth.ts:37`) has no guardian_dog; its consumers use `?.` / `??` defaults (e.g. `livestock-growth.ts:128,143`; `livestock-breeding.ts:316`), so no crash.
- **Observation / alert.** `careStatus` adds `feed_reserve_empty` / `water_reserve_empty` reasons (`care.ts:263-268`); `reserveQualityReport`, `publishedCoverDays`.
- **Ledger / NAV settlement.** `creditCareReserves` posts balanced feed/inventory entry (`care.ts:438-446`); feed reserve value enters herd NAV.
- **Exact source symbols.** `livestock-ration.ts:57-94,179-192,727,791`; `livestock-tick.ts:1050-1091`; `livestock.ts:294`; `care.ts:379-457`; `invariants-livestock.ts:262-273`; `catalog/data/animals/animals.json:135-141`.
- **Evidence class.** [S]. Runtime not re-probed.

## Findings

GD-06 (manure seam mismatch — see stage 10). The missing `SPECIES_RATIONS`/`SPECIES_GROWTH_CURVES` entries are intentional and handled safely (`evaluateRation` returns complete/output 1); no finding.

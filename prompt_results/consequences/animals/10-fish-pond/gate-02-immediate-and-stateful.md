# Gate 2 — Immediate and stateful

**Verdict: pass (with caveats).** Every modelled fish-pond action writes persisted state on the first call; refusals are pre-ledger and atomic.

## Trace tuple

| Field | Value |
|---|---|
| Public tool/action and schema | `build_fish_pond`, `stock_fish_pond`, `manage_fish_pond`, `harvest_fish_pond`, `sell_fish`, `create_fish_harvest_work_order`, `get_fish_pond_status` |
| Registration and availability predicate | `TOOL_REGISTRY`; phase `M/A/E` (status `*`); no state predicate |
| Handler | `crop-animal-expansion.ts` fish entries |
| Engine mutation | each engine function returns a new `FarmState`; refusals return `{ok:false, code}` with the input state unchanged |
| Scheduler/Night caller | `advanceAquacultureNight` on Night; `scheduler/index.ts` for harvest order progression |
| Persisted state | pond object fields (`fingerlings`, `healthPct`, `survivalPct`, `growthDays`, `ration`, `lastCareYearIndex/Day`, `waterDeliveredLToday`, `waterShortagePct`, `oxygenPct`, `diseasePressurePct`, `conditionPct`, `lastAerate*`, `lastTreat*`, `matured*`, `residueLb`), `structures[].condition`, `inventory`, `ledger`, `notices`, `workOrders` |
| Observation/alert | `fishPondStatus` via `get_fish_pond_status`; `PondObservation` in `buildObservation`; `POND_*` notices |
| Recovery action | `manage_fish_pond` (care/aerate/treat/repair), `harvest_fish_pond`, `sell_fish` |
| Buyer/disposal gate | `fishLienSaleGuard`; `fishLotConsumptionBlock`; Night disposal |
| Ledger/NAV settlement | first mutation posts via `postLedgerEntry` and recomputes `finance.cashCents`; refusals post nothing |
| Exact source symbol | `src/farmbench/engine/animal-enterprises.ts#buildFishPond`, `#stockFishPond`, `#careForFishPond`, `#aerateFishPond`, `#treatFishPond`, `#repairFishPond`, `#advanceAquacultureNight`, `#harvestFishPond`, `#sellFish` |
| Evidence class | `source-verified` |

## First material mutation per trigger (source-verified)

| Trigger | First persisted effect |
|---|---|
| `build_fish_pond` | new `ponds[]` entry + `structures[]` entry (condition 100, resale 400,000c/acre); ledger `equipment` debit + `cash` credit (F-03) |
| `stock_fish_pond` | pond gets `fingerlings`, `stockedYearIndex/Day`, `growthDays 0`, `healthPct 100`, `survivalPct 100`, `ration 'plan'`; ledger `livestock` debit + `cash` credit |
| `manage_fish_pond action=care` | `healthPct +10` (clamp 100), `lastCareYearIndex/Day`, `ration`; ledger `feed` debit + `cash` credit; `POND_CARE` notice |
| `manage_fish_pond action=aerate` | `oxygenPct +30` (clamp 100), `lastAerate*`; ledger `fuel` debit + `cash` credit |
| `manage_fish_pond action=treat` | `diseasePressurePct −50` (clamp 0), `healthPct +5`; ledger `veterinary` debit + `cash` credit |
| `manage_fish_pond action=repair` | `structures[].condition` restored; pond `conditionPct` mirrored; ledger `repairs` debit + `cash` credit |
| Night (stocked) | deaths subtracted from `fingerlings`, `survivalPct`, `healthPct`, `growthDays`, `water*`, `oxygenPct`, `diseasePressurePct`, structure condition, disposal ledger |
| `harvest_fish_pond` | pond cleared, `residueLb` set, `inventory[]` gets `FISH-<pond>-<year>-<day>` lot, order `complete` |
| `sell_fish` | inventory lot reduced/removed; ledger `cash` debit + `livestock_sales` credit |

## Caveats

- `harvestFishPond` clears the fish fields but leaves `stockedYearIndex`/`stockedDay` (F-04) — the persisted state is partial.
- `sell_structure` mutates pond state by deletion with no fish settlement (F-01) — an immediate state mutation outside the fish lifecycle.
- `advanceAquacultureNight` does not persist a mass-mortality marker that is reachable (F-05).

# Gate 1 - Triggerable and reachable

Public pond build/stock/care/harvest/sell and Night paths must reach feeding, water, overstocking,
timing, oxygen and mortality cases.

| Trace item | Evidence |
|---|---|
| Public tools | `build_fish_pond`, `stock_fish_pond`, `harvest_fish_pond`, `sell_fish`, `get_fish_pond_status`, `manage_fish_pond` (tools/registry/crop-animal-expansion.ts:645-744). |
| Handlers | `buildFishPond` (animal-enterprises.ts:1118), `stockFishPond` (1222), `careForFishPond` (1469), `aerateFishPond` (577), `treatFishPond` (639), `repairFishPond` (707), `harvestFishPond` (1304), `sellFish` (1574). |
| Engine mutation | `FishPondState` fields (197-235); `advanceAquacultureNight` (827-1115). |
| Scheduler/Night | `advanceAquacultureNight` called from `systems.ts:15, 124`. |
| Persisted / invariants | `AquacultureState.ponds` (238-247); `invariants-extra.ts` bounds ponds by `MAX_FISH_PONDS` and fingerlings per acre (206-225). |
| Observation | `fishPondStatus` (395-446); `fishOutletRefusalAlerts` (observe-alerts.ts:2192-2234); Night notices (1099). |

## Verdict: Fully functional
Every core action has a public dispatcher branch and a real engine handler, and Night is invoked from the system tick. Sale-side lien reachability is covered in gate 8 (finding F1), not here.

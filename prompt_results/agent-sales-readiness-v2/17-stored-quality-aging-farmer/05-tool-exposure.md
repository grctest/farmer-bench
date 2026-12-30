# 05 — Tool exposure: can the agent reach storage and drying before a sale?

## Public tool surface

| Tool | Phase | Role in this lens | Live route |
|---|---|---|---|
| `get_observation` | `*` | sales slice + storage slice | `src/farmbench/tools/registry/observe.ts` |
| `get_storage_status` | `*` | read-only grain storage risk | `src/farmbench/tools/registry/observability.ts#getStorageStatus` |
| `get_spot_quote` | `*` | authoritative sale quote | `src/farmbench/tools/registry/quotes.ts#get_spot_quote` |
| `store_grain` | M/A/E | assigns a lot to a bushel bin and **stamps the aging clock** | `src/farmbench/tools/registry/storage.ts` |
| `unload_grain` | M/A/E | splits the combine tank into a bin | `src/farmbench/tools/registry/machinery-logistics.ts` |
| `manage_storage` | M/A/E | `estimate`, `prep_bin`, `enter_bin`, `dry`, `dry_batch`, `aerate`, `move`, `set_drying_temp`, `refuel_dryer`, `protect_clamp`, `bait`, `bin_prep_status`, `clean_bin`, `assign_bin_observer` | `src/farmbench/tools/registry/storage.ts` |
| `sell_spot` | E | sells through the elevator quote (haul-scheduled or delivered) | `src/farmbench/tools/registry/markets-tool-sell-spot.ts` |
| `settle_elevator` | M/A/E | settles a delivered lot's ticket | `src/farmbench/tools/registry/logistics.ts` |

All of these resolve through the public dispatcher and the `input-schema-fallbacks.json`
`tools` map (checked: `manage_storage`, `store_grain`, `sell_spot`, `settle_elevator`
present). `get_spot_quote`, `get_storage_status` and `unload_grain` have no
fallback entry but are directly reachable (`phase: '*'` or M/A/E).

Runtime proof: `probes/probe-dispatcher-aging-fast.ts` calls
`manage_storage action=dry` and `settle_elevator` through `invokeTool` on a
seed-1 run and gets `OK` from both (see [07-timing-payoff.md](07-timing-payoff.md)).

## Exposure gaps (all confirmed in code)

1. **Only `store_grain` stamps the aging clock.**
   `src/farmbench/tools/registry/storage.ts#storageQualityAtBinEntry` is called
   from `store_grain` (and its move/entry helpers). Neither
   `src/farmbench/tools/registry/machinery-logistics.ts#unloadGrainToolEntry`
   nor `src/farmbench/engine/bin-entry.ts#performBinEntry` writes or calls
   `storageQualityAtBinEntry`. A lot binned via the combine-tank unload (the
   natural path after harvest) has `storageStructureId` set but no
   `storageQuality`, so it does not age until the agent calls `store_grain`
   again.
2. **Storage capacity is effectively fixed at 1,000 bu.**
   `src/farmbench/engine/scenario.ts` opens with one `grain_bin_hopper` (1,000
   bu). `src/farmbench/tools/registry/structures.ts`'s `build_structure`
   hard-codes `structureId = 'grain_bin_hopper'` and returns
   `DUPLICATE_STRUCTURE` if it exists, and `store_grain` refuses a lot larger
   than available capacity (`UNSAFE_STORAGE`, no partial split). So a 40-acre
   corn harvest cannot be binned; the agent can age at most one bin (1,000 bu)
   unless a harvest is unloaded through the 350-bu combine tank first.
3. **`dry` requires a bushel lot and a serviced dryer.**
   `src/farmbench/tools/registry/storage.ts#dryBatch` returns `NON_GRAIN_LOT`
   for non-bu lots and `DRYER_BROKEN` when a persisted dryer is out of service
   (no persisted dryer is treated as serviced). It accepts a caller
   `targetMoisturePct` (clamped by `safeStorageMoisture`), which is fine; it
   ignores caller `dryingTempC`/`exposureHours`/`rateCentsPerBu` and echoes
   them in `ignoredArgs`.

## Verdict

**Exposed.** Every stage of the storage → dry → sale loop is reachable
through public tools on the dispatcher. The blocker is not tool exposure but
the two seams above: the unload path never starts the aging clock and the farm
cannot hold more than one 1,000-bu bin.


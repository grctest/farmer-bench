# Gate 5 — Persistent

**Verdict: pass (with caveats).** Pond state, condition, `installedYearIndex`, residue, water stamps, mortality debt and lot grade survive the documented day/phase/year boundaries. Two persistence defects exist at harvest and structure sale.

## Trace tuple

| Field | Value |
|---|---|
| Public tool/action and schema | Night `advanceAquacultureNight`; `harvest_fish_pond`; `sell_fish`; `sell_structure` |
| Registration and availability predicate | Night system; phase `M/A/E` tools |
| Handler | `crop-animal-expansion.ts`; `systems.ts` |
| Engine mutation | `advanceAquacultureNight` writes pond + structure + ledger + notices; `harvestFishPond` clears fish fields and keeps `residueLb` |
| Scheduler/Night caller | `systems.ts#createAquacultureSystem` |
| Persisted state | `ponds[]` (all fields), `structures[]`, `inventory[].grade`, `ledger`, `notices` |
| Observation/alert | status/observation; all `POND_*` notices |
| Recovery action | care/aerate/treat/repair |
| Buyer/disposal gate | sale uses persisted `lot.grade`; no re-grade path |
| Ledger/NAV settlement | disposal/condition/NAV persist across ticks; no reset |
| Exact source symbol | `animal-enterprises.ts#advanceAquacultureNight`, `#harvestFishPond` |
| Evidence class | `source-verified` |

## Persistence checks

| State | Survives next tick? | Survives phase change? | Survives year rollover? | Notes |
|---|---|---|---|---|
| `fingerlings` | yes | yes | yes | integer, invariant-checked |
| `healthPct`, `survivalPct` | yes | yes | yes | clamped |
| `growthDays` | yes | yes | yes | <= 120 |
| `conditionPct` | yes | yes | yes | structure-driven; stale after event damage (F-10) |
| `installedYearIndex`, `installedDay` | yes | yes | yes | never reset |
| `stockedYearIndex`, `stockedDay` | yes | yes | **stale after harvest** | harvest keeps them (F-04) |
| `residueLb` | yes | yes | yes | no consumer (F-19) |
| `waterLPerAcreToday` | yes (constant) | yes | yes | demand, not delivery (F-07) |
| `waterDeliveredLToday`, `waterShortagePct` | yes | yes | yes | written each Night; not surfaced in status (F-07) |
| `oxygenPct`, `diseasePressurePct` | yes | yes | yes | recomputed daily unless aerated/treated that day |
| `lastAerate*`, `lastTreat*` | yes | yes | yes | once-per-day guard |
| `worstNightDeaths*` | yes | yes | yes | no consumer (F-05) |
| mortality disposal debt | yes (posted to ledger) | yes | yes | no once-key (a replay of the same Night would post again) |
| lot `grade` | yes | yes | yes | frozen at harvest; `sellFish` reads it |

## Caveats

- Harvest leaves `stockedYearIndex`/`stockedDay` (F-04) - enables out-of-season restock on a carry-over-like pond.
- `sell_structure` deletes pond state without any fish settlement (F-01).
- No `once` key on the Night disposal posting; replay of the same Night is not idempotent.

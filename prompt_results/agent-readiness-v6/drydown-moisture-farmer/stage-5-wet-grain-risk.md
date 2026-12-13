# Stage 5 - Wet-grain risk

Fixed setup: seed 42, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365
days. Runtime not re-probed. All claims source-verified.

## Evidence matrix

| Trace field | Value |
|---|---|
| Night caller | `markets` system `run` (`src/farmbench/engine/market-system.ts:42-...`), installed at `systems.ts:207`; Night branch at `:549-710` |
| Wet clocks | `advanceWetHoldingClocks` (`src/farmbench/engine/storage-logistics.ts:809-...`) called every tick with the phase-window hours (`market-system.ts:531-548`) |
| Heating risk | `siloHeatingRisk` (`storage-logistics.ts:1050-1078`) per lot (`market-system.ts:664-680`) |
| Shrink | `grainNightShrinkLoss` (`src/farmbench/engine/drying.ts:721-...`) (`market-system.ts:676-684`) |
| Mycotoxin | `mycotoxinRiskIndex` (`src/farmbench/engine/drying.ts`) - shared with sale grade caps |
| Prep | bin prep freshness multiplier (`market-system.ts:620-640`) |
| Alerts | `WET_HOLDING_LIMIT` notice (`market-system.ts:531-548`), `SILO_HEATING` notice with realized loss (`:695-710`) |
| Posting | quantity/value shrink and heating loss are applied once per Night to the lot and summarized as realized loss |

## Traced behavior

- Warm/wet warnings precede loss: the wet-limit notice fires when a lot reaches
  its limit, and the heating notice reports the priced bushel loss in the same
  Night it is applied (`market-system.ts:695-710`).
- Stored vs staged lots differ: `stored` lots use bin spoilage and mixing
  factors, while staged outdoor lots take open-air exposure
  (`market-system.ts:648-663`).
- Bin mixing: `binMixingSpreadPct` from all lots in the same structure
  (`market-system.ts:644-657`).
- One-time posting: the Night pass applies the loss to the inventory lot once;
  no second system calls `grainNightShrinkLoss` (grep: only `market-system.ts`
  and the module itself).
- A dried lot is not billed elevator drying again: `settle_elevator` subtracts
  `dryingFeePaidCents` recorded by the dryer path
  (`src/farmbench/engine/drying.ts:813-871`,
  `src/farmbench/tools/registry/logistics.ts:1643-1665`).

## Verified finding

- **D31-R4 (Low, from stage 4):** a lot re-wetted by aeration has no wet clock,
  so `wetBin` is false in the Night pass (`market-system.ts:661-663`) and the
  heating path skips it.

## Stage verdict

**Fully functional (source-verified)** for harvest-stamped wet lots: clocks,
heating, mixing, staged exposure and shrink are real, warned and posted once.
The aeration re-wetting gap is the only seam found.

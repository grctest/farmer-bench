# 07 — Profit

## Scope

Does a fixed-seed 365-day year reward good storage and punish humid or crystallized honey, or is storage cosmetic?

## What the model says

- Storage quality is wired into valuation: `apiaryStorageQuality` → `lotGradeMultiplier` → minted lot `valueCents` → `settledLotPriceCents` at sale. A downward grade always cuts payable cash (multipliers 1 / 0.9 / 0.72 / 0.4).
- The weather chain runs on the Night tick from the seeded daily weather (`relativeHumidityForDay` → `weatherForRunDay` → `advanceHoneyStorage`), so a fixed seed produces a deterministic storage climate; the same seed and same harvest day produce the same grade.
- A seed-1 model-level 365-day run of the exact storage chain (honey present from the day-60 nectar season) shows the consequence of over-storing:
  - day 60: `A`, loss 1.2 %, stored humidity 68 %;
  - day 120: `C`, loss 9.4 %;
  - day 180: `C`, loss 13.2 %;
  - day 240: `C`, loss 16.1 %;
  - day 300: `C`, loss 18.6 %;
  - day 360: `processing`, loss 20.8 %.
  Storage is therefore not cosmetic: holding honey for the full year without selling downgrades it to processing by late season under seed 1.
- The carryover cost is priced (`HONEY_CARRYOVER_STORAGE_CENTS_PER_LB_WEEK = 3`, [bees.ts:486](../../../src/farmbench/engine/bees.ts)) and posted once per week by `manageBeesStorage`.

## What breaks the profit loop today

1. **The cash leg is blocked (H-1).** Because harvested honey lots have no traceability origin, `sell_product` rejects them with `TRACEABILITY_INCOMPLETE`. A full 365-day honey play harvests honey and then fails to convert any of it to cash through the public tool surface. This is the dominant blocker for a profitable year and is independent of storage quality.
2. **Storage cost is avoidable.** Carryover is only charged when `manage_bees action:storage` is called; an agent that never invokes it avoids the weekly cost while still being allowed to harvest/sell. That creates a non-obvious profitable-neglect strategy.
3. **Temperature half of the storage model is inert.** Under seed 1, stored temperature never exceeds 30 °C (no `storage too warm`) and never stays under 10 °C for 90 days (no crystallization), so the profit effect of storage is essentially the humidity/moisture path. The warm/cool narrative is under-calibrated even though the code supports it.
4. **No storage-choice lever.** An agent cannot buy a cool/dry store to protect grade; it can only time harvest and sales. If the benchmark intends "good storage" as a controllable decision, it is currently a pure wait/over-store trade-off.

## Economic verdict

Storage quality is **live and consequential**, not cosmetic: the probe showed identical 66 lb lots worth 33,000 cents (A) vs 13,200 cents (processing) with the same weather seed, and the 365-day model shows a held lot degrading to processing. However, the fixed-seed year is **not currently profitable through the public tool surface** because the sale step cannot settle untraceable honey lots. After the H-1 fix, a profitable strategy exists: harvest within capacity, sell promptly (or during low-humidity windows) before the humidity-driven grade loss compounds, and price residue holds.

## What to verify after fixes

- A full seed-1 365-day dispatcher run (`createRun` + `createSession`) that establishes a colony, harvests honey in the Evening during the nectar season, sells each lot, and records cash, lot grades, `storageLossPct` and terminal NAV.
- A paired counterfactual: same seed, same harvest quantities, one run sells promptly and one holds to day 300; the prompt-sale run must show higher realised honey revenue.
- A negative test that a colony under forced-treatment withdrawal cannot harvest or sell while a clean sibling colony can.

## Evidence

- `source-verified`: storage→grade→lot value→settlement chain; carryover constant and posting path.
- `runtime-probed` (seed 1): grade/value differences; parseable 365-day `advanceHoneyStorage` + `dailyWeather` run; `TRACEABILITY_INCOMPLETE` sale block.
- Not executed: full 365-day dispatcher season run (runtime cost), so the absolute terminal NAV/profit figure is not measured.
- Lat references: [lat.md/livestock.md](../../../lat.md/livestock.md), [lat.md/enterprise-economics.md](../../../lat.md/enterprise-economics.md), [lat.md/weather.md](../../../lat.md/weather.md).


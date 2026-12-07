# Causal-chain matrix — sugar beet

Run identity: seed 1, standard, 365-day horizon (730 for year-boundary). Runtime not re-probed.

Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence
---|---|---|---|---|---|---|---|---|---|---
Baseline | Plant Apr 1–20, lift with `beet_defoliator_lifter`, clamp protected, deliver under coop contract | Full stand, scoped lift, `clampCondition=protected` | Normal sucrose/tare | None | History row with yield | n/a | Holding window normal | Contract basis 4800¢/t | One ledger set; NAV from inventory | source-verified
N1 Late plant + freeze | Plant after Apr 30 | `void_uninsured`, fitness ×0.7; late tier 0.008/day | Sizing pushed into frost | Lower sugar at harvest | Field history row | Replant only under deadline 125 | Late-planting loss observable | Lower value factor | Single posting | source-verified `timing-curves.ts:409,964,1032`
N2 Skip harvest | Leave mature roots unharvested | Stand stays; no yield row | Frost exposure of standing field | Rotation pressure next year | Planting row without yield persists | None free | Field status | No lot/sale | No sale posting | source-verified; **no unharvested marker** (`field-history.ts:694`)
N3 Generic lifter | Bind a non-beet lifter | Lot quantity ×0.94 (6% tare/breakage) | Higher tare → lower value factor | Tare into price | Lot persists | Careful re-lift not modelled as a separate pass | Could be silent (no notice read) | Lower cash | One sale | source-verified `crop-completion-harvest.ts:1149`
N4 Overlong/unprotected clamp | Hold >30 d or `warm/wet/frozen` | `storageLossPct` rises, sugar falls, tare rises | Value factor drops to floor | Neighbour lots decay same pass | Survives rollover via `storedDay` | `protect_clamp` 1,200¢ once | `root-holding` alert medium, `sell_spot` | Lower book value | No double count | source-verified `crop-quality.ts:1540,266,416`
N5 Bypass coop | Route sample lot elsewhere/donate | Outlet must read same grade | Fallback 0.8×, not premium | Cash channel | Lot consumed once | None | n/a | No mint | Ledger once | source-verified `timing-curves.ts:1082`, `market-sale-paths.ts:655`
N6 Year rollover | Carry clamp + sample lot | `storedYearIndex` elapsed carries | Rotation/plow legacy | Next-season field | Persisted | Plow required | Alerts | Same grade | Invariants | source-verified; unharvested gap
N7 Protect then deliver | `protect_clamp` then sell | Storability +0.1 (cap .95), condition protected | Slower decay, no restore | One lot | Persists | 1,200¢ once; second call refused | OK | Better value, no mint | One debit | source-verified `storage.ts:150,173`
P1 On-time + scoped lifter | Timely plant/defoliate/lift | Higher sugar, lower tare | Better grade | n/a | History with yield | Real costs | Normal | Contract basis | One set | source-verified
P2 Careful lift + protected clamp | Protect at entry | Condition protected | Slower sugar loss | n/a | Persists | Real clamp/freight | OK | Preserved factor | No mint | source-verified
P3 Frozen lot to feed | Divert to feed outlet | Inventory consumed | Feed value only | Feed buyer | No saleable lot | None | n/a | No sale cash | Liability truth | partially verified (feed path not re-traced)
Bypass: value-factor > 1 | High-sugar low-tare lot | valueFactor up to 1.2 | Higher lot value | Sale | Lot | n/a | n/a | **cash cap not fully verified** | one posting | open question

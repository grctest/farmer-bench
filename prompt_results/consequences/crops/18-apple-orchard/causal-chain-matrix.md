# Causal-chain matrix — apple orchard

Run identity: seed 1, standard, 365-day horizon (730 for bearing/removal). Runtime not re-probed.

Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence
---|---|---|---|---|---|---|---|---|---|---
Baseline | Establish apple block, prune dormant, thin to 65 | Block + structure; stamps set | Age grows toward bearing (4 yr) | NAV structure | Stamps/history | n/a | Block view | No sale in horizon | One establishment posting | source-verified
N1 Skip prune + over-thin a bearing block | Neglect | Factor ×0.85; overload term | Lower grade/yield | NAV | Stamps absent | Prune clears injury | Overdue alert | Lower value | One harvest | source-verified `:1286`, `:1288`
N2 `plant_crop` apple / harvest juvenile | Bypass | Rejected non-catalog id / `NOT_BEARING` | None | n/a | n/a | Wait for bearing | Rejection | No lot | No posting | source-verified `:864`
N3 Frost/winter exposure | Cold | `frostInjuryPct` persists | Factor ×(1−min(.5,injury/100)) | NAV | Persists | Prune clears | Hardiness provisional (-2 °C) | Lower | n/a | source-verified `:1294`; `water-rights.ts:1177`, `:1194`
N4 Skip harvest a bearing year | No harvest | No lot; skipped marker | Yield-history gap | Biennial mean | Persists | Next-year harvest | Block view | No sale | No posting | source-verified `:928`
N5 Move disease between blocks | Diseased block | `recordBlockDiseasePressure` | Successor host pressure | `orchard_replant` group | History on removal | n/a | Disease pct shown | n/a | n/a | source-verified `:702`, `:1225`, `crop-quality.ts:1635` (**prompt drift**)
N6 Year rollover | Carry stamps/history/condition | Recomputed by year | No reset | NAV | Persists | n/a | Alerts | Same | Invariants | source-verified
N7 Relabel/sell low-grade or liened, then remove | Bypass | Refusal / lien block | n/a | n/a | Lot | Dispose once; salvage at resale basis | Rejection | No cash mint | One exit | source-verified `:1055`, `:1058`, `:1213`
P1 Prune, thin to target, harvest in bearing year | Care | Bounded factor | Published grade | NAV | History | Real cost | n/a | One lot | One posting | source-verified
P2 Sell lien-clear and remove block | Exit | Cash + structure release | Residual history | Successor | History row | Salvage | n/a | Cash | One set | source-verified
P3 `get_perennial_status` pre-commitment | Avoid juvenile block | Horizon warning | Capital preserved | n/a | n/a | None | Status tool | No fake sale | n/a | source-verified

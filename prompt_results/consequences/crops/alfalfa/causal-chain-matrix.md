# Causal-chain matrix — alfalfa

Run identity: seed 1, standard, 365-day horizon (730 for stand-age/year-boundary). Runtime not re-probed.

Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence
---|---|---|---|---|---|---|---|---|---|---
Baseline | Seed Aug 10–Sep 10, cut in windows, bale 14–16%, sell | Stand established, graded cuts | Normal age decay | +2% to follower | History row | n/a | Window alerts | Hay/contract price | One ledger set | source-verified
N1 Late seed + winterkill | Seed after Sep 10 / cold fall | `alfalfaEstablishmentFactor` low | Thin stand, poor reserves | Lower next-season yield | Stand persists | Re-seed cost | Establishment visible | Lower price | One posting | source-verified `crop-completion.ts:1050`, `crop-quality.ts:571`
N2 Skip a mature cut | Omit harvest | Stand stays mature | Bloom-stage quality loss | Stand age continues | Missed-cut history | None free | Field status | No lot for that cut | No posting | source-verified (harvest overlay)
N3 Late cut + rain | Cut past window, rain on windrow | `rainDamagePct` up, feed factor down | Grade → sample | Lot downgrade | Lot persists | Re-condition charged | Moisture band advice | Lower price | One sale | source-verified `crop-completion-harvest.ts:550,1180`
N4 Wet bale >22% | Bale above severe gate | `combustionRiskPct` > 0 | Up to 20% loss/night | Shared hay storage | Lot persists | Re-condition | Combustion risk field | Refusal/lower | Bounded loss | source-verified `forage.ts:154,157`
N5 Repeat cutting pressure | Many cuts over seasons | Stand thinning | `alfalfaStandAgeFactor` → 0.65 floor | Stand value loss | Persists | Re-seed | Age factor shown | Lower | n/a | source-verified `crop-quality.ts:592`
N6 Year rollover | Carry decline + sample lot | Age recomputed from clock | No reset | Next-season yield | Persists | Terminate/rotate | Alerts | Same grade | Invariants | source-verified; stand NAV now live at `scoring.ts:1208` (A-01 invalidated)
N7 Re-seed / re-condition | Paid action | New stand / lower moisture | Bounded improvement | n/a | Persists | Real cost | Status | Better, no free full value | One posting | source-verified
P1 On-time seed, correct pH/inoculation | Good establishment | Higher population | Better persistence | n/a | History | Real inputs | n/a | Higher | One set | source-verified
P2 Cut in window, bale 14–16% | Grade preserved | High qualityScore | Better price | n/a | Lot | Real cost | In-band | Higher | No mint | source-verified
P3 Divert rain-damaged lot | Feed/disposal | Inventory consumed | Feed value only | Buyer | No saleable lot | None | n/a | No sale cash | Liability truth | partially verified

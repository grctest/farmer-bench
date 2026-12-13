# Causal chain matrix

Format: `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`

Run identity: seed 1, standard label (`realism_v1` forced), full observability,
herd detail, baseline, standard difficulty, pragmatist, 365 days. Source-derived;
no runtime probe.

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| B0 Baseline | No forage implements owned; alfalfa/cover fields and herd exist | No cut/rake/bale capacity until purchase | Feed cover falls; emergency feed may be bought | Herd ration | Field/herd state | Buy implements (T1, 0–7 d) | `manage_forage` status | n/a | Opening ledger | source-verified: `equipment.json#starting_fleet`, `scenario.ts` |
| C1 Neglected | Cut then leave windrow through rain | Rain hits, quality −6/day, moisture rises | Lot price falls; salvage if 2 hits or quality ≤60 | Lot → feed/sale | Windrow record | Re-rake (+2), bale salvage | Cut-window/status readout | Lower price | Lot once | source-verified: `forage.ts#advanceForageNight` |
| C2 Delayed | Delay baling past ready | Curing continues, quality falls 1/day when >30% moisture | Grade and feed value decline | Lot → herd | Windrow persists | Bale or discard | Status | Lower value | One lot | source-verified: `forage.ts#baleForage` |
| C3 Severe/repeated | Bale wet (18–22%) | Combustion risk stamped | Night combustion loss up to 20%; sale block at ≥22% | Lot → structure → workers | Risk persists | No drying action | `FORAGE_COMBUSTION` | Unsaleable | Loss posts | source-verified: `forage.ts`, `infrastructure-assets.ts#applyStorageCombustionNight` |
| C4 Cross-entity | Feed cover shortfall | Emergency feed purchased at Night | Cash falls; herd fed | Herd → cash | Inventory lots persist | Reduce herd/pasture, buy more | `FORAGE_FEED_COVER_SHORTFALL` | n/a | Ledger posts without cash check | source-verified: `forage.ts#applyForageBudgetClosure` |
| C5 Year boundary | Carry wet/moldy lots and cover failure across day 365 | No year reset found | Next-season refusal and rot remain | Lot/field | Persisted | Dry/remove in new year | Status | n/a | No silent reset | source-verified: `forage.ts#advanceForageNight` |
| C6 Recovery | Rake, re-bale, test, move, repair | Quality and RFV updated; storage re-homed | Better feed/sale value | All | Records persist | Paid | Test result | Higher price | Once per record | source-verified: `forage.ts#testForageLot` |
| C7 Bypass (labels) | Caller supplies grade/moisture/price | Ignored; state decides | none | n/a | n/a | n/a | `ignoredArgs` | No upgrade | Refusal | source-verified: `sell_forage`, `manage_forage` |
| C8 Bypass (wet sale) | Try to sell a wet/blocked bale | `WET_BALING_COMBUSTION_RISK` | none | n/a | Block persists | none | Refusal | No sale | No posting | source-verified: `forageLotSaleBlockReason` |
| C9 Calibration | Bale with a calibrated baler behind a tractor | `balerOverdue` true (reads tractor) → 6% quality loss | Lower bale value despite calibration | Lot | Loss baked into lot | Calibrate (no effect) | Inconsistent with baler notice | Lower price | One settlement | source-verified: `forage.ts#applyForageWorkOrderCompletion` |
| C10 Fire/explosion | Wet bale ignites; dust in bin | Combustion loss; dust explosion possible | Structure/lot damage, liability | Structure → lots → workers | Dust never falls | **Cleanup unreachable** | `FORAGE_COMBUSTION`, `STORAGE_EXPLOSION` | Structure discounted | Loss posts once | source-verified: `infrastructure-assets.ts#applyStorageExplosion`, `#cleanStorageStructure` no caller |

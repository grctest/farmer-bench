# Causal-chain matrix — sugar beet

Identity: seed `1`, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation
`baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730 for rotation/year-boundary
rows), `realism_v1` for zone/frost seams. Runtime **not re-probed** (no tests, lint, typecheck,
`lat check`, probe or provider). Evidence labels: **source-verified**, **committed-artifact**,
**historical**; no row is runtime-probed.

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline (P1) | Plant Apr 1–20, lift with `beet_defoliator_lifter` in window | Stand persisted with priced potential; seed charged | Sugar/tare graded from quality; lot minted | Rotation row recorded | Stand cleared, plow flag set | None needed | Field status, sugar-beet note | Spot or contract | One lot, one harvest summary, ledger balanced | source-verified |
| Baseline clamp (P2) | Store root lot, `protect_clamp` before frost | 1,200 ¢ storage/cash post; `protected`, storability +0.1 ≤0.95 | Slower decay, no frost exposure | None (no root contagion) | `storageQuality` persists | Paid protection only | Clamp days, frostProtected | Same gate | One posting per call; NAV lot value | source-verified |
| Lawful disposal (P3) | Frozen/unsound lot to food bank | Inventory reduced, no cash | Standing recorded | None | Lot removed | `donate` only | Donation row | No saleable lot, no NAV credit | No ledger mint; NAV neutralized | source-verified |
| N1 late/wrong window | Plant before Mar 25 or after Apr 30; final date May 10 (run day 71) | Lower `plantingFitness`; post-deadline 0.7 void factor | GDD shortfall; frost-killed pre-mature stand (hardiness 2 °C) | Shared crew/machine | Stand persists until fail/rollover | Replant only on failed stand | Window warning, deadline row | Low/no tonnage | Seed debited once | source-verified |
| N2 skipped harvest | Leave mature roots past Nov 15 | Stand stays `mature`; no lot | No in-ground freeze/rot: kill gates skip `mature` | Rotation row only | Stand blocks planting; cannot terminate healthy stand | Harvest next fall window, or nothing | No unharvested marker; plow alert absent | No sale | No lot, no settlement | source-verified |
| N3 skipped defoliation / generic lifter | Lift without scoped lifter (acknowledged mismatch) | 6% `lifterBreakagePct`; 18% header loss + 5% dockage | Lower quantity into grade/value | Machine capacity | `harvestReport` stamp | No re-lift; next season only | Machine verdict; no beet handling alert | Lower payable | Single lot mint | source-verified |
| N4 clamp failure | Hold >30 d or unprotected | `clampHoldDays` stored; decay runs nightly | Quadratic sugar/tare loss; rot multipliers 1/1.8/2.4/3; 5%/night frost only in `frost` event | No bin-mixing for roots | Lot and quality persist | `protect_clamp` 1,200 ¢ once per call | 20-day and >30-day alerts | Lower factor/grade | No ledger write-down | source-verified |
| N5 sample lot bypass | Sample-grade beet to another buyer or donation | Grade `sample` persisted | 15% haircut at spot/contract; donation pays nothing | Every outlet reads lot grade | Grade survives rollover | None | Field note bands | No premium relabel, no cash mint | One posting | source-verified |
| N6 rollover | Carry rotation pressure and clamp lot across day 365 | Clock-only rollover keeps all state | Next beet within 3 years penalized | Field history (4 seasons) | Stand, lot, contracts carried | Rotate away or till | Plow/rotation alerts | Aged lot lower | Ledger carried; NAV re-marked | source-verified |
| N7 re-protect | Protect, then `store_root_crop` with `frozen`, then protect again | Second 1,200 ¢ charge; storability ratchets | Marginal decay reduction only | None | `protected` stamp overwritten then restored | Repeated paid call | Clamp row | Slightly better holding | Two postings, no value restore | source-verified |
| Neglected: no contract | Harvest without signed buyer | `contractFactor` 0.8 on lot value | Lower spot payable | Fallback alert | `harvestReport.contractSettlementMode` | `sign_marketing_contract` | `CONTRACT_FALLBACK_APPLIED` | 0.8× book, capped by base | One posting | source-verified |
| Delayed: late-in-window plant | Plant Apr 21–30 | Calibrated late tier 0.008/day | Lower GDD by harvest; possible immaturity | None | Stand persists | None | Late tiers in deadline | Lower yield | Seed once | source-verified |
| Severe/repeated: beet on beet | Second beet within 3 years | Rotation penalty at stand quality | Lower cumulative quality → lower sugar | Pathogen/weed pressure | 4-season history | Rotate 3 years | Rotation warning | Lower grade/factor | No double post | source-verified |
| Cross-entity: shared lifter | One lifter across fields, breakdown | Order paused, machine held | Harvest window closes while waiting | Shared machine capacity | Paused order up to 21 days | Repair + `activate_work_order` | Paused alert with both tools | Late/delayed lot | No phantom completion | source-verified |
| Year-boundary: unharvested stand | Roll over with a mature stand | Field occupied all winter | No marker, no plow duty | Plain rotation row | Stand survives | Next fall harvest | No beet unharvested alert | None until then | No settlement | source-verified |
| Recovery: crusting replant | Heavy rain before emergence | `crustLossPct`, `replantRecommended` | Thin stand; remaining-season GDD quote | None | New stand replaces failed one | Seed paid again | Crust alert, `REPLANT_REQUIRED` | Salvaged season | Second seed expense | source-verified |
| Bypass: contract then elevator | Sign co-op contract, sell spot, default delivery | Lot value at contract factor 1 | Shortfall penalty at ~spot + 15 ¢/unit | Buyer standing hit | Contract defaulted | Appeal or pay lien | Shortfall notice | Higher spot then cheap buyback | Two postings; lien scheduled | source-verified |
| Bypass: relabel/split | Caller price, grade label, lot split | Ignored or persisted refusal | None | All outlets read same lot | Same truth | None | `ignoredArgs` | No upgrade | One settlement | source-verified |

Notes: "P1/P2/P3/N1–N7" are the prompt's required scenarios. The quadratic clamp decay, the
event-gated frost and the unreachable `stateDerivedValueFactor` branch are the three places where
the source-derived chain disagrees with the design text; they are detailed in
`findings-and-fixes.md`.

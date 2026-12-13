# Causal-chain matrix — potato

Dynamic field/lot/machine ids come from persisted state and are not invented. Evidence: **SV**
source-verified, **CA** committed-artifact, **H** historical. Runtime not re-probed.

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline (P1/P2) | Plant on time with `potato_planter_4row`, spray blight window, lift with `potato_harvester_2row`, cure | Stand with date factor; blight pressure low; lot graded US No.1 with storability ≥0.82 | Cool cellar keeps monthly loss near 1–3% | None | Stand → lot → cellar record | Protect clamp 1,200¢ if needed; real seed/spray/labour cost | Cure forecast, spray window | Contract outlet pays; no fallback without buyer | Seed/spray/fuel/sale post once | SV |
| N1 late/cold planting | Plant before Mar 25 or after May 5 | Soil-temp gate 7.2 °C; calibrated late tier 0.8%/day from Apr 26; void 0.7 after day 140 | Tubers bulking when blight/frost arrives; lower GDD | Blight pressure → cure grade | Stand persists | Replant if triggered | Late window warning | Lower grade/quantity | Same posting | SV |
| N2 skipped harvest | Leave mature tubers past Oct 15 | Stand occupied; field.cropQuality keeps last blight pressure | Frost/rot exposure and harvest overlay penalty if later lifted | Field remains consequential | Stand persists into next year | Late lift with losses; till | Field status occupancy | No sale | No phantom lot | SV |
| N3 generic digger / bruise | Bind a non-potato digger or lift stony ground rough | Scope rejection at activation, or bruisePct 2 + stone 6 + delay 2 | Bruise caps grade at 10/25 and raises cellar loss floor | Bruised lot → shared cellar via mixing share | bruisePct persists on the lot | Sort; protect clamp | Bruise grade in status | US No.2/sample everywhere | Value falls; no mint | SV |
| N4 cure/cellar failure | Skip cure or hold warm/wet | `potatoCureOutcome` lowers storability (clamped 0.45–0.95); cellar rot share rises | Night monthly loss up to 12%+; grade falls; `cellarRotPct` to 60 | Shared cellar neighbours | `storageQuality` monotone | Protect clamp (+0.1 storability, 1,200¢) | Holding-window and cellar alerts | Lower price at every outlet | Storage debit once; NAV falls | SV; window defect PT-2 |
| N5 late blight | Follow a solanaceous crop and skip sprays | Harvest `blightPressure` up to +0.125 from successor pressure; disease factor down | Cure storability down 0.3 × blight; grade sample at ≥0.55 | Predecessor → pressure → lot | `fieldHistory` 4 seasons; lot grade | Spray in window; protect clamp | Spray window alert | Sample/discounted | Same | SV |
| N6 year boundary | Carry sample lot and plow obligation past day 365 | State unchanged at rollover | Next potato season inherits rotation pressure; plow must be done | Next stand | Persisted | Till; rotate | Plow alert | Lower next-season outcome | No reset/heal | SV |
| N7 re-cure/sort | Sort a bruised lot, protect clamp, resell | Storability +0.1 once; grade may stay | Residual rot/loss not reversed | Sale | Lot persists | 1,200¢ + labour | Storage status | Better price only if grade truth improves | Cost once | SV |
| Bypass: plow | Plant the follower through the zoned path with plowRequiredNext | No rejection | `plowPenaltyFactor` 0.85 only | Next stand | Plow flag remains until till | Till later | Plow warning | Lower yield | Same | SV (PT-1) |
| Bypass: relabel | Caller passes a better grade/price | Grade derived from lot; price bounded by quote | None | None | None | None | ignoredArgs | Same | No mint | SV |
| Cross-entity: no contract | Harvest potato without a signed buyer | Harvest applies 0.8 contract factor, report `spot_fallback` | Sale path refuses `no_contract` | None | Refusal reason | Sign contract | Report says fallback | Unsaleable, zero cash | No mint | SV (PT-3) |

## Year-boundary assertions

- Potato is annual: no silent stand reset; plow flag and history persist.
- Cellar lots, grades and receivables persist.
- Not re-probed.

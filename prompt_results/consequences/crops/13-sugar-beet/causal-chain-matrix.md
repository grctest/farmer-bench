# Causal-chain matrix — sugar beet

Dynamic field/lot/machine ids come from persisted state and are not invented. Evidence: **SV**
source-verified, **CA** committed-artifact, **H** historical. Runtime not re-probed.

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Baseline (P1/P2) | Plant in window, timely lift with the beet lifter, clamp protected, deliver | Stand with calibrated factor; lot US No.1, sugar ≥16, tare ≤10, storability ~0.9 | Clamp holds value near 1–3%/30d | None | Stand → lot → clamp | Protect clamp if needed; real seed/fuel/freight | Status shows sugar/tare and clamp | Coop pays; 0.8 spot fallback without contract | Seed/N/fuel/sale post once | SV |
| N1 wrong window | Plant before Mar 25 or after Apr 30 | Soil gate 4 °C; calibrated late 0.8%/day from Apr 21; void 0.7 after day 130 | Missed 1,550 GDD; roots sizing at frost | Frost → stand kill | Stand persists | Replant if triggered | Late warning | Lower quantity/grade | Same posting | SV |
| N2 skipped harvest | Leave roots past Nov 15 into freeze | Stand occupied, hardiness 2 °C | Frost kill/rot; if lifted later, storability falls | Field stays consequential | Stand persists into next year | Late lift; till | Field status | No sale or low grade | No phantom lot | SV |
| N3 no defoliation / generic lifter | Skip defoliation or bind a generic lifter | No defoliation gate exists; generic lifter prices 6% tare/breakage | Tare rises, value factor falls | Tare → price | Lot persists | Sort; careful re-lift | None for defoliation | Lower price | Value reduced | SV (SB-4) |
| N4 clamp failure | Hold past 30 days or unprotected | `store_root_crop` defaults to `protected`; if declared warm/wet/frozen the multiplier is 1.8/2.4/3 | Sugar −0.015/day, tare +0.01/day, monthly loss up to 0.6 | Shared clamp structure condition | `storageQuality` monotone | `protect_clamp` 1,200¢ (+0.1 storability) | Clamp days/condition alert | Lower value at every outlet | Storage debit; NAV falls | SV (SB-2) |
| N5 coop refusal | Deliver a low-sugar/high-tare or frozen sample lot | Grade `sample`, value factor ≤1 | 15% grade discount at every outlet | None | Grade persists | Feed diversion | Grade status | Sample at all outlets | Refusal disposal if hard | SV |
| N5b coop bypass | Sell unsigned at spot | 0.8× fallback at harvest and sale | No premium | None | Mode persists | Sign contract | Report shows spot_fallback | 0.8× price, not refused | Same | SV |
| N6 year boundary | Carry sample lot, clamp and plow obligation past day 365 | Unchanged at rollover | Next season rotation pressure; plow still owed | Next stand | Persisted | Till; rotate | Plow alert | Lower next-season outcome | No reset/heal | SV |
| N7 protect clamp | Protect a clamp then deliver | Storability +0.1 once; clamp protected | Future loss falls; past damage remains | Sale | Lot persists | 1,200¢ | Storage status | Better price only from lower future loss | Cost once | SV |
| Bypass: plow | Plant the follower via the zoned path | No rejection | 0.85 yield factor only | Next stand | Flag persists | Till later | Plow warning | Lower yield | Same | SV (SB-1) |
| Bypass: value factor | Sell a lot with value factor >1 | Payable capped at grade-adjusted market | None | None | None | None | Quote | No cash above quote | No mint | SV (SB-3) |
| Cross-entity: rotation | Sugar beet after sugar beet inside 3 years | Rotation factor down | Lower quality/yield | Rotation → stand | fieldHistory | Rotate | Rotation warning | Lower revenue | Same | SV |

## Year-boundary assertions

- Annual sugar beet is not silently reset at day 365; clamp lots and receivables persist.
- The plow obligation remains until a completed till.
- Not re-probed.

# Stage 09 — Profit, invariants and repeatability

## Stage verdict

**Technical: partially verified. Economic: negative for the four audited lines.** The accounting and state invariants are internally consistent and survive Night ticks and the processing window. Source unit arithmetic shows that no published field/produce crop can earn the packhouse premium back from the published labour and energy rates. No fixed-seed run was executed, so no runtime profitability or second-season persistence claim is made.

## Reconciliation model (source-verified)

For one processed kilogram of raw lot value `v` (cents/kg), line profile `(labourMinutesPerKg, energyCentsPerKg, valuePremiumPct, trimLossPct)`:

- incremental inventory revaluation = `v × (1 − trimLossPct) × (1 + valuePremiumPct/100) − v`
- cash cost = `labourMinutesPerKg × 30 + energyCentsPerKg` (cents/kg)
- net economic change before sale = revaluation − cash cost

The sale side of `sell_direct` prices the graded lot at `max(channelPrice, lot.valueCents / lot.quantity)` (`market-channels.ts:1322`, `value-added-processing.ts:467-480`), so the processed value is bookable at the direct outlet. The spot/elevator paths cap at `min(book, market quote)` instead (F-02). Capital is a separate structure asset (`resaleValueCents = capitalCents`), NAV-neutral at build and written down by structure wear.

### Source-derived net per kg, before capital payback

| Crop (catalog base) | Value c/kg | wash_pack | hydro_cooler | forced_air_cooler | grader_sizer |
|---|---:|---:|---:|---:|---:|
| corn 460c/bu (56 lb) | 18.11 | -22.38 | -9.03 | -8.89 | -9.90 |
| potato 1200c/cwt | 26.46 | -21.17 | -8.12 | -8.15 | -8.47 |
| pumpkin 4c/lb | 8.82 | -23.72 | -10.04 | -9.72 | -11.49 |
| sunflower 25c/lb | 55.12 | -17.03 | -5.00 | -5.59 | -3.56 |
| cut_flowers 650c/bunch (0.8 lb) | 1791.26 | +234.02 | +183.89 | +148.92 | +293.66 |
| sunflower_flowers 900c/bunch (1.2 lb) | 1653.47 | +214.09 | +168.90 | +136.66 | +270.07 |

All four audited lines are loss-making on every published non-ornamental crop. The only positive combinations are ornamental flower lots run through the four produce lines. The dedicated `flower_grading` line (`labourMinutesPerKg: 12`, `valuePremiumPct: 15`) loses 93.31 c/kg on `cut_flowers` and 113.98 c/kg on `sunflower_flowers` under the same arithmetic.

This is an economic calibration result, not a seed-specific sample. It does not prove runtime outcomes; it proves that the published price/premium and labour/energy profiles cannot produce a positive margin on any published field/produce crop. Under the prompt's rule, neither generic reference profitability nor one seed establishes entity profitability; this result is a source-derived structural loss.

## Invariants and durability matrix

| Check | Evidence | Class |
|---|---|---|
| Line record set bounded | `MAX_POSTHARVEST_LINES = 8` enforced in `buildPostharvestLine` (`postharvest.ts:385`) and `state/invariants-extra.ts:170` | source-verified |
| Processed-mass keys bounded | `pruneProcessedDays` keeps at most 3 keys inside a 7-day window (`postharvest.ts:306-337`); invariant rejects >3 keys (`state/invariants-extra.ts:173-179`) | source-verified |
| Graded stamps valid and ids unique | `assertHistoryAndGradedLots` (`state/invariants-extra.ts:2619-2710`) | source-verified |
| One structure id per line | Invariant rejects duplicate structure ids (`state/invariants.ts:889`); currently violated by the decommission/rebuild path (F-01) | source-verified |
| NAV counts the line once | `structures` bucket sums `structureNavBasisCents` once (`scoring.ts:884-895`); the `postharvest.lines` list is not separately valued | source-verified |
| Ledger is cash-neutral for sell-down | `advancePostharvestNight` posts equal `losses` debit and `inventory` credit (`postharvest.ts:773-795`); processing posts `labor`/`utilities`/`cash` plus premium revaluation (`:690-719`) | source-verified |
| Persistence across ticks/phases | Lines/structure live in persisted `extendedSystems.postharvest` + `structures`; no year-end reset writes those fields; `runTick` validates after every tick (`tick.ts:128-140`) | source-verified |
| Second-season repeatability | No code clears `postharvest` at a year boundary; a second year's build reuses the same persisted state. However a same-year decommission → rebuild is blocked by F-01. | source-verified |

## Fixed-seed run status

- Seed / ruleset / opening scenario / horizon recorded in [README.md](README.md): `postharvest-audit-06`, `realism_v1`, `farm-year-1y`, 730 days.
- **Not executed.** No dispatcher probe was authorised and no runtime-probed claim is made.
- Technical support and economic results are reported separately above.

## Findings attached to this stage

- **F-03 (High):** every published field/produce crop loses money through all four audited lines because the line premium (10-22%) is applied to a low-value crop base while labour is priced at 30 c/min plus energy. Fix: calibrate `POSTHARVEST_LINES` premium/labour/energy against the published crop value bands (or add a high-value produce crop band), and add a positive regression that at least one target crop clears cash cost and a negative that an uncalibrated crop is not advertised as profitable.
- **F-04 (Medium):** the dedicated `flower_grading` line is loss-making on both flower crops, while the four produce lines are profitable on those crops because no inverse kind guard exists. Fix: restrict produce lines to non-flower lots or recalibrate `flower_grading`; regression must reject a flower lot on a produce line (or prove a positive margin on the dedicated line) and reject a produce lot on `flower_grading`.
- **F-01 (High):** repeat-cycle recovery (decommission then rebuild) is broken by the retained structure id collision (stage 02).


# Stages 9-11 - Observation, failure modes, profit and repeatability (waterhemp)

Fixed setup: seed 42, `realism_v1`, standard diversified farm, 365-day horizon. Runtime: **not re-probed**. Economics are source arithmetic only.

## Stage 9 - Observation and alerts

| Surface | Evidence | What it discloses |
|---|---|---|
| `scout_field` | `field-work.ts:955-1024` | Noisy weed/insect/disease pressure, pest quality, expected loss, resistance and limit, beneficial releases, cost-ordered weed ladder with per-tool cost/labour/chemical, weed-ladder source, advice, `epidemiology` |
| Seedbank stage ladder | `weedStageFromSeedbank` (`application-constraints.ts:846-855`) and `weedLadderCostOrdering` (`:1730-1738`) published at `field-work.ts:995-1002` | Current weed stage and cheapest-first tool order |
| Resistance visibility | `scoutingVisibleResistance` (`field-work.ts:989-992`), `sprayResistanceDecision` (`field-work-resistance.ts:31-34`) | Resistance factor and whether another pass is blocked |
| Field status alerts | `lat.md/crops.md:15` (weed/resistance/carryover alerts from `weedStageFromSeedbank` and `sprayResistanceDecision`) | Alert surface exists |
| Threshold alert | `pestObservationAlerts` (`pests.ts:634`, wired `observe-views.ts:4426`) | Can name the wrong profile because it re-derives from one scalar and ignores the scout entry's `focus` (W-03) |
| Forward alert | `pestForecastAlerts` (`observe-alerts.ts:2019-2108`) | Next-day pressure vs action threshold, with provisional labels where applicable |

## Stage 10 - Failure modes and recovery

| Scenario | Evidence | Specificity / recovery |
|---|---|---|
| Out-of-stage pest | `profileForCropState` stage gate (`pests.ts:547-553`); pressure zeroed (`agronomy.ts:948-958`) | Specific; no state harmed |
| Insufficient cash/inventory | Spray inventory check `registry-work-orders.ts:1990-2012` -> `QUEUED` with `missingL`, `enablingTool: order_input`; weed order activation needs machine/operator (`registry-work-order-activation.ts:848`) | Actionable |
| Blocked label/PHI | `LABEL_VIOLATION` blocks (`registry-work-orders.ts:2040-2084`); harvest PHI downgrade (`crop-completion-harvest.ts:646-667`) | Specific; wait or rotate product |
| Weather-washed spray | `RAINFAST`/wind/inversion cuts (`work-order-label-checks.ts:276-302`) | Specific |
| Untreated outbreak | Seedbank escape growth `0.06/day` (`soil.ts:1262`), quality penalty (`agronomy.ts:1032`) and weed pressure quality; no grade term | Consequence is gradual, not an "outbreak" event |
| Caller-forged efficacy | No efficacy argument; resistance labels echoed but ignored (`crop-operations.ts:194-200`) | Not possible |
| Duplicate treatment | `DUPLICATE_SPRAY` (`field-work.ts:439-459`); repeated weed passes instead accrue resistance (`crop-operations.ts:179-250`) | Specific |
| Refused spray keeping violations | `registry-work-orders.ts:2087-2136` (label checks run before order creation) | LOW: a refused spray can leave recorded label violations |

## Stage 11 - Profit, invariants and repeatability

- **Cost identity:** the published 1,800¢ waterhemp cost is charged only when waterhemp is the settled profile; the ladder charges 800 (weeder), 1,400 (hoe) or 2,800 (herbicide) otherwise (`application-constraints.ts:1620-1630`), and a mechanical pass can be billed 1,800 (W-02).
- **Yield saved:** seedbank penalty up to 0.2 (`agronomy.ts:1032`), weed pressure quality, and soil-memory factors; the species band is only a floor (W-01).
- **Resistance carryover:** per-mode map across seasons (`agronomy.ts:633-672`), mechanical stamp (`crop-operations.ts:179-250`), invariant-bounded (`invariants.ts:645-648`).
- **Seedbank carryover:** live (`soil.ts:1249-1266`); species seed-return dead (W-06).
- **Invariants:** `assertStateInvariants` (`invariants.ts:121`) passes chemical bounds; no waterhemp-specific invariant gap found.
- **Repeatability:** a second corn/soybean season reuses the seedbank, resistance and rotation history, so the treadmill is real; a 365-day run covers one season only.
- **Technical support:** partial. **Economic viability: not verifiable** without a fixed-seed run.

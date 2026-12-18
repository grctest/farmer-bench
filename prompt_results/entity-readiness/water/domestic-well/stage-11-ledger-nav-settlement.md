# Stage 11 - Ledger, NAV and settlement (domestic well)

**Verdict: Partially functional** [source-verified]. Every water action that spends money posts one balanced, integer-cent ledger pair and mirrors cash; a denied irrigation posts nothing; the Night burst is posted once per field-year with a cost marker that makes the repair tool idempotent. The weak part is the asset side: the right is carried in NAV at a flat 1,000 cents/acre regardless of source, annual limit, remaining years or use, there is no sale outlet, and the `land` ledger asset is not reconciled to that NAV.

Persona record: seed `3`, ruleset `standard`, opening `home_place_40`, 365-day horizon. Runtime **not re-probed**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | pass | The spending tools are `buy_water_right`, `irrigate_field` (at completion), `winterise_irrigation`, `manage_water_ops`, `repair_burst_pipe`, `test_well`, `servicePivot`, `install_trough_heater`. |
| Reachable | pass | Cash gates return `INSUFFICIENT_FUNDS` with `borrow_operating_line`; the domestic purchase fits opening cash. |
| Executed | pass | Each success path calls `postLedgerEntry` and updates `finance.cashCents` (or derives cash from the ledger). |
| Effective | partial | Cash moves once and the water state changes; the NAV contribution does not reflect what was bought (DW-14). |
| Observable | pass | Responses publish `costCents`; ledger postings and `NavBreakdown.waterRights` are readable. |
| Settled | partial | Postings are single and balanced, but the right's carrying value is flat per acre and has no sale outlet; only terminal forced-liquidation settlement realizes it. |
| Repeatable | partial | Burst repair is idempotent via `burstCostPosted`; winterisation is once per crop year; irrigation posts per order. The term off-by-one (DW-06) keeps the right valued and usable an extra season. |

## Trace

| Seam | Detail |
|---|---|
| Tool/schema | `buy_water_right` (104); `irrigate_field` (15.1) and its aliases; `winterise_irrigation` (15.15); `manage_water_ops` (105.1); `repair_burst_pipe` (59.98); `test_well` (105). |
| Registration/availability predicate | All admitted; `M/A/E`; no state predicates. |
| Handler | `tools/registry/water.ts#waterToolEntries`; `tools/registry/water-operations.ts#waterOpsToolEntries`; `tools/registry/field-work.ts#fieldWorkToolEntries`; `tools/registry/infrastructure.ts#infrastructureToolEntries`. |
| Engine mutation | `engine/water-rights.ts#acquireWaterRight`, `#applyIrrigateCompletion`, `#applyWinteriseCompletion`; `engine/water-operations.ts#armFrostProtection`, `#servicePivot`, `#installTroughHeater`, `#checkStockWater`, `#advanceWaterOpsNight`; `engine/ledger.ts#postLedgerEntry`, `#accountBalanceCents`. |
| Scheduler/Night caller | `applyIrrigateCompletion` and `applyWinteriseCompletion` from `engine/crop-completion.ts`; burst posting from `engine/agronomy-charges.ts#settleAgronomyCharges`; frost resolution from `labor-system.ts#runNightDomainPasses` -> `advanceWaterOpsNight`. |
| Persisted state/invariants | Ledger postings, `finance.cashCents`, `water.rights[].usedMl`, `water.irrigationEvents`, `field.burstUntilDay`, `burstCostPosted`, `winterisedYearIndex/Day`, `extendedSystems.waterOps`. Invariants: balanced ledger, `assertWater`, cash/ledger summary checks. |
| Observation | Tool responses (`costCents`, `settledFrom`, `chargePosted`), ledger reads, `NavBreakdown` (`waterRights` bucket plus `basisLabels`). |
| Ledger/NAV settlement | Posting table below. NAV: `waterRightCapitalCents` = `sum(round(right.acres x 1,000))` for rights not past `expiresYearIndex`; holding basis 1.0, forced basis 0.7. |
| Exact source symbols | `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion`, `#applyWinteriseCompletion`, `#WINTERISATION_COST_CENTS`, `#BURST_PIPE_REPAIR_COST_CENTS`, `#FROST_PROTECTION_COST_CENTS`; `src/farmbench/engine/water-operations.ts#pay`, `#armFrostProtection`, `#servicePivot`, `#PIVOT_SERVICE_COST_CENTS`, `#TROUGH_HEATER_COST_CENTS`, `#STOCK_WATER_ICE_BREAKING_CENTS`; `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#CHART_OF_ACCOUNTS`; `src/farmbench/engine/scoring.ts#waterRightCapitalCents`, `#WATER_RIGHT_RESIDUAL_CENTS_PER_ACRE`, `#FORCED_LIQUIDATION_HAIRCUTS`, `#computeDetailedNav`, `#reconcileNavBreakdown`. |
| Evidence class | source-verified. |

## Posting table (source-verified)

| Action | Debit | Credit | Amount |
|---|---|---|---|
| buy_water_right | `land` (asset) | `cash` | `annual_limit x 2,500 x years + max_flow x 100 x years + acres x 1,000` |
| irrigate completion | `utilities` | `cash` | `round(kWh x tariff)`, kWh = `ML x (kWh/ML / efficiency)` |
| winterise_irrigation | `utilities` | `cash` | 6,000 once per crop year |
| manage_water_ops frost | `crop_protection` | `cash` | 18,000 per arm |
| manage_water_ops pivot | `repairs` | `cash` | 6,000 |
| trough heater | `repairs` | `cash` | 3,500 |
| stock-water ice breaking | `utilities` | `cash` | 600, only when the trough is frozen and cash allows; the freeze notice is always emitted |
| Night burst | `repairs` | `cash` | 65,000 once per field-year via `postOnceKeyedLedgerEntry` |
| repair_burst_pipe | `repairs` | `cash` | 65,000 only if Night did not already post (`burstCostPosted !== true`); otherwise clears the stamp for free |
| test_well | `professional_fees` | `cash` | 25,000 |

Denied irrigation (`PIPE_BURST_ACTIVE`, `NO_WATER_RIGHT`, `WATER_RIGHT_EXPIRED`, or zero deliverable depth) returns before the ledger; the capacity-clamp path still posts for the delivered depth. Volumes are stored as floating ML (`volumeMl`), not integer litres, while cents are integers and validated safe.

## NAV arithmetic (source-verified)

For a 1-year `domestic_well` right on 40 ac:

- Purchase: cash -117,500; `land` ledger +117,500.
- Holding NAV: `waterRights` +40,000 (40 x 1,000).
- Forced NAV: +28,000 (0.7 haircut).
- Net NAV move on purchase day: **-77,500** (holding), before any yield gain.
- Energy for a full 25 ML year: ~831 cents.

So the purchase is an immediate NAV loss of $775; only yield/quality gains can recover it. The `land` ledger balance is never reconciled to the $400 NAV mark, and no outlet can sell the right - the residual is realizable only through terminal settlement on the forced basis.

## Findings

- **DW-14 (Low)** - flat per-acre NAV with no sale outlet. See [findings-and-fixes.md](findings-and-fixes.md#dw-14).
- **DW-06 (Medium)** - expiry off-by-one keeps NAV and usability an extra year. See [findings-and-fixes.md](findings-and-fixes.md#dw-06).
- **DW-09 (Medium)** - test_well posts $250 for no durable improvement. See [findings-and-fixes.md](findings-and-fixes.md#dw-09).

# Stage 7 — Profit

**Stage verdict: Partially functional (technically settled; economic viability
not verifiable).** Waiting, drainage capital/repair, tillage, fuel/wear and
compaction drag all reach the ledger, quality and NAV through named callers.
There is no money mint and no unposted sale outlet in this strategy. However,
the persona's edge is **not monetisable directly**: compaction relief is a
book-only NAV adjustment (forced-liquidation haircut `0`), and no committed or
runtime artifact establishes persona profitability. **Evidence class:
source-verified** for the chain; **committed-artifact** for the reference-year
numbers; **not re-probed** for runtime.

## Settlement chain (single-authority check)

| Lever | Cash posting | Quality / yield | NAV | Source |
|---|---|---|---|---|
| Waiting out a wet spell | No direct cash; GDD accrues only when trafficable (`agronomy.ts` L1457–1472, L1563) | Lost growing days, not banked heat units | Indirect via lower yield | `engine/agronomy.ts`, `crops.md#Crop development` |
| Lost work windows | No cash; `WORK_WINDOW_CLOSED` postpones work | Delayed planting/harvest tiers | Indirect | `work-windows.ts#assessWorkWindow`, `timing-curves.ts` |
| Tile install | Debit `structures`, credit `cash`, `tileInstallationCostCents` once | Soil water ↓ → WFPS ↓ → trafficability/quality ↑ | `structures` bucket (forced haircut 0.5) | `field-work.ts#install_tile` L1461–1473, `scoring.ts#FORCED_LIQUIDATION_HAIRCUTS` L1054–1080 |
| Tile repair | Debit `structures`, credit `cash`, 8% of install cost once | Drainage coefficient/trafficability restored | `structures` | `infrastructure.ts#repair_tile` L1072–1084 |
| Annual drainage upkeep | Debit `utilities`, credit `cash`, once on day 1 | Condition decay | Cash | `automation.ts#advanceDrainageNight` L384–394 |
| Tillage | Fuel/wear via scheduler + policy fuel multiplier; mud/forced uplifts | Residue, seedbed, compaction and deepCompaction | `environmentalQuality.soilQualityCents` (book only) | `crop-operations.ts#applyFieldOperationCompletion` L1833–1956, `scoring.ts` L605–625 |
| Compaction drag | No cash of its own; only work/fuel/wear | `compactionYieldFactor` ≥ 0.75 at harvest; harvest uses persisted compaction | `SOIL_QUALITY_CENTS_PER_ACRE = 8_000`, forced haircut `0` | `soil-grading.ts#compactionYieldFactor` L213, `crop-completion-harvest.ts` L918, `scoring.ts` L1073 |
| Yield to sale | `harvestToInventory` is the single lot mint; `settledLotPriceCents` is the payable authority; caller prices ignored | Grade from persisted quality | Inventory → cash once | `harvest.ts#harvestToInventory`, `market-sale-paths.ts#settledLotPriceCents` |

`postLedgerEntry` (`engine/ledger.ts#postLedgerEntry` L150) refuses unbalanced
postings, honours once-keys (L169–174) and a period-close watermark (L161–168).
`computeNav` (`engine/scoring.ts#computeNav` L1032) produces holding and forced
bases; `assertStateInvariants` (`engine/state/invariants.ts` L127) checks
ledger, drainage, tillage, work orders and soils on every tick. No path in this
strategy lets a caller set a price, grade, quantity or drainage coefficient
that settles into cash (source-verified).

## Persona economics (separate from technical support)

- **committed-artifact**: `docs/reference/scripted-year-baseline.json` records
  the generic scripted year as unprofitable on all three committed seeds:
  seed `1` profit −23,045,970¢, seed `2` −27,508,202¢, seed `3` −16,597,981¢
  (`attempts[].profitable = false`, `outcome: completed`, 365 days, `realism_v1`).
  The baseline's `lensCounterfactuals` includes 120 lenses; the nearest lanes are
  `mud-trafficability-machine-wear-farmer` (+57,414 NAV on seed 3),
  `smoke-lightning-work-window-farmer` (+1,440,000 NAV), and several soil/water
  lanes — all generic careful-vs-control deltas, **not** a
  compaction-trafficability persona run.
- **source-verified**: structure-protection capital (tile install/repair,
  annual upkeep, extra till fuel/wear) posts real cash debits; the compensating
  benefits are (a) more trafficable days/GDD, (b) less compaction yield drag and
  (c) a book NAV soil-quality adjustment that is **zero on forced liquidation**.
  A season that ends in bankruptcy therefore cannot realise the soil-quality
  credit at all.
- **not verifiable**: no persona profitability figure exists in source or
  artifacts, and the operator forbade a fixed-seed dispatcher probe. The verdict
  does **not** claim seed 1 or reference-year profitability proves the persona.

## Repeat / wet-spell–reopen cycle / year boundary

- **source-verified**: a second install→wet→blowout→repair cycle is reachable —
  tile condition decays nightly (`tile-drainage.ts#decayTileCondition` L603),
  storm blowouts re-arm after repair (`applyTileBlowout` sets `tileBlowout:true`,
  `repairTileBlowout` clears it), and `NOTICE-TILE-BLOWOUT-*` dedupes per
  field-year-day (`agronomy-field-weather.ts` L190–203).
- **source-verified**: the year boundary is handled by
  `advanceWorkWindowNight` (day 365 → year+1/day 1, L157–159),
  `deepCompactionCarryover` (absolute ordinals, L185–198), and persisted
  `untilYearIndex` stamps on field seams; `assertStateInvariants` runs after each
  tick. No source-arithmetic impossibility (such as a bearing period beyond the
  horizon) was found in this strategy.
- **not re-probed**: persistence across an actual tick/phase/year rollover was
  not executed; this is static symbol evidence only.

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass — all levers reached through registered tools | Stages 2–6 |
| Reachable | Pass — cash/inventory gates have named enabling tools | Handlers |
| Executed | Pass — settlement calls present with once-keys | `postLedgerEntry`, completions |
| Effective | Pass — quality, cash and NAV change from persisted truth | `settledLotPriceCents`, `scoring.ts` |
| Observable/recoverable | Pass — notices, deadlines, status reads, enabling tools | `observe.ts#buildObservation`, `observe-alerts.ts` |
| Settled/durable | Pass — balanced ledger, invariants, day/year boundaries | `ledger.ts`, `invariants.ts` |
| Repeatable/economical | **Partial** — repeat cycle works technically; economic viability not established, book-only soil credit | Above |

## Material claims

- **source-verified**: single-writer ledger/NAV/settlement chain; no caller-priced
  cash path; compaction credited to NAV at 8,000¢/acre but haircut to zero on
  forced liquidation.
- **committed-artifact**: reference-year unprofitability on seeds 1–3 and the
  nearest lens deltas; dated evidence, not proof of current runtime.
- **not re-probed**: no 365-day run, terminal NAV or persona profit was measured.

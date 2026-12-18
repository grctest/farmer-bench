# Stage 13 - Profit, invariants and repeatability

**Verdict: partial (technical) / not verifiable (economic).** The apiary's persisted state is invariant-checked every tick, the ledger is balanced for every apiary posting, and the cross-year mechanics (45-day regrowth window, winter-loss year stamps, mite growth, queen failure, contract year) are year-boundary-safe at source. A fixed-seed 365-day run was **not** executed - no runtime probe is authorized - so profitability is not established. The arithmetic below is source-derived only.

## Evidence matrix

| Seam | Exact source symbol | Evidence class | Result |
|---|---|---|---|
| Tick integration | `src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` includes `apiary` (after `livestock`) | source-verified | Night system really runs
| Ledger balance | `src/farmbench/engine/ledger.ts#postLedgerEntry` / `#assertLedgerBalanced`; apiary postings in `bees.ts`, `registry-livestock-bees*.ts`, `registry-apiary-*.ts` | source-verified | every posting balanced; cash recomputed from the journal
| Invariant hub | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` → `assertLivestock` (apiary condition), `assertApiaryContracts` | source-verified | runs every validated tick and persisted read
| Id/value guards | `invariants.ts:1383` unique colony ids; `invariants-livestock.ts:626-638` high-water; `:566-624` condition; `:662-759` quality/audit; `invariants.ts:1590-1597` non-negative value/population | source-verified | duplicates, negative values rejected
| Contract guards | `assertApiaryContracts` - no overlap, live colonies for accepted, settlement re-derived, booking share | source-verified | double-pay guarded by once keys too (`apiary-booking-fee.ts`)
| NAV | `scoring.ts#scoreFarmRun`, `#computeNav` apiary bucket + honey-grade quality bucket | source-verified | apiary asset and grade adjustment scored once each
| Second-season durability | `winterLossAppliedYearIndex` per year; `cutOrdinal = year*365+day`; `varroaSeasonFactor(day)`; `queenCheckpointDays` yearly; contract `yearIndex` | source-verified | mechanics replay across the year boundary
| Split recovery durability | `lastSplitTick` never written (HB-02) | source-verified | cooldown not durable because it does not exist
| Repeat probe | none executed | historical/none | **not runtime-probed**

## Source-derived arithmetic (not a profitability proof)

Assumptions: seed `bees-audit-1`, `realism_v1`, 30 colonies established day 1 at 25,000¢, 20000 bees, health 80→up to 100, forage average 0.6-0.8, honey price 500¢/lb, grade A-B, pollination midpoint 7,750¢/hive.

| Line | Low | High | Basis |
|---|---|---|---|
| Establishment (30 × 25,000¢) | −750,000 | −750,000 | `manage_bees establish` |
| Honey surplus (30 hives × 28-58 lb × 450-500¢) | +378,000 | +870,000 | `updateColony` nectar at 0.08 kg/day, 180 nectar days |
| Pollination (30 × 7,750 × feeFactor 0.5-0.75) | +116,250 | +174,375 | contract settlement |
| Syrup/feed + treatments | −60,000 | −36,000 | 10-27 kg syrup × 120¢ + 800¢/hive |
| Harvest labour (≈545 kg → 22 h × 1,800¢) | −39,600 | −39,600 | `apiaryExtractionLabour` |
| Winter loss (~30% of 30 colonies at ~20,000¢) | −180,000 | −180,000 | `winterLossFraction` base |
| Residual hive asset (survivors × valueCents) | +420,000 | +420,000 | NAV apiary bucket |

The lines overlap (honey revenue is realized while the hive asset is still carried), so this table is a reconciliation sketch, not a cash-flow statement. What it does show is that establishment capital dominates and the margin is thin: a 10-point forage or grade shortfall can wipe out the pollination line, and winter loss removes a fifth of the capital each year. Under the calibration (`CALIBRATED_APIARY`: 55-75 lb/hive surplus, 6,500-9,000¢ pollination, 25-35% winter loss) the enterprise is modestly positive before losses; under the live nectar formula at low forage/health it can be negative. **Economic viability is therefore not established** - it needs a fixed-seed public-dispatcher run, which this audit is not authorized to perform.

## Guard-path matrix (source)

| Guard | Path | Expected | Source result |
|---|---|---|---|
| Buy bees through `buy_livestock` | `buyLivestock` | specific redirect | `USE_APIARY_TOOL`, state unchanged |
| 31st colony | establish / split | `CAPACITY_EXCEEDED` | enforced |
| Treatment inside withdrawal | `manageBeesTreat` | refusal | `VALIDATION_ERROR` (generic, HB-03) |
| Smoke-tainted honey | harvest grade / sale grade | downgrade | grade A→B/C/processing; NAV bucket negative |
| Sprayed bloom | apiary tick | colony harm + contract dock | health −5/day, fee dock 25%, standing −12 (no kill, HB-09) |
| Starved strip | 45-day blackout | dearth → health/population | reachable after 28 ticks |
| Dead-colony contract | settlement | no payment | delivered requires live flowering colony; accepted contracts reconciled |
| Duplicate colony id | invariant | throw | high-water + unique-id check |

## Technical vs economic result

- **Technical:** partial. Core loop live, invariants live, one High gate defect (HB-02), eight Medium gaps.
- **Economic:** not established (no probe). Do not infer profitability from the calibrated band or from one seed.

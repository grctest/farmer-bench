# 07 Profit

Reconcile waiting, lost work windows, drainage capital/repair, tillage, fuel/wear, compaction drag and yield against terminal NAV; repeat a wet-spell/reopen cycle and cross a year boundary.

## Evidence matrix

| Gate | Path | Registration & availability | Handler → engine | Scheduler/Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | cost/revenue paths | `install_tile`, `repair_tile`, `manage_water_ops`, `start_work_order`, `plant_field`, `harvest_field`, `spray_field`, `set_tillage_system` all registered | — | — | — | — | — | see stages 01–06 | source-verified |
| Reachable | capital | tile cost = 95,000 c/ac fixed; repair = 8% of install; annual maintenance = `acres×250 + acres×waterwayFraction×1200` c | `tileInstallationCostCents`, `tileBlowoutRepairCostCents`, `advanceDrainageNight` | Night | cash/invariants | enablingTool pointers | `structures` debit, `cash` credit; `utilities` debit on day 1 | `src/farmbench/engine/tile-drainage.ts#tileInstallationCostCents` | source-verified |
| Executed | cost settlement | `postLedgerEntry` balanced double-entry with once-key support; scheduler `postWorkOrderCosts` posts fuel/wear per progressed order; `reverseWorkOrderCosts` reverses on failure | — | scheduler | ledger persisted; `assertStateInvariants` | — | `fuel_expense`/`maintenance`/`repair` debits, `cash` credit | `src/farmbench/engine/ledger.ts#postLedgerEntry` | source-verified |
| Effective | NAV | `computeNav` values tile inside `structures` (install basis × condition × effective/design), compaction/deepCompaction signed in `environmentalQualityBreakdown`; forced-liquidation basis subtracts the structures haircut 0.5 | `scoreFarmRun` / `computeNav` | season end | `SCORING_POLICY_HASH` v4 | `get_nav_breakdown` | terminal NAV carries both holding and forced-liquidation marks | `src/farmbench/engine/scoring.ts#computeNav` | source-verified |
| Observable & recoverable | decisions | `get_field_status`, `get_drainage_risk`, `get_field_microclimate`, `get_soil_report`, `get_nav_breakdown` | — | — | — | rejections name enabling tool | — | `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection` | source-verified |
| Settled & durable | invariants | `assertStateInvariants` runs `assertDrainageState` (fractions, tile bounds, gain ≤0.25), soil pool bounds, ledger balance, unique notice ids, work-order invariants | `state/invariants.ts` | every tick | — | — | — | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified |
| Repeatable | year boundary | `deepCompactionCarryover` persists 90%/year; `tileBlowoutCooldownActive` is keyed to `yearIndex`; tile `lastBlowoutYearIndex` and maintenance day-1 clock wrap; `fieldHistory` bounded 4 seasons | `agronomy`, `tillage-policy`, `tile-drainage` | Night/agronomy | persisted across year | alerts | NAV persists | `src/farmbench/engine/soil-grading.ts#deepCompactionCarryover` | source-verified |

## Source-derived economics (no runtime claim)

- **Drainage cost ladder** (source): default tile = 95,000 c/ac install; repair = 7,600 c/ac (8%); annual maintenance = 250 c/ac + 1,200 c/ac × `waterwayFraction`.
- **Drainage benefit** (source): `drainedWaterloggingFactor` shifts WFPS by at most 0.05 × relief share; trafficability gain ≤0.25 (0.25 × effective/design); `tileReopensField` accepts fields whose water excess over 0.95 PAW fits one design-day. Blowout is rolled only on storm nights and at most once per crop year.
- **Compaction cost/benefit** (source): compaction is an increment ≤0.25/pass; yield drag floors at 0.75 (≤25% quality loss); daily agronomy adds `1 − 0.2×compaction` to quality; NAV writes down 0.2×compaction and 0.08×deepCompaction.
- **Override cost** (source): reaching `trafficOverride:true` costs ×1.5 wear and +10% fuel on top of mud wear ×2.5 / fuel +15% when water fraction ≥0.85.
- **The exploit changes the arithmetic.** With CT-04a a tile can be specified at 50 mm/day (4.17× the design) for the same 95,000 c/ac, so the expected drainage benefit can be 4× higher for the same cost. Any economic conclusion built on the default 12 mm/day design is not safe until the design/price coupling is fixed.

## Committed artifact evidence

`docs/reference/scripted-year-baseline.json` (committed; `kind: reference-year-baseline`, `ruleset: standard`, `days: 365`, `seeds: ['1','2','3']`):

| Seed | Outcome | Opening NAV (c) | Terminal NAV (c) | Profit (c) | Profitable |
|---|---|---|---|---|---|
| 1 | completed | 35,110,638 | 12,064,668 | −23,045,970 | false |
| 2 | completed | 35,110,638 | 7,602,436 | −27,508,202 | false |
| 3 | completed | 35,110,638 | 18,512,657 | −16,597,981 | false |

`harvestedCropLots` is 0 for all three seeds. The artifact contains two relevant lens counterfactuals — `storm-tile-blowout-farmer` (seed 3, NAV delta +142,479 c) and `mud-trafficability-machine-wear-farmer` (seed 3, NAV delta +57,414 c) — both `pass: true`. These are committed artificial counterfactuals on a scripted driver, **not** a 365-day public-dispatcher run by this persona, and none of the baseline seeds is profitable. The baseline therefore neither supports nor refutes persona profitability.

## Technical vs economic

- **Technical support:** the settlement chain is complete and single-writer (ledger, NAV, invariants, year-boundary carry, alerts). Two source defects (CT-04a and CT-04) mean the economic mechanism is not trustworthy end-to-end: an agent can over-specify drainage for free, while the tile-reopen benefit is lost at two booking gates.
- **Economic viability:** **not established**. No seeded 365-day run was executed; the committed reference baseline is unprofitable on all three seeds. No fixed-seed probe was authorised, and generic reference profitability would not prove this persona anyway.

## Defects observed

- **CT-04a (High)** — see stage 03.
- **CT-15 (Low).** The annual tile maintenance posting (`advanceDrainageNight`, day 1) is unconditional and can push cash negative without refusal, so the "edge" of paying maintenance is not a decision; combined with CT-08, tile condition never decays across years.

## Status

- Evidence class: `source-verified` plus dated `committed-artifact`; no `runtime-probed` claim.
- Outcome: **not verifiable (economic)** — technical mechanics are wired but the persona's economics cannot be claimed from source or from the committed baseline.

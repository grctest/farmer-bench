# Stage 13 - Profit, invariants and repeatability

## Stage question

Can a fixed-seed 365-day-plus-boundary winter-wheat year be reconciled through inputs, operations, harvest, sale, receivables, inventory and NAV on both sides of the Day-365 save; can a second season prove rotation/pathogen/stubble durability; do guard paths fail safely (late planting, un-vernalized stand, untrafficable field, broken combine, wet bin); and can technical support be separated from economic viability?

## Chosen evidence setup

| Parameter | Value |
|---|---|
| Seed | `farmbench` (engine default opening seed; no winter-wheat-specific scenario ships) |
| Ruleset | `realism_v1` (`src/farmbench/engine/run-config.ts:241`) |
| Opening scenario | Standard: one 40-acre leased field F-001 with two zones, 1,000-bu hopper bin, combine + 20-ft grain header |
| Horizon audited | 365 days (default) and 730 days (required by `HARVEST_HORIZON_REQUIREMENTS`) |
| Evidence | source-only; no runtime probe |

## Gate verdicts

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | Pass | Full public tool surface (field work, storage, markets, finance, observation). |
| Reachable | Pass | The crop can be planted in autumn and grown to maturity; harvest requires a 730-day horizon. |
| Executed | Partial | Engine systems run, but the shipped zoned field uses reduced plant/harvest settlement. |
| Effective | Partial | Costs, NAV and storage act; the winter-wheat-specific revenue and quality machinery is bypassed on zones. |
| Observable & recoverable | Partial | Rich readouts on the field-stand path; zone stands lack stage/vernalization disclosure. |
| Settled & durable | Pass | Ledger balanced each tick; snapshots survive the year boundary (`docs/reference/consequence-wheat-730d-baseline.json`, committed-artifact). |
| Repeatable & economical | Partial / Not established | Multi-year runs are supported (`--days` 1-3650, `--years` 1-100), but no runtime run was made; economics cannot be established from source. |

## Evidence matrix

| Claim | Exact source | Class | Verdict |
|---|---|---|---|
| The phase clock rolls a fixed 365-day year and keeps `yearIndex` | `src/farmbench/engine/clock.ts:47-135` (`clockAtTick`, `advancePhase`) | source-verified | Confirmed |
| Scoring compares opening and terminal NAV | `src/farmbench/engine/scoring.ts:1028-1105` (`scoreFarmRun`) | source-verified | Confirmed |
| Ledger postings are balanced and persisted | `src/farmbench/engine/ledger.ts:147-230` (`postLedgerEntry`) | source-verified | Confirmed |
| State invariants run every tick | `src/farmbench/engine/tick.ts:87-140` (`runTick` -> `assertStateInvariants`) | source-verified | Confirmed |
| Harvest revenue cannot land in the default horizon | Harvest absolute days 492-507 vs a 365-day horizon (`src/farmbench/engine/run-config.ts:103-115`; `src/farmbench/season/manager.ts:9`) | source-verified | **WW-01** |
| 730-day runs are accepted | `src/farmbench/season/cli.ts:583` (`--days` up to 3650), `src/farmbench/cli/commands/run.ts:196-220` (`--years`) | source-verified | Confirmed |
| The 730-day artifact is a boundary contract, not a full engine trace | `docs/reference/consequence-wheat-730d-baseline.json` `notes[0]` | committed-artifact | Confirmed |
| The 730-day test's guard assertion is consistent with current dispatch | Not reconciled by reading: the fixture retains opening zones, which the harvest dispatcher routes into the zoned path before the year-offset gate (`tests/unit/wheat-730d-replay.test.ts`; `src/farmbench/tools/registry-work-order-harvest.ts:262-264`) | uncertain | Recorded in `verification.md` |
| Rotation memory persists four seasons | `src/farmbench/engine/field-history.ts#rotationAcceptance`, `src/farmbench/engine/crop-quality.ts:1653-1720` | source-verified | Confirmed |
| Pathogen pressure is host-group aware | `src/farmbench/engine/crop-quality.ts:1612-1700` | source-verified | Confirmed |
| Stubble/residue persists | `src/farmbench/engine/crop-completion-harvest.ts:1516-1525` (residue left after straw recovery), `src/farmbench/engine/tillage-policy.ts` residue decay | source-verified | Confirmed |
| Late planting voids coverage on the whole-field path | `src/farmbench/engine/crop-completion.ts:836-841` (`FINAL_PLANTING_VOID_FACTOR = 0.7`) | source-verified | Whole-field only |
| Un-vernalized stand is held before flowering | `src/farmbench/engine/phenology.ts:588-613` | source-verified | Field stand only |
| Untrafficable field is refused | `src/farmbench/tools/registry-work-order-planting.ts:797`, `1744`; `harvest` `328` | source-verified | Confirmed |
| Broken combine: rock ingestion downtime sets `outOfService`/`readyTick` | `src/farmbench/engine/crop-completion-harvest.ts:857-900`; `src/farmbench/engine/machinery-system.ts:1449-1530` | source-verified | Whole-field |
| Wet bin spoils and posts a loss | `src/farmbench/engine/market-system.ts:520-640`; `src/farmbench/engine/drying.ts:388` | source-verified | Confirmed for lots with moisture |
| Winter wheat insurance is unavailable | `src/farmbench/tools/registry/insurance.ts:241-248`; `RMA_CROP_PROFILES` has no wheat (`src/farmbench/engine/calibrated-finance.ts:134-210`) | source-verified | **WW-H01** |
| FSA programs recognise wheat | `src/farmbench/engine/programs.ts:132`; `src/farmbench/engine/calibrated-finance.ts:284`; opening base acres `src/farmbench/engine/scenario.ts:789-790` | source-verified | Confirmed |

## End-to-end trace

1. Public tools over two seasons: `plant_field`, `fertilise_field`, `spray_field`, `harvest_field`, `store_grain`/`manage_storage`, `sell_spot`/`sell_direct`/`sign_marketing_contract`, `haul_load`, `settle_elevator`, `get_observation`, `get_field_status`, `end_day`/`end_phase`.
2. Schema/registration/availability: all registered in `TOOL_REGISTRY`; `availableToolsForState` filters only domain prerequisites (livestock-only tools, external labour).
3. Handler: per-tool handlers as traced in Stages 1-12.
4. Engine mutation: stand, soil, inventory, ledger, machinery.
5. Scheduler/Night: `runScheduler`, `market-system`, `finance` night, `advanceStoredCropQuality`.
6. Observation: field status, observation slices, notices, work-order status.
7. Ledger/NAV: all postings via `postLedgerEntry`; NAV via `computeNav`/`scoreFarmRun`.
8. Invariants: `assertStateInvariants` at every tick; snapshot restore validates the catalog hash.

## Source-verified specifics

- The simulation clock and the scoring function are year-boundary neutral: nothing special happens to an annual stand at the end of year one, and the boundary artifact records "no diff except the clock advance".
- Costs incurred in year one (seed, N, lime, spray, fuel) and revenue realized in year two will not both appear in a 365-day scored run; within that horizon the winter-wheat enterprise is structurally cost-only. This is arithmetic from the harvest window and the default horizon, not a measured P&L.
- At the catalog ceiling the gross grain value is `80 bu/ac x 600c/bu x 40 ac = $19,200` (source-derived arithmetic, not a forecast). Actual yield is bounded by cumulative quality and stress and is not established here.
- Rotation memory keeps the latest four seasons; a second wheat crop after wheat raises pathogen pressure from the shared small-grain host group.
- There is no winter-wheat-specific scenario in the scenario library; the 730-day baseline is a test artifact.

## Gaps

- Economics are **not established**: no runtime probe was authorized, and the default horizon cannot realize the harvest.
- Technical support is **partial**: catalog and field-stand paths are substantial, but the shipped zoned field bypasses the crop's vernalization and harvest-quality settlement (WW-C01, WW-C02).
- The only committed long-horizon artifact is a boundary contract, not a full 730-day engine trace; it does not prove the sale, storage or scoring legs across the boundary.

# Stage 7 - Profit

**Verdict: Not functional as an economic demonstration** (the mechanics settle,
but no fixed-seed crops-only margin is demonstrated and the committed evidence
leans negative).

**Technical support:** Partially functional - the run can settle ledger,
inventory and NAV, but the canonical crops-only driver's opening state violates
the realism-zone invariant (and its plant is refused), and the zoned default path
under-prices operations (see [COF-03](findings-and-fixes.md#cof-03),
[COF-06](findings-and-fixes.md#cof-06)).

**Economic viability:** Not demonstrated; leans not viable. No fixed-seed
crops-only run reaches a proven positive margin, and the documented crops-only
band target is ~0.35x opening NAV.

## Evidence matrix

| Claim | Evidence | Class |
| --- | --- | --- |
| The committed reference year (mixed scripted driver, standard, 365 days, seeds 1-3) is unprofitable on every seed with zero harvested crop lots: -$230,459.70 / -$275,082.02 / -$165,979.81 from $351,106.38 opening NAV | `docs/reference/scripted-year-baseline.json` (attempts) | committed-artifact |
| The crops-only driver band was rebased to a 0.3 floor because "a 365-day crops-only year now settles near 0.35x opening NAV" | `src/farmbench/runner/lifecycle-drivers.ts#DRIVER_BANDS` (crops_only entry); `lat.md/runner-scripts.md` line 21 | source-verified |
| The crops-only driver splits the opening field into two 20-acre fields while keeping the 40-acre zone geometry and the F-001 gridRef; the split state violates the realism-zone invariant and whole-field `plant_field` is refused `CAPACITY_EXCEEDED`, so the driver never harvests | `src/farmbench/runner/lifecycle-drivers.ts#cropsOnlyOpeningState`; `src/farmbench/engine/state/invariants-advanced-systems.ts#assertRealismContracts`; `src/farmbench/tools/registry-work-order-zones.ts#resolveZoneRequest` | source-verified |
| Scoring is NAV-based and includes inventory, structures, liabilities and the two named audit buckets, so a settled run is scored on real assets and debts | `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#computeNav`, `#assembleNav` | source-verified |
| The ledger is double-entry and cash is derived from the ledger balance at each posting site | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#accountBalanceCents` | source-verified |
| Invariants run every tick and would reject duplicate lots/orders, unbalanced ledgers and invalid sequences | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified |
| The run config is fixed to `rulesetId: 'realism_v1'`; difficulty scales capital but not rules | `src/farmbench/engine/run-config.ts#resolveRunConfig` line ~233; `src/farmbench/runner/difficulty.ts#applyDifficultyToState` | source-verified |
| A second crop/season path exists mechanically (zone replant, rotation over years) but no committed positive second-season result exists | `src/farmbench/engine/crop-zones.ts#replantZone`, `#canReplantZone`; no artifact found | source-verified / absent |

## Trace

| Trace field | Result |
| --- | --- |
| Public tool / exact schema | The full crops-only loop: `order_input`, `plant_field`, `scout_field`, `spray_field`, `fertilise_field`, `apply_lime`, `irrigate_field`, `harvest_field`, `store_grain`/`manage_storage`, `sell_spot`, `settle_elevator`, `sign_marketing_contract`, `place_limit_order`, `end_phase`/`end_day` |
| Registration / availability predicate | All registered once; no livestock prerequisite; opening inventory includes the 60-head layer flock the persona must not use (`src/farmbench/engine/scenario.ts` lines ~226-227) |
| Handler | Each stage document's handler; end-to-end driver `src/farmbench/runner/lifecycle-drivers.ts#runCropsOnlyDriver`; scripted reference `src/farmbench/runner/scripted.ts#runScriptedFarmYear` |
| Engine mutation | Full crop year: soil, stand, inventory, ledger, machinery, market |
| Scheduler / Night caller | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`; `src/farmbench/engine/tick.ts#runTick` |
| Persisted state / invariants | `src/farmbench/engine/state/invariants.ts#assertStateInvariants`; persistence across year boundary via the run store |
| Observation / alert | Stage 1 surface plus `get_nav_breakdown` |
| Ledger / NAV | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#scoreFarmRun` |
| Exact source symbol | `src/farmbench/runner/lifecycle-drivers.ts#runCropsOnlyDriver`, `#DRIVER_BANDS`, `#driverWithinBand`; `src/farmbench/engine/scoring.ts#scoreFarmRun` |
| Evidence class | committed-artifact (baseline) + source-verified (band, driver, scoring) |

## Persona run record

| Knob | Recorded value |
| --- | --- |
| Seed | `1` fixed (cross-checked against published seeds 2 and 3 in the baseline artifact) |
| Ruleset / difficulty | `standard` difficulty; `rulesetId: 'realism_v1'` |
| Opening scenario | Canonical `createRun`: 40-acre leased field (two opening zones), 10-machine fleet, 1,000-bu hopper bin, $100,000 cash, $50,000 operating line, plus a 60-head layer flock the crops-only agent must not use |
| Horizon | 365 days = 1,460 ticks (4 phases/day) |

## Reconciliation

A full fixed-seed reconciliation (seed, fertilizer, fuel, drying, freight,
insurance/FSA, receivables, inventory, NAV) is **not demonstrated**. The only
committed numbers are the reference-year loss and the crops-only band comment.
The ledger/inventory/NAV machinery that would produce the reconciliation is
present and invariant-checked, so this is an evidence gap, not a proven absence
of bookkeeping.

## Guard failures and terminal state

The engine publishes explicit refusals for the main guard paths (seed shortage,
trafficability, frost, PHI/REI, storage full, lien, insufficient cash), and
`bankruptcyReason` is the terminal-state predicate the driver checks. Three
harness-fault paths in this report can still abort a tick before a terminal
state is reached: [COF-04](findings-and-fixes.md#cof-04) (duplicate zoned lot id),
[COF-05](findings-and-fixes.md#cof-05) (duplicate scheduled id) and
[COF-06](findings-and-fixes.md#cof-06) (the crops-only driver's split fields
violate the realism-zone invariant).

## Gate classification

| Gate | Verdict | Basis |
| --- | --- | --- |
| Exposed | Pass | The full crops loop is registered across the groups traced in stages 1-6. |
| Reachable | Pass | Opening cash/credit/fleet satisfy the first crop; later gates are explicit. |
| Executed | Pass | The scheduler and completion handlers run the season mechanics. |
| Effective | **Fail (economic)** | No fixed-seed crops-only margin is demonstrated; committed evidence is negative ([COF-01](findings-and-fixes.md#cof-01)). |
| Observable and recoverable | Partial | Guard codes are specific; some enabling hints are wrong ([COF-09](findings-and-fixes.md#cof-09)). |
| Settled and durable | Partial | Ledger/NAV/invariants exist; duplicate-id paths can abort a tick ([COF-04](findings-and-fixes.md#cof-04), [COF-05](findings-and-fixes.md#cof-05)). |
| Repeatable and economical | **Fail** | The canonical crops-only driver cannot complete a season ([COF-06](findings-and-fixes.md#cof-06)). |

## Stage findings

- [COF-01](findings-and-fixes.md#cof-01) (High): no fixed-seed crops-only
  margin; the committed evidence is negative.
- [COF-06](findings-and-fixes.md#cof-06) (High): the crops-only driver cannot
  complete a season.

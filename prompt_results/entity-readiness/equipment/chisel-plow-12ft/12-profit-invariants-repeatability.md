# Stage 12 — Profit, invariants and repeatability (`chisel_plow_12ft`)

**Stage verdict: Not verifiable.** Evidence: source-verified structural support; no fixed-seed 365-day dispatcher run was executed.

## Claim under test

Reconcile a fixed-seed 365-day year through purchase/lease, diesel, calibration/depth work, maintenance, repairs and lay-up against soil and replant benefits and ending NAV; repeat a second year to prove condition/residue/compaction persist; drive guard paths and confirm `assertStateInvariants`, `postLedgerEntry` and `runTick` hold. Report technical support and economic viability separately; one seed or a reference margin does not prove this plow profitable.

## Evidence matrix

| Gate | Evidence | Source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | Horizon 365 days; all required tools registered and provider-visible | `season/manager.ts#SEASON_HORIZON_DAYS`; `tools/registry.ts#providerVisibleTools` | source-verified | Pass (structural) |
| Reachable | A correct agent can acquire the plow (0-day lead), bind 150 hp tractor/operator/field, till with validated settings, service/repair/lay up and sell/auction | stages 1–11 above | source-verified | Pass (structural) |
| Executed | `runTick`/`createSchedulerSystem`/`createMachinerySystem` run the work-order, wear, service, calibration, cold-exposure and lay-up passes; `invokeTool` commits validated state | `engine/tick.ts#runTick`, `engine/scheduler/index.ts`, `engine/machinery-system.ts#createMachinerySystem`, `runner/dispatcher.ts#invokeTool` | source-verified | Pass (structural) |
| Effective | Soil/residue/compaction/stand and cash/NAV all change from persisted truth, not caller labels | `crop-operations.ts#applyFieldOperationCompletion`; `scoring.ts#computeNav` | source-verified | Pass (structural) |
| Observable / settled | Observations disclose state and next tools; ledger is balanced double-entry; NAV counts machine resale once | `engine/observe.ts#buildObservation`, `engine/ledger.ts#postLedgerEntry`, `scoring.ts` L780–783 | source-verified | Pass (structural) |
| Repeatable / economical | **Not established**: no fixed-seed 365-day run was executed; reference-year profitability (seeds 1–3) is not entity-specific, and the used purchase mints ~58.6% below price | prompt constraint; `CHANGELOG.md` L167; CH-USED-NAV | historical / source-verified | Not verifiable |

## Complete trace

- **Public tool / action + schema:** full set from stages 1–11; `end_day`/`end_phase`/`reflect` advance the four-phase clock within a 365-day horizon (`tools/registry/clock.ts`, `runner/dispatcher.ts#clampSleepToHorizon`).
- **Registration / availability predicate:** `availableToolsForState` filters by phase/domain/opening state; `TOOL_BY_NAME` rejects duplicates at load.
- **Handler / engine mutation / scheduler-Night:** traced in stages 1–11; every cash/condition change routes through engine authorities with once keys.
- **Persisted state / invariants:** `assertStateInvariants` runs at post-invoke state (`dispatcher.ts` L1620) and on validated ticks/persisted reads (`engine/state/invariants.ts`); `postLedgerEntry` rejects unbalanced postings (`ledger.ts`); `runTick` composes the systems in fixed order (`engine/tick.ts`).
- **Observation / alert / ledger / NAV:** `buildObservation` projects persisted state; NAV is dual-basis via `scoreFarmRun`/`computeNav`/`forcedLiquidationNav`; machinery resale is one line in the machinery bucket.
- **Second-year persistence:** field residue/compaction/seedbed, machine condition/hours and `layUpThroughYearIndex` are persisted fields; no source barrier to a second cycle was found. This is a structural finding; a two-year replay was not run.

## Economic result

**Not verifiable.** No fixed-seed dispatcher probe was authorized or run. Source arithmetic identifies one economically material caveat (CH-USED-NAV: 735,000¢ paid → 304,500¢ minted NAV) and the reference-year profitability note in `CHANGELOG.md` L167 ("modestly profitable on seeds 1-3") is a whole-farm scripted result, not proof that this implement is profitable. Neither generic reference margin nor one seed establishes entity profitability; technical support and economic viability are reported separately as required.

## Findings

No new finding. The two open Medium findings (CH-USED-NAV, CH-NOTILL-TIMING) and two Low findings are recorded in [findings-and-fixes.md](findings-and-fixes.md). Runtime success is not claimed anywhere in this pack.

Back to the [pack index](README.md).

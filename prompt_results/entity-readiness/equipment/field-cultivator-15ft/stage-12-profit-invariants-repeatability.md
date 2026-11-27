# Stage 12 — Profit, invariants and repeatability

**Stage verdict: Not verifiable.** A fixed-seed 365-day dispatcher run was not authorized, so no runtime profitability or terminal-state claim is made. Source shows the invariants and settlement gates exist and that costs/NAV persist; economic viability of this one implement is not established.

## Persona trace

The agent reconciles purchase/lease, diesel, depth work, maintenance, repairs and lay-up against seedbed/weed-flush benefit and ending NAV over two years, then drives guard paths. This audit establishes only source-level support and impossibility/gap findings.

### Evidence matrix

| Trace element | Exact source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| Public tool / action + schema | Whole public tool surface via `TOOL_REGISTRY` (`tools/registry.ts:380-429`); `advance_one_day`, `end_phase` for horizon traversal (`scheduler.ts`, `dispatcher.ts`) | source-verified | Exposed | Pass |
| Registration / availability predicate | `availableToolsForState` phase/state filters (`:498-517`); phase locks from `clock.ts#PHASE_WINDOWS`; `dispatcher.ts:1195-1223` horizon guard | source-verified | Reachable | Pass |
| Handler | no single profit tool; cost/benefit accrues through the tools traced in Stages 1-11 | source-verified | Executed | Pass |
| Engine mutation | `runTick` (`tick.ts:80-106`) advances clock, runs systems in `CANONICAL_SYSTEM_ORDER` (`:26-43`), then `assertStateInvariants` (`:102-104`); `createStandardSystems`/`assertSameSystemSet` (`:113-120`) prevent divergence | source-verified | Effective | Pass |
| Scheduler / Night caller | `createSchedulerSystem` Night resume/carry-over (`scheduler/index.ts:1354-1528`); machinery Night lay-up/exposure/maintenance (`machinery-system.ts:301-314`) | source-verified | Executed | Pass |
| Persisted state + invariants | `assertStateInvariants` (`state/invariants.ts:11`): schemaVersion 1, 12 id collections + bound machine/operator uniqueness, non-negative safe-integer sweeps, ledger cash = `finance.cashCents`, term loans, operation/effect coupling; `postLedgerEntry` rejects unbalanced entries (`ledger.ts:132-159`) | source-verified | Settled | Pass |
| Observation / alert | `buildObservation` projects field/machinery/work-order/alerts/deadlines; snapshots re-run invariants on read (`persistence/persisted-json.ts#parsePersistedState`) | source-verified | Observable | Pass |
| Ledger / NAV settlement | `scoreFarmRun` dual-basis NAV; `postLedgerEntry` single-writer; `writeSnapshotImpl` dedups `(run_id,tick,state_hash)` (`persistence/snapshot-storage.ts`) | source-verified | Settled | Pass |
| Exact economic caveat | No seedbed/weed-flush NAV bucket exists; `plantingSeedbedFactor` ignores till state (`crop-interventions.ts:46-76`); published reference profitability is seed-dependent (`docs/reference/scripted-year-baseline.json`, `committed-artifact`); no runtime probe for this implement | source-verified + committed-artifact | Repeatable/economical | Not verifiable |

## Full trace

1. **Public tool/action + schema**: all cultivation-relevant tools are in the one registry.
2. **Registration/availability**: state predicates and phase gates are applied at dispatch.
3. **Handler → engine mutation**: costs post through `applyEffects`/`postLedgerEntry`; field state changes through `applyFieldOperationCompletion`.
4. **Scheduler/Night caller**: the canonical system set runs unchanged across runs, so adding/cultivating machines cannot fork `runTick`.
5. **Persisted state/invariants**: condition, residue, weed and compaction persist across year boundaries via canonical state; invariants gate every tick and persisted read.
6. **Observation/alert**: full decision-relevant surface is readable.
7. **Ledger/NAV**: ledger balanced, NAV dual-basis, snapshots hashed; no double posting by construction.
8. **Evidence class**: source mechanics are `source-verified`; the published reference numbers are `committed-artifact`; no `runtime-probed` claim.

## Gate assessment

Exposed/Reachable/Executed/Effective/Observable/Settled at source level: **Pass**. Repeatable+economical: **Not verifiable** — no fixed-seed run. Economic result is separately **Not verifiable**: source shows no direct seedbed benefit in NAV and no entity-specific profitability band; generic reference profitability (seed 3) is `committed-artifact` and does not prove this implement profitable. Technical-support result: **Partially supported** (Stages 2/4/5/6/8/9/10 residuals).

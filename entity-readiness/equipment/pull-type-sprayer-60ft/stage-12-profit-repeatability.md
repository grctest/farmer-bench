# Stage 12 — Profit, invariants and repeatability

**Stage verdict:** Not verifiable for economics (source-only audit; no fixed-seed 365-day dispatcher run was authorized or executed). Technical support is partially functional: invariants, tick persistence, ledger balance and single-posting guards are source-verified, but the sprayer's condition/calibration persistence through a second year is undermined by stages 6/4 binding gaps, and the economic claim of profitability cannot be established from a reference artifact that is not entity-specific.

**Evidence class:** source-verified for engine guards; committed-artifact for the published reference baseline; historical for prior audit claims; **no runtime-probed evidence**.

## Evidence matrix

| # | Material claim | Class | Source symbol (file:line) | Gate | Result |
|---|---|---|---|---|---|
| 12.1 | `assertStateInvariants` runs every tick and on persisted reads | source-verified | `tick.ts#runTick`, `state/invariants.ts#assertStateInvariants`; `lat.md/invariants.md:5,11` | Settled | Pass |
| 12.2 | 365-day / 1460-tick horizon enforced; no-op and drivers share system order | source-verified | `core/calendar.ts#DAYS_PER_CROP_YEAR`, `#TICKS_PER_CROP_YEAR`; `tick.ts#CANONICAL_SYSTEM_ORDER`; `lat.md/simulation.md:15-17` | Repeatable | Pass |
| 12.3 | `postLedgerEntry` rejects unbalanced postings; ledger cash == finance.cashCents | source-verified | `ledger.ts#postLedgerEntry`, `#assertLedgerBalanced`; `invariants.ts:11` | Settled | Pass |
| 12.4 | `scoreFarmRun` dual-basis NAV with machinery + receivables | source-verified | `scoring.ts#scoreFarmRun:461-488,538-601,658` | Settled | Pass |
| 12.5 | `runTick` persists phase commits with hash-chained snapshots | source-verified | `facade.ts#snapshot`, `persistence/snapshot-storage.ts#writeSnapshotImpl`; `lat.md/persistence.md:11` | Settled | Pass |
| 12.6 | Condition, calibrationDays, spray residue persist across year boundary | source-verified (fields) / not runtime-probed (behavior) | `land-state.ts#MachineState`, `foundation-seams.ts#SPRAYER_BOUNDS`; `sprayer-hygiene.ts:48-52` | Settled | Pass structurally; behavior not re-probed |
| 12.7 | Second-year repeatability of sprayer condition/calibration | source-verified adverse | `machinery-system.ts:159-166,637-644` (wrong-machine binding) | Repeatable | **Fail** — SPS-60-01/04 |
| 12.8 | Over-application cost included in reconciliation | source-verified | `machinery-system.ts:660-677` (cash waste) | Settled | Partial (cash only) — SPS-60-04 |
| 12.9 | Published reference 365-day NAV/profit is seed-specific and entity-agnostic | committed-artifact | `docs/reference/scripted-year-baseline.json`; `README.md:3-5`; `CHANGELOG.md:5,7` | n/a | Pass as artifact; cannot prove sprayer profitability |
| 12.10 | Fixed-seed 365-day run reaches terminal state without harness fault | not probed | dispatcher probes not authorized; `bun test`/check chain not run | Repeatable | **Not verifiable** |

## Full end-to-end trace

**Public tool/action + exact schema.** No standalone profit tool; reconciliation is reporting (`get_balance_sheet`, `get_cash_flow_statement`, `get_farm_plan_variance`, `scoreFarmRun` via run close). Read tools registered once with generated schemas.

**Registration / availability predicate.** Reporting tools in `TOOL_REGISTRY`, phase-filtered; no opening-state gate.

**Handler.** Reporting handlers derive from persisted ledger/state (`financial-report.ts#buildFinancialReport`, `#buildBalanceSheetReport`, `#buildCashFlowReport`), not caller labels.

**Engine mutation.** `runTick` advances clock, runs systems in canonical order, then `assertStateInvariants`; each condition/calibration/resale write routes through `withRecomputedResale` or `applyEffects`; year boundary is absolute-day arithmetic (`core/calendar.ts#absoluteRunDay`).

**Scheduler/Night caller.** Night machinery pass applies maintenance, lay-up, cold exposure and delivery notices (`machinery-system.ts:301-314`); calendar year rollover is day-365 → day-1 with `yearIndex + 1` (`core/calendar.ts`).

**Persisted state + invariants.** Full `FarmState` hashed and snapshot-committed; `assertStateInvariants` at tick and snapshot read; machine ID uniqueness, safe-integer sweeps, operation/effect coupling enforced (`invariants.ts:11,462,795,896`).

**Observation/alert.** `buildObservation` reports cash runway, obligations, opportunities, alerts and NAV basis; `get_farm_plan_variance` compares plan to real ledger.

**Ledger/NAV settlement.** All sprayer costs (purchase/lease, calibration waste, maintenance, repair, lay-up, chemical) post to the ledger; `scoreFarmRun` computes holding and forced-liquidation bases; forced-liquidation machinery haircut 0.75 (`scoring.ts:658`). Receivables counted once (`scoring.ts:488,557`).

**Exact source symbols.** `engine/tick.ts#runTick`, `#CANONICAL_SYSTEM_ORDER`; `engine/state/invariants.ts#assertStateInvariants:11`; `engine/ledger.ts#postLedgerEntry`; `engine/scoring.ts#scoreFarmRun:461,658`; `core/calendar.ts#DAYS_PER_CROP_YEAR`; `engine/facade.ts#snapshot`; `docs/reference/scripted-year-baseline.json` (committed-artifact).

## Findings raised here
- SPS-60-01, SPS-60-04, SPS-60-05 (carried).
- Economic verdict is explicitly **Not verifiable**; no seed is claimed profitable for this entity.

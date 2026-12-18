# Stage 11: Profit, invariants and repeatability

**Stage verdict: Not verifiable** — evidence class **source-verified** (no runtime probe was performed).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | NAV/finance tools and terminal settlement are public |
| Reachable | PASS | `computeNav` called by scoring and finance paths |
| Executed | PARTIAL | mechanics are wired; no fixed-seed 365-day run was executed |
| Effective | PARTIAL | a failed pump changes NAV, stock water and irrigation eligibility in source |
| Observable and recoverable | PASS | status/alerts disclose state and recovery tools |
| Settled and durable | PARTIAL | invariant hub is wired (`assertStateInvariants` → `assertInfrastructureState`); second-year persistence not executed |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run, no entity-level reconciliation |

## Complete trace

- **Public tool / action + schema:** `computeNav`/`computeDetailedNav` and finance/NAV tools (Stage 9); `postLedgerEntry` for registration (Stage 1) and repair (Stage 5).
- **Handler / engine mutation:** cash postings are single-entry and once-keyed through `src/farmbench/engine/ledger.ts#postLedgerEntry`; condition/due/failure history persist on `InfrastructureAssetState`.
- **Scheduler/Night caller:** `runTick` (`src/farmbench/engine/tick.ts#83`) advances the clock, runs systems in canonical order, and calls `assertSummaryInvariants` (always) plus `assertStateInvariants` when `options.validate !== false` (lines 105–118). `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts#233`) calls `assertInfrastructureState`.
- **Persisted state and invariants:** due-day clock rolls across years via `infrastructureOverdueDays` (`(yearIndex − origin)*365 + day − dueDay`); notice stamps are year-indexed and repair-cleared; failure history (`failedYearIndex`, `failedDay`) persists.
- **Observation/alert:** stage-8 disclosures.
- **Ledger/NAV settlement:** single capital entry at registration, single repair entry per repair, single NAV pricer; no double posting in source.
- **Exact source symbols:** `runTick`, `assertStateInvariants`, `assertInfrastructureState`, `infrastructureOverdueDays`, `postLedgerEntry`, `computeNav`, `scoreFarmRun`.
- **Evidence class:** source-verified for wiring; **not runtime-probed**.

## Entity-specific checks — source arithmetic (not a profitable seed)

- Registration basis: `infrastructureRegistrationCostCents('pump') = 100,000c` (provisional `estimate/low`); repair charge: `max(1, round(100,000 × 0.15)) = 15,000c`; inspection: no cash posting in `inspectInfrastructureAsset` or `inspect_infrastructure_asset` — it is free.
- A failed pump costs 30,000c of NAV from a full-condition basis (condition 100→85 scales 100,000→85,000, plus the one 15,000c failure write-down); repair restores 100,000c for 15,000c cash (or the labour/machine price of a bound construct job). These are arithmetic identities, not a measured season outcome.
- The prevented loss (stock-water care penalty on herd condition, irrigation access on a field, storm damage avoided by repair) has no fixed-seed entity-level quantification in this workspace. Technical support and economic viability are therefore reported separately: **technical support = source-wired**; **economic viability = not established**.
- Second-year recurrence is source-plausible (year-indexed due/inspection/failure stamps and invariants) but was not executed.

## Findings

- No defect finding. This stage is **Not verifiable** by a source-only audit with no runtime probe; see [findings-and-fixes.md](findings-and-fixes.md) and the caveat in [verification.md](verification.md). A fixed-seed 365-day reconciliation (and a second-year replay) remains the open evidence gap.

Back to the [pack index](../README.md).

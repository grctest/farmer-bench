# Stage 7: Safety, PPE and health — Milker

**Stage verdict: Functional.**

All material claims are **source-verified** against current `src/` unless the row is explicitly marked `committed-artifact`, `runtime-probed`, `source-only` or `historical`. This is a source-only re-run: no fixed-seed public-dispatcher probe was authorized, so seed/ruleset/opening-scenario/horizon are **not applicable** and dispatcher success is **not runtime-probed**. Source arithmetic can establish a defect but cannot claim a runtime success.

## Evidence matrix

| Gate / claim | Current source evidence (file:symbol) | Class | Status |
|---|---|---|---|
| Injury & availability | `src/farmbench/engine/labor-system.ts:184,944-979` `rollInjury` at Night with heat factor; `src/farmbench/engine/labor.ts#workerAvailable` gates injured hands. | source-verified | pass |
| Milk quality gates | `src/farmbench/engine/dairy-operations.ts:458-515` blocks sale on `WITHDRAWAL`, warm tank `TEMPERATURE` or high `SCC`; `:84-92` 4 °C bulk-tank gate; `:518` mastitis SCC uplift. | source-verified | pass |
| PPE / filings | `src/farmbench/engine/labour-compliance.ts:20,132` `LABOUR_FILING_IDS`/`PPE_PROFILES`; `src/farmbench/engine/safety-system.ts:73` `heatInjuryFactor` feeds the Night injury roll. | source-verified | pass |
| Fixed-seed 365-day dispatcher success | No operator authorization; not re-probed. Committed reference artifacts are dated evidence only. | source-only | not verifiable |

## Complete trace

- **Exposed** — Tool/action and exported schema are registered once in the correct phase/domain and provider-visible.
- **Reachable** — The correct agent reaches the action from the opening state with no forged values or hidden prerequisite.
- **Executed** — Dispatcher validation/normalization routes to the real handler and the engine/scheduler/Night pass runs.
- **Effective** — The persisted production, quality, risk or economic variable changes from engine-derived truth.
- **Observable / recoverable** — Observations, notices and specific rejection codes disclose state, prerequisites and the next enabling tool.
- **Settled / durable** — Ledger/NAV post once and invariants/snapshots survive the next tick, phase and year boundary.
- **Repeatable / economical** — A second cycle works and guard paths fail safely; entity profitability is not inferred from the reference run.

## Gap / agent consequence

Residue and warm-tank milk are dumped at the milking outcome rather than minting revenue.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.

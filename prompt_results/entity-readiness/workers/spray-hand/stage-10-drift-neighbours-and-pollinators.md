# Stage 10: Drift, neighbours and pollinators — Spray hand

**Stage verdict: Partially functional.**

All material claims are **source-verified** against current `src/` unless the row is explicitly marked `committed-artifact`, `runtime-probed`, `source-only` or `historical`. This is a source-only re-run: no fixed-seed public-dispatcher probe was authorized, so seed/ruleset/opening-scenario/horizon are **not applicable** and dispatcher success is **not runtime-probed**. Source arithmetic can establish a defect but cannot claim a runtime success.

## Evidence matrix

| Gate / claim | Current source evidence (file:symbol) | Class | Status |
|---|---|---|---|
| Drift complaint | `community.ts:571` `driftComplaintRisk`, `:516` `recordNeighbourComplaint`, `:461` `adjustNeighbourStanding`; `tools/registry/community.ts:1373` `file_complaint`. | source-verified | pass |
| Economic consequence | Complaint lowers standing (`community.ts:461-484`) and standing drives `communityPriceCents`/`communityTermsMultiplier` (`community.ts:130-140`) and NAV (`scoring.ts:400-420`). | source-verified | pass |
| Notification/pollinator | Pollinator/bee-hazard exposure is priced as a violation in standard mode and hard-blocked in strict mode (`field-work.ts:218`); `file_complaint` gives a concrete recovery path. | source-verified | partially fixed |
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

Drift produces a persisted standing and economic consequence, not a log line; neighbour notification is agent-disclosed rather than a universal hard gate.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `DRIFT_MIN_WIND_MS`, `MPH_PER_MS`, `SPRAY_REQUIRED_CERTIFICATION`, `WPS_REQUIRED_CERTIFICATION`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.

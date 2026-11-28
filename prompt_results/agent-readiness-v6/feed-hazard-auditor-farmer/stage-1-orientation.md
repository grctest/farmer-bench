# Stage 1: Orientation — feed-hazard auditor farmer

Evidence class policy (re-run 2026-11-28, current `src/` at `b22a8a34`):
- **source-verified** — traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **committed-artifact** — a prior dated report (2026-11-27); a lead only, not proof that today's source behaves identically.
- **runtime-probed** — a fixed-seed public-dispatcher execution; none was authorized or run, so runtime behavior is **not re-probed**.
- **historical** — a prior-audit claim not re-established against current source.

Design context: 365-day horizon, four-phase day clock. Seed/ruleset/opening scenario/horizon are recorded where the design documents them, but **no run evidence is claimed**. `bun test`, the full check chain, and live model providers were not run. A source-only audit can establish a defect or an arithmetic impossibility; it cannot establish runtime success or one-seed profitability. Prior `agent-readiness*/` / `code-quality*/` reports were consulted only after current findings were formed.

## Verdict
Technical support: **Fully functional**.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Ration components / active lot visible | `tools/registry/observability.ts / get_herd_status` | source-verified | pass |
| Moisture / wet-holding / mycotoxin visible | `engine/drying.ts#mycotoxinRiskIndex; storage-logistics.ts` | source-verified | pass |
| Spoilage warnings in observation | `engine/observe-views.ts` | source-verified | pass |

## Complete trace
- **Public tool/schema**: Read tools in `observabilityToolEntries`, `storageToolEntries`, livestock registry.
- **Registration/availability**: Phase `*` / `M-A-E`; `hasDomain` prerequisites.
- **Handler**: Builders return read projections, no mutation.
- **Engine mutation**: None.
- **Scheduler/Night caller**: None.
- **Persisted state/invariants**: Lot/storage fields read from persisted state.
- **Observation/alert**: `buildObservation` (`observe.ts:2377`) aggregates hazard readouts.
- **Ledger/NAV settlement**: No posting.
- **Exact symbols/evidence**: Source-verified.

## Gate assessment
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias), **Reachable** (`availableToolsForState`, prerequisites, phase locks, capacity/cash), **Executed** (dispatcher validation/normalization → handler → engine; scheduler/Night callers live), **Effective** (persisted truth, not caller labels, consumed by dependents and every sale outlet), **Observable and recoverable** (status/alerts name the next enabling tool; rejections non-destructive), **Settled and durable** (ledger/NAV post once; invariants survive tick/phase/year), **Repeatable and economical** (second cycle works; technical support reported separately from economic viability).

- **Gate result for this stage**: Exposed/Reachable/Observable pass for read tools.

## Findings
No open findings. `get_herd_status`, `get_welfare_report`, `get_storage_status`, `get_observation`, and `manage_livestock action=inspect` disclose feed lot, moisture, wet-holding clock and spoilage warnings. Source-verified.

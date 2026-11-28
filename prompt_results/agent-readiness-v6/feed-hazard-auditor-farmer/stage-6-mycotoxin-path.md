# Stage 6: Mycotoxin path — feed-hazard auditor farmer

Evidence class policy (re-run 2026-11-28, current `src/` at `b22a8a34`):
- **source-verified** — traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **committed-artifact** — a prior dated report (2026-11-27); a lead only, not proof that today's source behaves identically.
- **runtime-probed** — a fixed-seed public-dispatcher execution; none was authorized or run, so runtime behavior is **not re-probed**.
- **historical** — a prior-audit claim not re-established against current source.

Design context: 365-day horizon, four-phase day clock. Seed/ruleset/opening scenario/horizon are recorded where the design documents them, but **no run evidence is claimed**. `bun test`, the full check chain, and live model providers were not run. A source-only audit can establish a defect or an arithmetic impossibility; it cannot establish runtime success or one-seed profitability. Prior `agent-readiness*/` / `code-quality*/` reports were consulted only after current findings were formed.

## Verdict
Technical support: **Partially functional**.

## Evidence matrix
| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Wet holding / silo heating / spoilage | `engine/storage-logistics.ts#siloHeatingRisk / #advanceWetHoldingClocks` | source-verified | pass |
| Sample-grade / stored-quality aging | `engine/crop-quality.ts#advanceStoredCropQuality` | source-verified | pass |
| Sale-side risk view | `engine/drying.ts#preSaleStorageRiskView` | source-verified | pass |
| Weather/storage truth drives outcome | `engine/infrastructure-assets.ts#failedStorageSpoilageFactor` | source-verified | pass |

## Complete trace
- **Public tool/schema**: `get_storage_status` / `manage_storage` / `observabilityToolEntries`.
- **Registration/availability**: Owned storage; phase `M/A/E`.
- **Handler**: Storage handlers + Night storage aging.
- **Engine mutation**: Persists moisture/temp/spoilage state; `mycotoxinRiskIndex` read.
- **Scheduler/Night caller**: `createMarketSystem` / `createAgronomySystem` Night aging; sale gate uses persisted lot truth.
- **Persisted state/invariants**: Same lot truth consumed by feed and sale.
- **Observation/alert**: Risk readouts in observation agree with stored-quality views.
- **Ledger/NAV settlement**: Sale-side spoilage discounts at settlement.
- **Exact symbols/evidence**: Source-verified.

## Gate assessment
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias), **Reachable** (`availableToolsForState`, prerequisites, phase locks, capacity/cash), **Executed** (dispatcher validation/normalization → handler → engine; scheduler/Night callers live), **Effective** (persisted truth, not caller labels, consumed by dependents and every sale outlet), **Observable and recoverable** (status/alerts name the next enabling tool; rejections non-destructive), **Settled and durable** (ledger/NAV post once; invariants survive tick/phase/year), **Repeatable and economical** (second cycle works; technical support reported separately from economic viability).

- **Gate result for this stage**: Effective pass for persisted storage truth; sale-side parity source-verified.

## Findings
F2 (High) — caller label can diverge from persisted truth at feed time. Source-verified.

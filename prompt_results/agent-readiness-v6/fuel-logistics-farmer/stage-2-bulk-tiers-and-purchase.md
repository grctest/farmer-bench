# Stage 2: Bulk tiers and purchase — fuel-logistics farmer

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
| 500/1000 L tiers + delivery fee | `engine/fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS:4 / #fuelDeliveryCostCents:31` | source-verified | pass |
| Catalog/macro/shock quote | `engine/machinery.ts#dieselQuoteCentsPerL:1152` | source-verified | pass |
| Caller-price rejection | `tools/registry/machinery-logistics.ts` | source-verified | pass |
| Canonical price shared with burn | `engine/scheduler/index.ts:1711` | source-verified | fail: divergent (F1) |
| Rationing on refuel | `tools/registry/machinery-logistics.ts` | source-verified | fail: absent (F2) |

## Complete trace
- **Public tool/schema**: `refuel` (yard/machine), `order_input` for diesel.
- **Registration/availability**: `M/A/E`; cash; capacity.
- **Handler**: Handlers → `orderYardFuel` / `placeInputOrder`.
- **Engine mutation**: Quotes from `dieselQuoteCentsPerL`; shock multiplier applied.
- **Scheduler/Night caller**: Delivery next morning.
- **Persisted state/invariants**: Integer litres; bounded lot ids.
- **Observation/alert**: Quote/readouts in observation.
- **Ledger/NAV settlement**: Cash/lot posting at delivery.
- **Exact symbols/evidence**: Source-verified.

## Gate assessment
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias), **Reachable** (`availableToolsForState`, prerequisites, phase locks, capacity/cash), **Executed** (dispatcher validation/normalization → handler → engine; scheduler/Night callers live), **Effective** (persisted truth, not caller labels, consumed by dependents and every sale outlet), **Observable and recoverable** (status/alerts name the next enabling tool; rejections non-destructive), **Settled and durable** (ledger/NAV post once; invariants survive tick/phase/year), **Repeatable and economical** (second cycle works; technical support reported separately from economic viability).

- **Gate result for this stage**: Executed pass; Effective partial (F1/F2).

## Findings
F1 (High), F2 (Medium). Source-verified.

# Stage 4: Delivery — fuel-logistics farmer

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
| Next-morning scheduling / prepaid posting | `machinery-logistics.ts#scheduleFuelDelivery:905-966` | source-verified | pass |
| Pending-capacity accounting | `machinery-logistics.ts:991-992` | source-verified | pass |
| Morning delivery / lot creation | `engine/machinery-system.ts#deliverDueFuel` | source-verified | pass |
| Duplicate protection / cash authority | `machinery-logistics.ts:912-940` | source-verified | partial: manual cash (F3) |

## Complete trace
- **Public tool/schema**: `order_input` / `refuel` create scheduled `fuel_delivery`.
- **Registration/availability**: M/A/E; horizon check.
- **Handler**: Handlers schedule delivery with unique ids.
- **Engine mutation**: Prepaid debit + cash credit; lot created next morning.
- **Scheduler/Night caller**: `deliverDueFuel` converts once.
- **Persisted state/invariants**: Unique delivery/lot ids.
- **Observation/alert**: Pending deliveries visible.
- **Ledger/NAV settlement**: Manual cash subtraction diverges from ledger (F3).
- **Exact symbols/evidence**: Source-verified.

## Gate assessment
All applicable gates: **Exposed** (exactly one registry entry, correct phase/domain, provider-visible, schema admits every handler action/alias), **Reachable** (`availableToolsForState`, prerequisites, phase locks, capacity/cash), **Executed** (dispatcher validation/normalization → handler → engine; scheduler/Night callers live), **Effective** (persisted truth, not caller labels, consumed by dependents and every sale outlet), **Observable and recoverable** (status/alerts name the next enabling tool; rejections non-destructive), **Settled and durable** (ledger/NAV post once; invariants survive tick/phase/year), **Repeatable and economical** (second cycle works; technical support reported separately from economic viability).

- **Gate result for this stage**: Executed pass; Settled partial (F3).

## Findings
F3 (Medium). Source-verified.

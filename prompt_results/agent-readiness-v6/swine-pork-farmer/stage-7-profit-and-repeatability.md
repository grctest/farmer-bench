# Stage 7 — Profit and repeatability

Stage verdict: **Not verifiable**.

## Scope

One-time feed/housing/health/processing/sale settlement; NAV includes herd, inventory, structures, receivables and liabilities; repeat grow-out; day-365 guards.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | One-time feed/housing/health/processing/sale settlement; NAV includes herd, inventory, structures, receivables and liabilities; repeat grow-out; day-365 guards. | source-verified |
| Reachable | Reads: `scoreFarmRun`, `computeDetailedNav`, `assertStateInvariants`, `assertLivestock`. | source-verified |
| Executed | No dedicated profit tool; settlement is distributed through live handlers and Night systems. | source-verified |
| Effective | `createFinanceSystem` wires Night passes; `scoreFarmRun` computes opening/terminal NAV on one basis. | source-verified |
| Observable/recoverable | NAV breakdown and cash-flow reports are observable. | source-verified |
| Settled/durable | Cash/receivable/ledger and NAV reconcile once per event (source-verified), but no fixed-seed persona result was measured. | source-verified |
| Repeatable/economical | Settle a full grow-out and second cycle; assert every cost posts once and NAV buckets reconcile. / Replay a processed lot twice; assert duplicate-id/value guards reject the second posting. | source-verified |

## Complete trace

- **Public tool / action and schema:** One-time feed/housing/health/processing/sale settlement; NAV includes herd, inventory, structures, receivables and liabilities; repeat grow-out; day-365 guards.
- **Registration and availability predicate:** Reads: `scoreFarmRun`, `computeDetailedNav`, `assertStateInvariants`, `assertLivestock`.
- **Handler:** No dedicated profit tool; settlement is distributed through live handlers and Night systems.
- **Engine mutation:** `createFinanceSystem` wires Night passes; `scoreFarmRun` computes opening/terminal NAV on one basis.
- **Scheduler / Night caller:** Night settlement runs inside the canonical system set; no extra system on pivot.
- **Persisted state and invariants:** Safe-integer lots and unique ids enforced at commit; invariants survive ticks and the year boundary.
- **Observation / alert:** NAV breakdown and cash-flow reports are observable.
- **Ledger / NAV / settlement:** Cash/receivable/ledger and NAV reconcile once per event (source-verified), but no fixed-seed persona result was measured.

Exact source symbols: src/farmbench/engine/scoring.ts#scoreFarmRun; src/farmbench/engine/scoring.ts#computeDetailedNav; src/farmbench/engine/state/invariants.ts#assertStateInvariants; src/farmbench/engine/state/invariants-livestock.ts#assertLivestock.

## Positive path

Settle a full grow-out and second cycle; assert every cost posts once and NAV buckets reconcile.

## Negative / guard path

Replay a processed lot twice; assert duplicate-id/value guards reject the second posting.

## Findings raised in this stage

none. See `findings-and-fixes.md` for the ranked fix and proposed regression scenarios.

## Evidence caveat

Source-only audit. No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: --seed 1 (persona parameter recorded; dispatcher run NOT executed); ruleset standard; livestock detail herd; opening scenario default/base opening state; horizon 365 days (1460 ticks).

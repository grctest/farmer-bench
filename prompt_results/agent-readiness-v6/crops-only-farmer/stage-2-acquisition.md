# Stage 2 — Acquisition — crops-only farmer

**Verdict: Fully functional. Evidence: source-verified.**

Seed/fertilizer/lime/crop protection must be quoted from catalog and live state, delivered, and never silently consumed before delivery.

## Evidence matrix

| Gate | Tool / action | Registration & availability | Handler → state | Evidence |
|---|---|---|---|---|
| Exposed | `order_input`, `get_input_market` | `tools/registry/inputs.ts`, `tools/registry/markets.ts` | bulk rules, deposits, supplier standing | source-verified |
| Pricing | catalog/live state | wave-1 remediation | caller-supplied prices ignored | source-verified |
| Refuge / bounds | `engine/input-market.ts#refugeOrderGate` | fail-closed | `REFUGE_REQUIRED`/`REFUGE_SHORTFALL` with enabling tool `order_input` | source-verified |
| Delivery | `pendingInputs` | persisted | delivery dates and inventory units; planting cannot consume undelivered seed (`registry-work-order-planting.ts:89–96`) | source-verified |
| Ledger | `engine/ledger.ts#postLedgerEntry` | deposit/charge once | reconciled at commit | source-verified |

## Trace

- **Exposed / reachable:** both tools registered; supplier shocks visible in `get_input_market`.
- **Executed / effective:** orders create pending deliveries with catalog prices; no caller-forged quote.
- **Observable / recoverable:** rationing notices emitted only on real shortfalls; enabling tools named.
- **Settled / durable:** deposits and charges post once; pending inputs persist across ticks.
- **Repeatable:** repeat orders respect supplier standing and cash.

## What works
Catalog pricing, refuge gate, delivery gating of planting — all wave-1/v6 remediations live. No seed consumed by a mere proposal (re-confirmed fixed).

## What is broken or missing
No acquisition-stage finding.

## How to fix
None required.

# Stage 5 — Operation and capacity

**Entity:** `grain_header_20ft` · **Verdict: Functional** (capacity uses catalog width; speed via constant — GH-02)

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence is **source-verified**.

## Full trace

| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `harvest_field` work order with header/machine/operator bindings | source-verified |
| Handler / binding | `registry-work-order-harvest.ts:219-404`; `registry-work-order-activation.ts:1442`; scheduler `machine-capability.ts` | source-verified |
| Queue / activation | `scheduler/index.ts`, `capacity.ts` (`machineGrounded` gate at `:149,216,257`) | source-verified |
| Capacity math | `registry-work-orders.ts:728-740` (6.1 m catalog width; `COMBINE_SETTING_WINDOWS.maxGroundSpeedKph` fallback) | source-verified |
| Switch cost | `HEADER_SWITCH_HOURS:636,777` consumed by configure/activation | source-verified |
| Idempotency / rollback | work-order completion stamps; rejected orders do not credit grain | source-verified |
| Persisted / invariant / ledger | `tick.ts:103`; `ledger.ts#postLedgerEntry:141`; `scoring.ts#scoreFarmRun:968` | source-verified |

## Evidence matrix

| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Qualified operator + configured combine bound | scheduler `machine-capability.ts`, `capacity.ts` | source-verified | Executed | PASS |
| Busy resources queue with activation path | `scheduler/index.ts` | source-verified | Executed | PASS |
| Switch hour consumed | `machinery.ts:777` | source-verified | Effective | PASS |
| Integer bushel accounting / idempotent completion | `crop-completion.ts` harvest path | source-verified | Settled | PASS |
| Rejected order rolls back | harvest handler rejection paths | source-verified | Recoverable | PASS |

**Gates:** Exposed PASS · Reachable PASS · Executed PASS · Effective PASS · Observable PASS · Settled PASS · Repeatable PASS.

**Findings:** none unique to this stage (GH-02 speed constant carries from stage 2).

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.

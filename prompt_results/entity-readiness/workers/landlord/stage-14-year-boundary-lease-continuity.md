# Stage 14 — Year-boundary lease continuity

**Verdict: Mostly functional (source-only).** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Renewal sets next-year indices | `src/farmbench/engine/lease-engine.ts:1239-1247` | source-verified |
| Standing persisted in reputation state | `src/farmbench/engine/reputation.ts:223-241` | source-verified |
| Lease/field uniqueness across years | `src/farmbench/engine/state/invariants.ts:1132-1147` | source-verified |
| NAV from persisted key | `src/farmbench/engine/scoring.ts:424-429` | source-verified |

## Complete trace

- `runTick`/Night passes carry `leases`, `reputation`, `programsState.applications` forward; renewal sets `noticeYearIndex/renewalYearIndex = clock.yearIndex+1`.
- Invariants reject duplicated leases or malformed installment schedules at commit boundaries.
- Next-season negotiation reads persisted standing (generic key in `open_negotiation`, named key in leases/NAV — LD-01).

## §3 specific checks

- Lease, standing and crop-share obligation carry forward in state shape; no duplication/erasure path found.
- `assertStateInvariants` would reject a duplicated lease or lost installments.
- Cross-year execution not probed.

## Findings raised here

- LD-01 (High)

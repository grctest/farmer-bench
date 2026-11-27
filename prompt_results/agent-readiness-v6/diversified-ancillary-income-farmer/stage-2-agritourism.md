# Stage 2 — Agritourism

Stage verdict: **Fully functional by source**.

## Scope

`offer_agritourism`; seasonal ids, daily headcount, active non-crop policy above 20 heads, labour postings, standing-scaled gross, duplicate events.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `offer_agritourism`; seasonal ids, daily headcount, active non-crop policy above 20 heads, labour postings, standing-scaled gross, duplicate events. | source-verified |
| Reachable | Agritourism tool in diversification.ts registry; offerings published by `get_enterprise_status`. | source-verified |
| Executed | Registered once; offering ids validated against `AGRITOURISM_OFFERINGS`. | source-verified |
| Effective | `hostAgritourism` gates season/headcount and calls `policyActive` when heads exceed 20, then posts balanced revenue/labour entries. | source-verified |
| Observable/recoverable | Duplicate event ids and coverage gaps return specific codes with enabling tools. | source-verified |
| Settled/durable | Gross scales with buyer standing and cash posts once; labour cost is booked. | source-verified |
| Repeatable/economical | Host a seasonal offering above 20 heads with active coverage; assert revenue and labour postings. / Host without coverage or duplicate an event id; assert a specific rejection with unchanged cash. | source-verified |

## Complete trace

- **Public tool / action and schema:** `offer_agritourism`; seasonal ids, daily headcount, active non-crop policy above 20 heads, labour postings, standing-scaled gross, duplicate events.
- **Registration and availability predicate:** Agritourism tool in diversification.ts registry; offerings published by `get_enterprise_status`.
- **Handler:** Registered once; offering ids validated against `AGRITOURISM_OFFERINGS`.
- **Engine mutation:** `hostAgritourism` gates season/headcount and calls `policyActive` when heads exceed 20, then posts balanced revenue/labour entries.
- **Scheduler / Night caller:** No Night dependency; settlement is synchronous.
- **Persisted state and invariants:** Event records are bounded by `assertDiversifiedState`.
- **Observation / alert:** Duplicate event ids and coverage gaps return specific codes with enabling tools.
- **Ledger / NAV / settlement:** Gross scales with buyer standing and cash posts once; labour cost is booked.

Exact source symbols: src/farmbench/engine/diversified-enterprises.ts#hostAgritourism; src/farmbench/engine/diversified-enterprises.ts#AGRITOURISM_OFFERINGS; src/farmbench/engine/non-crop-insurance.ts#policyActive.

## Positive path

Host a seasonal offering above 20 heads with active coverage; assert revenue and labour postings.

## Negative / guard path

Host without coverage or duplicate an event id; assert a specific rejection with unchanged cash.

## Findings raised in this stage

none. See `findings-and-fixes.md` for the ranked fix and proposed regression scenarios.

## Evidence caveat

Source-only audit. No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: --seed 1 (persona parameter recorded; dispatcher run NOT executed); ruleset standard; livestock detail herd; opening scenario default/base opening state; horizon 365 days (1460 ticks).

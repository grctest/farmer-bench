# Stage 5 — Pricing, rate curves and reputation

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| `900 × (1 + 1.5 × bookedShare²)` capped 2.5× (2250¢) | `commercial-helpers.ts#contractorRate:16-29`; `contractor-capacity.ts:61-69` | source-verified | Present |
| Per-acre quote `ceil(rateCents/10)`, offered ≥ quote | `commercial-helpers.ts:27`; `machinery.ts:569,2346-2362` | source-verified | Rounding drift; floor only on future path |
| Reputation `0.8 + score/250` on capacity only, persisted score | `contractor-capacity.ts:483-498`; `machinery.ts:513-521` | source-verified | Present |

## Trace
`contractorRate` caps at `900*2.5 = 2250` (`commercial-helpers.ts:13,25-28`); the state-derived quote prices both paths (`machinery.ts:2365,2498-2501`). Over-market offers are echoed as `ignoredArgs` (`2366-2373,2504-2509`) and never change rate or capacity. Reputation adjusts only available percentage and is capped at physically free crew-days (`contractor-capacity.ts:369-380,483-498`). No overpay-to-mint-cash path found.

## Verdict
**Partially functional** — pricing math is correct; rounding and the immediate-path quote floor drift (SP-02/SP-03).

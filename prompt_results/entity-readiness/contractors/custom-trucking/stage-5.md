# Stage 5 — Pricing, rate curves and reputation

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| `900 × (1+1.5×share²)` capped 2.5× (2250¢/acre) | `commercial-helpers.ts#contractorRate:16-29`; `contractor-capacity.ts:65` | source-verified | Present |
| Quote `ceil(rateCents/10)`, offered ≥ quote | `commercial-helpers.ts:27`; `machinery.ts:2346-2362` | source-verified | Rounding drift; future-only floor |
| Reputation `0.8+score/250`, capacity only | `contractor-capacity.ts:483-498`; `machinery.ts:513-521` | source-verified | Present |

## Trace
`contractorRate` caps at 2250¢/acre (`commercial-helpers.ts:13,25-28`); price comes from `contractorWeekQuote` (`machinery.ts:2365,2498-2501`). Reputation scales only available capacity and is capped at physically free crew-days (`contractor-capacity.ts:369-380,493`), so overpaying cannot buy capacity or mint cash.

## Verdict
**Partially functional** — math source-verified; rounding/floor drift (TR-01/TR-03).

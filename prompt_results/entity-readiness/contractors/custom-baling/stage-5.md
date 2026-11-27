# Stage 5 — Pricing, rate curves and reputation

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| `1400 × (1+1.5×share²)` capped 2.5× (3500¢/acre) | `commercial-helpers.ts#contractorRate:16-29`; `contractor-capacity.ts:63` | source-verified | Present |
| Quote `ceil(rateCents/10)`, offered ≥ quote | `commercial-helpers.ts:27`; `machinery.ts:2346-2362` | source-verified | Rounding drift; future-only floor |
| Reputation `0.8+score/250`, capacity only | `contractor-capacity.ts:483-498`; `machinery.ts:513-521` | source-verified | Present |

## Trace
`contractorRate` caps at 3500¢/acre (`commercial-helpers.ts:13,25-28`); pricing uses the state quote (`machinery.ts:2365,2498-2501`) and ignores over-market offers. Reputation scales only capacity and is capped at physically free crew-days (`contractor-capacity.ts:369-380,493`), so overpaying neither buys scarce capacity nor mints cash.

## Verdict
**Partially functional** — math source-verified; rounding/floor drift (BA-01/BA-03).

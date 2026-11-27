# Stage 5 — Pricing, rate curves and reputation

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| `3500 × (1 + 1.5 × bookedShare²)` capped 2.5× (8750¢) | `commercial-helpers.ts#contractorRate:16-29`; `contractor-capacity.ts:60-70,191-197` | source-verified | Present |
| Quote per acre vs `ceil(rateCents/10)` | `commercial-helpers.ts:27` (`Math.round`), `machinery.ts:569` | source-verified | **Drift** (CH-04) |
| Reputation factor `0.8 + score/250`, capacity only | `contractor-capacity.ts#reputationAdjustedContractorCapacityPct:483-498`; `machinery.ts:513-521` | source-verified | Present |
| Standing read from persisted state | `machinery.ts:520` (`getCounterpartyReputation(state,'contractor').score`) | source-verified | Present |

## Trace
`contractorRate` throws `RangeError('CONTRACTOR_UNAVAILABLE')` at zero remaining capacity (`commercial-helpers.ts:20-22`), computes `base*(1+1.5*booked²)` and caps at `base*2.5` (`23-28`). `bookContractor` prices from the state quote, never the caller offer (`machinery.ts:2363-2365`). Reputation is applied through `contractorAdjustedRemainingPct` (`contractor-capacity.ts:423-437`) and capped at physically free crew-days (`372-379`), so a trusted farm cannot mint crews or cash. Score 0/50/100 maps to 0.8/1.0/1.2 as documented (`493`).

## Verdict
**Partially functional** — curve and reputation are source-verified; quote rounding differs from the prompt's `ceil(rateCents/10)` wording.

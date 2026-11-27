# Stage 13 — Deadline observability and negotiation recovery

**Verdict: Partially functional.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Session expiry in public view | `src/farmbench/tools/registry/advanced-systems-negotiation.ts:24-26` | source-verified |
| Renewal/notice days in lease status | `src/farmbench/tools/registry/leases.ts:1443-1454` | source-verified |
| Notices with enabling tools | `src/farmbench/engine/observe.ts:1246-1257` | source-verified |
| Relationship factor clamp | `src/farmbench/engine/negotiation.ts:149-178` | source-verified |

## Complete trace

- `get_negotiation_status` and `get_lease_status` publish deadlines; `buildObservation` publishes notices and reputation.
- Rejection codes `EXPIRED`, `REFUSED`, `LEASE_UNAVAILABLE`, `ALREADY_DECIDED` are specific and leave state unchanged.
- Recovery is a fresh session with a new expiry; a lapsed session cannot be reopened in place (LD-04).

## §3 specific checks

- 14-day expiry and 5-round cap published; 35% weight/8% spread bounded by clamped factor and reservation band.
- An unanswered rent call is recoverable through `decide_rent_renegotiation`/Night expiry.
- A missed notice is observable and rolls forward.

## Findings raised here

- LD-04 (Medium)

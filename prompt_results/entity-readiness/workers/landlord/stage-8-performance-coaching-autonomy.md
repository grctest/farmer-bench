# Stage 8 — Performance, coaching and autonomy

**Verdict: Partially functional.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Redacted `get_negotiation_status` | `src/farmbench/tools/registry/advanced-systems-negotiation.ts:8-31` | source-verified |
| `get_lease_status` with enabling data | `src/farmbench/tools/registry/leases.ts:1413-1457` | source-verified |
| Good conduct credits standing on renewal | `src/farmbench/engine/lease-engine.ts:1221-1231` | source-verified |
| Counterparty accept/counter/refuse | `src/farmbench/engine/negotiation.ts:421-469` | source-verified |

## Complete trace

- Agent sees reputation band, negotiation rounds/expiry/offers, lease notice/renewal/rent, and notices with enabling tools.
- Reservation is seeded and hidden; concessions follow the profile; refusal is terminal for the session.
- Standing moves only through bounded writers; a neglected relationship does not silently recover — but negotiation prices the wrong key (LD-01).

## §3 specific checks

- Next enabling tools published: `open_negotiation`, `make_negotiation_offer`, `give_lease_notice`, `decide_rent_renegotiation`.
- Consistent good dealing improves terms in the lease path; negotiation path reads generic key (LD-01).

## Findings raised here

- LD-01 (High)

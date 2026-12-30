# Stage 11 — Failure modes

## Scope

Unknown or cosmetic-only lessor id; missed renewal deadline; conservation breach with clawback; a
failed negotiation at expiry; an unpayable rent call. Each guard path fails safely: no cash mint,
no duplicated lease, no standing silently reset; recovery is actionable through a public tool.

## Evidence matrix

| Failure mode | Guard / behaviour | Evidence class | Result |
|---|---|---|---|
| Unknown lessor id | `create_lease` → `UNKNOWN_LANDLORD` with no mutation; `settle_negotiated_lease` falls back to first catalog lessor when the session id is not a catalog lessor | source-verified | pass (fallback is a silent default, see note) |
| Cosmetic-only lessor | the named lessor is a real reputation key (`landlord-hansen` on the opening lease), read by `landlordReputationKey` and `scoring` | source-verified | pass |
| Missed renewal deadline | parcel-bound leases auto-renew +5% and emit `LEASE_RENEWAL`; **the opening lease (no `parcelId`) is skipped** | source-verified | **partial (LL-H2)** |
| Notice deadline bypass | `terminate_lease` ends a lease at any day with no notice/penalty | source-verified | **fail (LL-H3)** |
| Conservation breach | `crpRentalNight` → `applyLeaseClawback` posts `fines`/`cash`/`accounts_payable` once; notice | source-verified | pass |
| Failed negotiation at expiry | `make_negotiation_offer` returns `EXPIRED` and marks the session; Night emits `NEGOTIATION_EXPIRED`; `reopen_negotiation` restores it (re-seeded reservation) | source-verified | pass |
| Unpayable rent call | `leaseRentNight` covers what cash allows, posts the remainder to `accounts_payable` via `postUncoveredObligation`, docks standing −4 once | source-verified | pass |
| Duplicate lease | `leaseIdentityConflict` rejects duplicate id / second active lease on the parcel or field; invariants also enforce unique lease ids and leased parcel/field | source-verified | pass |
| Standing silently reset | no code path resets reputation to 50 | source-verified | pass |
| Cash mint | rent/clawback postings are balanced debits/credits; no negative-cash credit path | source-verified | pass |

## Recovery paths

- Negotiation expiry → `reopen_negotiation` (public, phase M/A/E).
- Rent renegotiation expiry → a new `request_rent_renegotiation` (public) — but its decision tool is
  dispatcher-blocked (LL-C1).
- Conservation breach → no direct cure tool; the lease restriction persists until unenrol/terminate.
- Unpaid rent → `accounts_payable` can be covered by later cash; no dedicated pay tool exists.

## Findings

- LL-H2, LL-H3, LL-C1 as above.
- The `settle_negotiated_lease` fallback to the first catalog lessor is safe but hides an unknown
  session id in the audit trail.

## Status

**Partially functional** — most guards fail safely and produce specific codes; the notice-deadline
guard is bypassable and the opening lease evades the missed-notice stance; recovery for a rent
call is blocked at the dispatcher. Evidence: source-verified.

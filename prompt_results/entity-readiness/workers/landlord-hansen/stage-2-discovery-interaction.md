# Stage 2: Discovery and interaction

**Verdict: PASS.** The agent can discover the lessor through reputation and lease status, give notice, negotiate rent and decide a renegotiation through public tools.

Evidence setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Discoverable | PASS | `get_reputation` returns the seeded `landlord-hansen` record (`src/farmbench/tools/registry/community.ts:449-458`); reputation list in observation (`src/farmbench/engine/observe-views.ts:3699-3708`) | source-verified |
| Lease status | PASS | `get_lease_status` + alerts for notice/renewal (`src/farmbench/engine/observe-alerts.ts:681-699`) | source-verified |
| Notice interaction | PASS | `give_lease_notice` (`src/farmbench/tools/registry/leases.ts:1801-1900`) | source-verified |
| Renegotiation request | PASS | `negotiate_lease` (`src/farmbench/tools/registry/community.ts:1623-1707`) | source-verified |
| Renegotiation decision | PASS | `decide_rent_renegotiation` (`src/farmbench/engine/lease-engine.ts:1722-1754`; registry `src/farmbench/tools/registry/land-auctions.ts:650-665`) | source-verified |
| Authority gate | PASS | lease repricing requires owner authority (`hasLeaseBindingAuthority`, `src/farmbench/tools/registry/community.ts:1634-1647`) | source-verified |

## Trace

- Public tools: `give_lease_notice`, `negotiate_lease`, `decide_rent_renegotiation`, `get_lease_status`, `get_reputation`.
- Registration: `leasesToolEntries`, `communityToolEntries`, `landAuctionsToolEntries`.
- Handler: renegotiation request builder (`src/farmbench/tools/registry/community.ts:1648-1705`); decision handler (`src/farmbench/engine/lease-engine.ts:1722-1770`).
- Engine mutation: pending request record; rent change only on acceptance.
- Scheduler / Night caller: expiry sweep (`src/farmbench/engine/lease-engine.ts#expireRentRenegotiationsForState`, documented `lat.md/land-water.md:25`).
- Persisted state / invariants: `state.landAuctions.renegotiations`.
- Observation / alert: `lease_notice` and `lease_renewal` entries (`src/farmbench/engine/observe-alerts.ts:681-699`).
- Ledger / NAV: rent installments via obligations Night.

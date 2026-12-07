# Stage 4 — Leasing

The lease tools should distinguish fixed/flex/crop-share/grazing terms, compute engine-owned rent and shares, handle notice/renewal recurrence and Night rent, and support missed-notice recovery.

Verdict: **Partially functional** (duplicate rent-renegotiation registration F11-01; misleading `source` label F11-02).

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | `create_lease` (`src/farmbench/tools/registry/leases.ts:348`), `lease_pasture` (`:1196`), `get_lease_status` (`:1751`), `settle_crop_share` (`:1443`), `give_lease_notice` (`:1801`), `terminate_lease` (`:1868`), `request_rent_renegotiation` (`land-auctions.ts:602`). | source-verified |
| Engine-owned economics | `flexLeaseRentWithTriggerCents` (`parcel-transfers.ts:160`), `cropShareFiftyFiftyCents` (`:187`), `grazingLeaseCents` (`:228`), `createLeaseAgreement` (`lease-engine.ts:236`), `settleDueCropShare` (`:1141`). | source-verified |
| Notices | `leaseNoticeRequiredDay` (`lease-shared.ts:20`), `missedNoticeRecurrenceDay` (`:25`), `leaseRenews` (`leases.ts:21`), `leaseRenewsAutomatically` (`lease-engine.ts:678`). | source-verified |
| Night rent | `leaseRentNight` (`src/farmbench/engine/finance/obligations-night.ts`). | source-verified |
| Authority | `hasLeaseBindingAuthority` owner-only guard (`leases.ts:356-369`). | source-verified |
| **Duplicate registration** | `negotiate_lease` (`community.ts:1626`) and `request_rent_renegotiation` (`land-auctions.ts:602`) are two agent-facing entries for rent renegotiation (F11-01). | source-verified |

## Trace

- Tool/action: lease lifecycle tools.
- Engine mutation: `state.leases.agreements`, leased parcel, plantable field, rent installments.
- Scheduler/Night: `leaseRentNight` in the fixed finance Night order.
- Persisted state/invariants: lease/parcel/field ids, rent, notices, renegotiation requests (`state/land-auction-state.ts:25`).
- Observation: `get_lease_status`.
- Ledger/NAV: rent expense; leasehold liability in NAV.
- Source symbols: `parcel-transfers.ts#flexLeaseRentWithTriggerCents`, `lease-engine.ts#createLeaseAgreement`, `leases.ts#leaseNoticeRequiredDay`.
- Evidence class: source-verified.

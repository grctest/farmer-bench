# Stage 5 - Renewal and exit

Setup: seed 1, `realism_v1`, detail `individual`, opening `standard`,
horizon 365 days. Runtime not re-probed.

Tools: `get_lease_status`, `give_lease_notice`, `terminate_lease`,
`request_rent_renegotiation`, `decide_rent_renegotiation`.

## Evidence matrix

| Gate | Result | Detail | Source symbol | Evidence |
| --- | --- | --- | --- | --- |
| Notice semantics | Pass | notice day is 185; a notice on/before it ends the lease at renewal, after it the lease auto-renews | `engine/lease-shared.ts:14`; `engine/lease-engine.ts:687-689,705-724,1586-1710` | source-verified |
| Exposed | Pass | `give_lease_notice` records a year-stamped notice key (plus legacy key) and reports `timely`; it does not refuse a late notice | `tools/registry/leases.ts:1979-2044` | source-verified |
| Missed notice | Pass | a missed notice renews at the tenant's rent multiplier plus a published 5% uplift, with a notice naming `request_rent_renegotiation` | `lease-engine.ts:1610-1680`; `MISSED_NOTICE_RENT_UPLIFT_PCT = 5` (361) | source-verified |
| Renewal | Pass | renewal updates the agreement's rent, notice day and renewal day and the parcel's annual rent; the term rolls forward | `lease-engine.ts:1650-1688` | source-verified |
| Exposed | Pass | `request_rent_renegotiation` / `decide_rent_renegotiation` are public; an accepted offer updates lease and parcel rent | `tools/registry/leases.ts:683-788`; `engine/lease-engine.ts#renegotiateLeaseRent` (1940-2020) | source-verified |
| Termination stops rent | Pass | `terminate_lease` marks the agreement terminated (rent and share settlements stop) and filters its scheduled items | `tools/registry/leases.ts:2046-2080` | source-verified |
| Termination releases possession | **Fail** | the leased parcel stays in `state.land.parcels` and the materialized field stays in `state.fields`; no code removes them on termination or lease end (T-02) | `tools/registry/leases.ts:2046-2130`; `lease-engine.ts:1640-1700` | source-verified |
| Settlement advisory | Partial | prepaid-rent and improvement-compensation figures are returned with the note "no cash posts until an enabling tool settles the notice", but no such tool exists (T-03) | `tools/registry/leases.ts:2080-2130` | source-verified |
| Observable | Pass | terminated lease, notice and renewal notices are persisted; status tool reads agreements | `leases.ts:2060-2075`; `get_lease_status` (1912) | source-verified |
| Recoverable | Pass | terminating twice returns `LEASE_TERMINATED`; unknown lease returns `UNKNOWN_LEASE` | `leases.ts:2055-2070` | source-verified |

## Notes

- The notice/renewal machinery is complete and honest about missed deadlines.
- The exit is the weak point: rent stops (`terminated`) but possession does not, and the advisory settlement is uncollectable.
- Nothing was executed.

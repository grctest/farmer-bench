# Stage 1 — Orientation

Persona question: before any deadline, can the agent see structures, annual rent, installments, notice/renewal days, scheduled shares, auction windows and renegotiation requests?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass (source-verified) | `get_lease_status` registered at `tools/registry/leases.ts:1751`, phase `*` |
| Reachable | Pass (source-verified) | read-only handler, no prerequisites |
| Executed | Pass (source-verified) | handler reads persisted `state.leases.agreements` and `programsState.applications` |
| Effective | Partial | notice day read from applications prefix; no year filter (F-80-1) |
| Observable/recoverable | Pass (source-verified) | returns structure, rent, installments, notice status, upcoming rent |
| Settled/durable | N/A (read-only) | does not mutate |
| Repeatable/economical | Not verifiable | no probe |

## Trace

- **Tool/schema:** `get_lease_status` (`leases.ts:1751`) accepts optional `leaseId`/`lease_id`; returns `{ leases }`.
- **Registration/availability:** one registry entry, domain `leases`, phase `*` → available in every phase.
- **Handler:** `get_lease_status` invoke (`leases.ts:1757`).
- **Engine mutation:** none.
- **Scheduler/Night caller:** none (read-only).
- **Persisted state/invariants:** reads `LeaseAgreement[]` and notice application keys.
- **Observation/alert:** `get_observation` and `get_upcoming_obligations` are separate read paths; `leaseNoticeStatus` reports `noticeRequiredDay`, `noticeRecurrenceDay`, `noticeMissed`.
- **Ledger/NAV:** none.
- **Source symbols:** `leasesToolEntries`, `leaseNoticeStatus`, `leaseNoticeRequiredDay`, `missedNoticeRecurrenceDay`.
- **Evidence class:** source-verified.

## Notes

`get_land_auctions` is registered at `tools/registry/land-auctions.ts:123` and exposes auction windows. Renegotiation requests are visible through lease state; `request_rent_renegotiation` lives in `land-auctions.ts:602`. Orientation is technically complete; the only caveat is that `noticeFiledDay` comes from the first matching application key and inherits F-80-1's year-blindness.

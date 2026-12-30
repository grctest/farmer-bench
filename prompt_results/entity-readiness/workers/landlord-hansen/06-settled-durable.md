# Stage 6 — Observation and alerts (Settled and durable gate)

Scope: the relevant status tool and `buildObservation` must disclose `landlord-hansen`'s
standing band, distance/bearing where relevant, and the next enabling tool. A hidden
standing change is agent friction.

## Verdict

**Partially functional (source-verified).** Standing is disclosed (`observation.reputation[]`,
`get_reputation`), and lease deadlines name `give_lease_notice`/`get_lease_status`. But
neither the lease status tool nor the observation row names a landlord-specific next
enabling tool (e.g. `request_rent_renegotiation`, `get_reputation`), and the deadline
`lease:home_place_40:notice` has no consequence when it is missed (LHS-H2).

## What is disclosed

| Surface | Landlord standing | Next enabling tool | Class |
|---|---|---|---|
| `observation.reputation[]` | `counterpartyId`, `score`, `band`, defaults, violations, lastReason, lastUpdate* (`observe-views.ts:8097-8112`) | none | `source-verified` |
| `observation.deadlines` | n/a | `lease:<id>:notice` → `give_lease_notice`; `:renewal` → `get_lease_status` (`observe-alerts.ts:990-1010`) | `source-verified` |
| `get_reputation` | score, band, defaults, violations, lastReason | none | `source-verified` |
| `get_reputation(counterpartyId)` | single key | none | `source-verified` |
| `get_lease_status` | **not included** — leases carry `landlordId` only | none | `source-verified` |
| `get_nav_breakdown` | `landlordStandingCents` via the quality breakdown | n/a | `source-verified` |

## Durable state and invariants

- `state.reputation` persists across ticks (`runTick` keeps the whole state; `assertStateInvariants`
  runs the reputation hub check `assertReputation` — `invariants.ts:196`).
- `assertStandingReloadRoundTrip` (`invariants-standing-reload.ts`) pins that standing keys
  survive snapshot write/parse.
- Lease `landlordId` is bounded to a non-empty string (`invariants.ts:1634-1637`).
- Late-rent and offer markers use once-keys so a replay does not double-post.

## Alerts

- `lease_rent` late → `postUncoveredObligation` notice + `leaseRentNight` application key.
- `renewLeasesOnNoticeDay` emits `NOTICE-LEASE-RENEWAL-<leaseId>-<year>` (code
  `LEASE_RENEWAL`) on the day-185 sweep — but only when the opening lease is not skipped.
- `decide_rent_renegotiation` emits `NOTICE-RENEGOTIATION-<STATUS>-<requestId>`
  (`RENT_RENEGOTIATION_ACCEPTED` / `_REFUSED`) — unreachable while LHS-C1 is open.
- `expireRentRenegotiationsForState` closes pending requests with no notice to the agent.

## Findings

- **LHS-M3 (Medium)** — no landlord standing block / next enabling tool on lease discovery.
- **LHS-M4 (Medium)** — the observation/report exposes a stale abstract `landlord` row
  alongside `landlord-hansen`.
- **LHS-H2** — the published lease-notice deadline has no effect if no notice is filed.

## Ledger / NAV durability

`landlordStandingCents` is recomputed from persisted state on every NAV compute
(`scoring.ts:684-686`) and included in `totalCents` (`scoring.ts:760-777`) and in the positive
quality haircut (`scoring.ts:1025`). It is signed (negative standing writes NAV down).


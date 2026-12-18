# Stage 14 — Year-boundary lease continuity

**Verdict: Pass with Low caveat (LL-11, LL-13).** Lease, standing and negotiated/renegotiated rent carry across the day-365/year-index boundary without duplication or erasure, and the next season's negotiation reads persisted standing; two invariant refinements remain.

## Seven-gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `get_lease_status`, `get_reputation`, `get_negotiation_status`, `get_land_auctions`, `assertStateInvariants`. |
| Reachable | Pass | Opening state already carries the lease and lessor score; no season reset tool exists. |
| Executed | Pass | `renewLeasesOnNoticeDay` stamps `noticeYearIndex`/`renewalYearIndex` to `clock.yearIndex + 1` (`lease-engine.ts:1660-1664`); clock `advancePhase` rolls year at 365. |
| Effective | Pass | Renewed rent persists to lease and parcel; standing deltas persist; crop-share scheduled items are year-stamped and blocked if from another year (`lease-engine.ts:1190-1199`). |
| Observable and recoverable | Pass | `get_lease_status` reports notice/renewal indices and pending settlements; `LEASE_RENEWAL` notice. |
| Settled and durable | Pass | `assertStateInvariants` runs every tick incl. year boundary; once keys include crop year. |
| Repeatable and economical | Pass structurally | Next season negotiation reads `getReputationScore(state, landlordReputationKey(state))` — no reset (LL-11/LL-13 hardening only). |

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Lease carries across year boundary | `state.leases.agreements` is never cleared at year roll; renewal keeps the same `leaseId` with updated rent (`lease-engine.ts:1650-1666`) | source-verified |
| Standing carries, not reset | Only explicit `adjustReputation` writers move scores; `createReputationState` is called once at opening (`scenario.ts:811`) | source-verified |
| Crop-share obligation carries / year-guarded | stored `cropshare_<id>_yearIndex` checked against `clock.yearIndex` (`lease-engine.ts:1190-1199`) | source-verified |
| Invariant rejects second lease on same field/parcel | `assertUnique` over lease ids, active parcel ids and pasture field ids (`invariants.ts:1418-1433`) | source-verified |
| Invariant rejects vanished installments | `assertLeaseRentObligations` requires `annualRentCents === first + second` (`invariants.ts:1464-1476`) | source-verified |
| Next negotiation starts from persisted standing | `open_negotiation` relationshipScore via `landlordReputationKey` (`advanced-systems.ts:458-463`) | source-verified |
| **No lessor-seed invariant** | LL-11 | source-verified |
| **No unpaid-marker invariant** | LL-13 | source-verified |

## Complete trace

- **Public tool/action and schema:** `get_lease_status` (`leaseId`), `get_reputation`, `get_negotiation_status`, `assertStateInvariants` via `runTick`.
- **Registration/availability predicate:** status tools `'*'`; mutation tools `M/A/E`; year rollover handled by dispatcher/tick, not a tool.
- **Handler:** `renewLeasesOnNoticeDay` at day 185; `leaseRentNight` at days 1/215; `settleDueCropShare` on scheduled due day/year.
- **Engine mutation:** lease renewal (rent + year indices), parcel rent sync, standing delta, notice clearing.
- **Scheduler/Night caller:** `createFinanceSystem` → `lending-night.ts:130-131`; `runTick` → invariants.
- **Persisted state and invariants:** lease ids/parcels/fields uniqueness, installment integrity, bounded reputation, once keys keyed by year.
- **Observation/alert:** `lease_renewal` deadline, `LEASE_RENEWAL` notice, `get_lease_status`.
- **Ledger/NAV settlement:** rent year keys in once markers; NAV standing bucket persists.
- **Exact source symbols:** `renewLeasesOnNoticeDay`, `missedNoticeRecurrenceDay`, `assertStateInvariants`, `landlordReputationKey`, `getReputationScore`.

## Open findings

LL-11 (Low) — add seeded-lessor invariant. LL-13 (Low) — add passed-due-day unpaid-obligation invariant.

Runtime behavior was not re-probed; continuity conclusions are source-verified.

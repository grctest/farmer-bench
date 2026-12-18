# Stage 5 — Observable and recoverable

**Gate:** observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.

This document covers stakeholder walk-through stages 6 (observation and alerts) and 7 (failure modes and recovery).

## Evidence matrix

| Check | Evidence (exact symbol) | Class |
|---|---|---|
| Standing band is observable | `registry/community.ts#get_reputation:466-475` returns `...record` + `band: reputationBand(record.score)`; full report at `:481`; `tools/registry/observe.ts:1436` publishes `reputation: reputationReport(state)` | source-verified |
| Lease state / notice prerequisites observable | `registry/leases.ts#get_lease_status:1894-1956` projects `noticeFiledDay`, `noticeMissed`, `noticeRecurrenceDay`, `upcomingRent`, `settlements` via `leaseNoticeStatus:236-256` | source-verified |
| Notice/renewal deadlines + enabling tool | `observe-alerts.ts:783-800` pushes `lease:<id>:notice` → enabling `give_lease_notice`, and `lease:<id>:renewal` → `get_lease_status`, normalized by `validateRegisteredToolReference` (`:602-623`) | source-verified |
| Regulator standing published | `reputation.ts#regulatorStandingView:492-515` with `nextEnablingTool`; projected in `observe-views.ts:6055` | source-verified |
| **Renegotiation decision deadline is not in observation** | `observe.ts` has no `renegotiations`/`decisionDueDay` projection; `observe-alerts.ts#namedDeadlines` covers notice/renewal only. Deadline is only visible through `get_land_auctions` (`registry/land-auctions.ts:279`), whose rows carry no `enablingTool`. | source-verified |
| **Advertised enabling tool is dead** | Both request tools return `enablingTool: 'decide_rent_renegotiation'` (`land-auctions.ts:771`, `community.ts:1763`), but that tool's schema cannot carry `decision`/`answer` (LH-C1) — a hidden dead end | source-verified |
| Missing counterparty key | `reputation.ts#getCounterpartyReputation:135-147` returns `defaultCounterpartyReputation()` (score 50) when unseen; `landlordReputationKey` falls back to `COUNTERPARTY.landlord` when no lease (`:166-176`); specific `UNKNOWN_LEASE`/`UNKNOWN_LANDLORD` codes (`leases.ts:443-445`, `land-auctions.ts:701-702`) | source-verified |
| Out-of-range standing | `clampScore:528-535` clamps finite scores to 0..100 and non-finite to 50; `adjustReputation` uses it; `invariants-community.ts#assertReputation:215-217` rejects out-of-range persisted scores — no caller label can set a band | source-verified |
| Blocked transaction on low standing | For this lessor: `leaseRenewalTerms:714-717` refuses renewal below score 15 and `renegotiateLeaseRent:1038-1047` returns `BELOW_FLOOR` instead of applying a rent cut. Buyer-side `BUYER_SUSPENDED` (`buyer-standing.ts#buyerStandingBlock`) is out of scope for the named lessor. | source-verified |
| Missed lease notice | `lease-engine.ts#renewLeasesOnNoticeDay:1630-1636` applies `MISSED_NOTICE_RENT_UPLIFT_PCT` when `noticeMissed`; `leases.ts#leaseNoticeStatus:251-255` reports `noticeMissed`; `give_lease_notice` is the recovery tool but is only meaningful before day 185; after a miss the recurrence deadline is published via `missedNoticeRecurrenceDay` (`lease-shared.ts:26-31`) | source-verified |
| Caller-forged band / rent | `get_reputation` derives band from stored score; `renegotiateLeaseRent` clamps cycle and score and ignores unknown caller labels; `give_lease_notice` echoes `filedDay` as `ignoredArgs` (`leases.ts:1980`) | source-verified |
| Rejection codes specific and non-destructive | `UNKNOWN_LEASE`, `LEASE_TERMINATED`, `UNAUTHORIZED_BINDING`, `UNKNOWN_REQUEST`, `ALREADY_DECIDED`, `EXPIRED`, `LEASE_UNAVAILABLE`, `NOT_ACCEPTABLE`, `UNKNOWN_LANDLORD` all return unchanged state (`land-auctions.ts:688-705/811-816`, `lease-engine.ts:1911-1957`) | source-verified |

## Full trace

| Element | Value |
|---|---|
| Public tool / action | `get_reputation`, `get_lease_status`, `get_land_auctions`, `give_lease_notice`, `request_rent_renegotiation`/`negotiate_lease`, `decide_rent_renegotiation` (dead), observation `reputation`/`deadlines` |
| Exact schema | `get_reputation` provider props `id`,`counterparty_id`, paging keys; `get_lease_status` provider props `lease_id`,`notice_id`; decision tool props `action,verb,dry_run` |
| Registration / availability predicate | `get_reputation` phase `*` order 83; `get_lease_status` `M/A/E` order 29.6; `get_land_auctions` order 106; notice/termination owner-gated |
| Handler | `registry/community.ts:429-486`, `registry/leases.ts:1894-2021`, `registry/land-auctions.ts:273-291/681-858` |
| Engine mutation | None for reads; notice writes keyed application + notice; decision would write rent/standing (unreachable) |
| Scheduler / Night caller | Night expiry closes pending renegotiations (`lease-engine.ts#expireRentRenegotiationsForState`, called `obligations-night.ts:401`) — the only current terminal path for a pending request |
| Persisted state and invariants | `state.reputation.counterparties`, `state.landAuctions.renegotiations`, `programsState.applications`; `assertReputation` bounds scores |
| Observation / alert | Standing band and notice/renewal deadlines disclosed; renegotiation decision deadline absent (LH-L2); enabling tool advertised but dead (LH-C1) |
| Ledger / NAV settlement | N/A for reads; notices carry codes and ids; no money moves on rejection |
| Exact source symbols | `buildObservation`, `namedDeadlines`, `get_reputation`, `get_lease_status`, `leaseNoticeStatus`, `validateRegisteredToolReference`, `clampScore`, `defaultCounterpartyReputation`, `missedNoticeRecurrenceDay` |
| Evidence class | source-verified; runtime not re-probed |

## Failure-mode table

| Failure | Rejection / disclosure | Non-destructive? | Recovery | Gate |
|---|---|---|---|---|
| Missing counterparty key | `getCounterpartyReputation` neutral fallback; `UNKNOWN_LANDLORD`/`UNKNOWN_LEASE` | Yes | discover via `get_reputation`/`get_lease_status` | Pass |
| Out-of-range standing | `clampScore` + `assertReputation` | Yes | re-derive from persisted score | Pass |
| Blocked low-standing transaction | `NOT_ACCEPTABLE`/`BELOW_FLOOR`/no renewal below 15 | Yes | raise standing through paid rent / timely notice | Pass |
| Missed lease notice | `noticeMissed: true`, uplift rent, recurrence deadline | Yes (rent changes only at Night renewal) | `give_lease_notice` before deadline; `get_lease_status` after | Pass |
| Caller-forged band | band derived from score; caller label ignored | Yes | none needed | Pass |
| **Decision on a pending renegotiation** | Ajv `additionalProperties` failure at `/decision`; no specific code; request stays `pending` until Night expiry | Yes (state unchanged) | **None via public tool** — LH-C1/LH-L2 | **Fail** |

## Assessment

**Fail.** Standing, notice deadlines and most rejection paths are well disclosed and non-destructive. The gate fails because the one next-step the engine explicitly advertises (`decide_rent_renegotiation`) cannot be called, and its deadline is absent from observation; the agent's only recovery is to wait for Night expiry. Findings **LH-C1 (Critical)** and **LH-L2 (Low)**. Source-only audit: no dispatcher rejection envelope was executed.

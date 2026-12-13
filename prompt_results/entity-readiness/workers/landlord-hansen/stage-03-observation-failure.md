# Stage 03 - Observation, alerts and failure recovery (stages 6-7)

Evidence class: **source-verified**. Runtime not re-probed.
Setup: seed 42, current ruleset, standard diversified farm, 365 days.

## Stage 6 - Observation and alerts

**Verdict: fully functional.**

- `get_lease_status` publishes the agreement, installments, notice/renewal days
  and next rent due (`registry/leases.ts:1912-1975`).
- `namedDeadlines` publishes the lease notice and renewal deadlines with
  `give_lease_notice` / `get_lease_status` as enabling tools
  (`engine/observe-alerts.ts:704-720`); rent items are named
  (`:742-748`).
- `get_reputation('landlord')` resolves the named lessor and returns score and
  band (`registry/community.ts:417-475`); the observation carries the landlord
  standing NAV bucket.
- Pending renegotiations are visible through `get_land_auctions`
  (`registry/land-auctions.ts:132-300`) with their decision deadline.

## Stage 7 - Failure modes and recovery

**Verdict: fully functional.**

| Named failure | Behaviour | Guard |
|---|---|---|
| Missing counterparty key | `landlordReputationKey` falls back to `landlord` only when no active lease exists; `getCounterpartyReputation` returns a neutral default | Non-destructive |
| Out-of-range standing | `adjustReputation` clamps 0..100 (`engine/reputation.ts:237-251`) | Safe |
| Blocked sale on low standing | Leases are not sale outlets; no such block | N/A |
| Missed lease notice | `leaseNoticeStatus` reports the missed/timely window; the renewal pass prices timeliness (`engine/lease-engine.ts:1626-1645`) | Observable, recoverable next season |
| Caller-forged band | No tool accepts a band; reads come from the reputation graph | Safe |
| Self-decided renegotiation | Request and decision are both agent tools (LH-H1) | **Unsafe: rent + standing gain** |

Recovery: a refused renegotiation keeps rent and docks 2 standing; a new
request is allowed; `give_lease_notice` and `terminate_lease` exit the
relationship; `reopen_negotiation` recovers a lapsed negotiation.

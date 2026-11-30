# Stage 5 — Reputation consequences

## Claim under audit

Is the right reputation key recorded for the named lessor and does a later interaction read the updated standing?

## Evidence matrix

| Artifact / symbol | Evidence class | Observation |
|---|---|---|
| `reputation.ts#landlordReputationKey` | source-verified | used by lease-engine, community, land-auctions, scoring |
| `lease-engine.ts:1230` | source-verified | `adjustReputation(next, standingKey, delta, 'lease standing')` |
| `community.ts:1468`, `land-auctions.ts:630` | source-verified | named key on rent renegotiation / auction |
| `clawback` notice (`lease-engine.ts:1348-1355`) | source-verified | lessor id in text only, no reputation write (LH-02) |

## End-to-end trace

| Gate | Public tool/action + schema | Registration & availability | Handler → engine mutation | Scheduler/Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV / standing | Exact source symbol | Evidence class |
|---|---|---|---|---|---|---|---|---|---|
| Effective | `renegotiate_lease` | named key | keyed reputation write | Night expiry | record persisted | terms | NAV priced | `lease-engine.ts:1230` | source-verified |
| Gap | conservation breach | notice only | no named-lessor reputation delta | Night clawback | — | `LEASE_CLARITY_BREACH` | cash-only clawback | `lease-engine.ts:1315-1355` | source-verified (gap) |

## Verdict

**Mostly functional.** Lease/reputation keys are correct; the clawback has no named-lessor standing consequence (**LH-02**). Runtime not re-probed.

## Regression scenarios

Positive: a lease standing event moves the named key and later reads price from it. Negative: a zero-cash breach must leave a payable obligation after LH-02.

## Audit frame

Seed `b041-reaudit`, standard ruleset, day-1 morning opening, 365-day horizon. Evidence source-verified; runtime not re-probed.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **partially functional** in current source; current symbol(s) verified: `FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `MAX_SPEND_AUTHORITY_CENTS`. Open finding(s) carried here: `LH-02`. No runtime provider or full suite was run.

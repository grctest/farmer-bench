# Entity readiness audit - `agronomist` (Crop consultant)

Audit of the one hireable specialist `agronomist` and the systems its advice
depends on. Source-first, read-only, no tests or runtime probe executed.

## Overall verdict

**Partially functional.**

- **Technical support:** the consultation plumbing (identity, booking, brief
  gate, topic scope, 24/6 budget, 3-day reply lane, fee posting, retention,
  cancellation, observation alerts, invariants) is present and coherent in
  current source. The specialist's *content* is not: the reply is not grounded
  in farm state, the advertised `treat`/`change_plan` outcomes are unreachable
  for a crop consult, and the only live consequence is a spray hold the agent
  can clear for free.
- **Economic viability:** not established and structurally negative for the
  specialist. A 15,000c consult has no positive causal channel into any
  production, quality, risk or price variable; it can only cost 15,000c (up to
  90,000c/year at the 6-consult cap) and possibly delay a spray. The distinct
  `crop_consultant` information source is a separate paid surface whose price
  signal is capped at ±1% at sale, so its expected value is also unproven.

## Fixed context reasoned about

| Knob | Value |
| --- | --- |
| Seed | `agronomist-audit-2026` (reasoning seed; no draws executed) |
| Ruleset | `realism_v1` (`src/farmbench/engine/run-config.ts#resolveRunConfig`) |
| Opening scenario | `buildStartingState(loadCatalogBundle())`: 10,000,000c cash, 5,000,000c operating line, no crop stand on day 1, two opening zones per field |
| Horizon | 365 days, `yearIndex` 0, 1,460 ticks, four phases/day (March 1 to end February) |
| Runtime probe | none authorized, none performed; runtime behaviour **not re-probed** |

## Evidence legend

- **SV** - source-verified: read in current source.
- **CA** - committed-artifact: tests/docs/reports committed in the tree; dated
  evidence, not proof of today's runtime.
- **RP** - runtime-probed: none in this audit.
- **H** - historical: prior report or migration context, never used for status.

## Index

| File | Section-3 stage |
| --- | --- |
| [01-identity-discovery.md](01-identity-discovery.md) | 1. Identity, service ID, discovery |
| [02-records-vs-does.md](02-records-vs-does.md) | 2. What it does vs what it only records |
| [03-timing-lag-scouting.md](03-timing-lag-scouting.md) | 3. Best/worst time, lag windows, scouting |
| [04-booking-lead-time-capacity.md](04-booking-lead-time-capacity.md) | 4. Booking, lead time, capacity |
| [05-pricing-rate-curves-reputation.md](05-pricing-rate-curves-reputation.md) | 5. Pricing, rate curves, reputation |
| [06-quality-service-enabling-gates.md](06-quality-service-enabling-gates.md) | 6. Quality of service and enabling gates |
| [07-cancellation-penalties-failure-modes.md](07-cancellation-penalties-failure-modes.md) | 7. Cancellation, penalties, failure modes |
| [08-interaction-fields-crops-machines-staff.md](08-interaction-fields-crops-machines-staff.md) | 8. Interaction with fields, crops, machines, staff |
| [09-settlement-ledger-nav.md](09-settlement-ledger-nav.md) | 9. Settlement, ledger, NAV |
| [10-standing-reputation.md](10-standing-reputation.md) | 10. Standing and reputation |
| [11-observation-next-enabling-tool.md](11-observation-next-enabling-tool.md) | 11. Observation and next enabling tool |
| [12-information-source-duality.md](12-information-source-duality.md) | 12. Information-source duality and commercial bias |
| [13-profit-invariants-repeatability.md](13-profit-invariants-repeatability.md) | 13. Profit, invariants, repeatability |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings with fixes and regressions |
| [verification.md](verification.md) | What was verified, what was not, and how |

## Finding counts

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 2 |
| Medium | 4 |
| Low | 9 |

Top findings:

1. **AGR-AUD-01 (High)** - the paid reply is not grounded in farm state; a
   consult booked with no crop returns the same suggestion distribution as one
   booked over a real outbreak, and `accuracy` is never measured against
   anything.
2. **AGR-AUD-02 (High)** - the specialist has no positive causal channel:
   `treat`/`change_plan` are rewritten to `seek_second_opinion` for every crop
   consult, so booking can only cost the fee or impose a hold.
3. **AGR-AUD-05 (Medium)** - the 3-day lag is stamped as the arrival day, but
   the reply is only created in that day's Night pass, so the first readable
   day is arrival + 1 while the alert says the arrival day.

## Constraints honoured

Read-only audit: no source, test, catalog, configuration or `lat.md/` file was
modified; no test or check chain was run; no live model provider was called; no
dispatcher probe was executed. Only this target folder was written.

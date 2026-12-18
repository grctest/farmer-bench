# Neighbour creek entity audit (`neighbour-creek`, Cedar Creek water body)

Persona adopted: an AI agent playing a 365-day season whose one stakeholder is
`neighbour-creek` — Cedar Creek, a `water_body` neighbour 0.4 km south with
`water_body: true`. Seed `scenario-nuisance-complaint` (catalog-committed
`nuisance-complaint-year`, driver `nuisance_complaint`); ruleset/config
`standard`; opening scenario `default home-place farm` with the shipped
neighbour catalog; horizon 365 days / 4 phases / 1,460 ticks. Runtime behavior
was **not re-probed** (no operator authorization for a fixed-seed dispatcher
probe; no live model, no tests). All findings are **source-verified** against
the current tree; committed artifacts and prior reports are treated as
historical leads only.

## Overall verdict

**Partially functional.**

- **Technical support:** partially functional. The creek is a real catalog id
  with persisted, bounded, invariant-checked standing; it is discoverable
  through public read tools; the agent can change its standing through
  `file_complaint` (and spray/runoff/event night paths); the change is mirrored
  into the reputation graph, priced into NAV, observed, and survives tick and
  snapshot reload. However, the advertised neighbour "price/terms" channel has
  no outlet for a water body (`TRADE_COUNTERPARTY_KINDS` and
  `DONATION_COUNTERPARTY_KINDS` exclude `water_body`), and the creek-specific
  30 m water setback is an advisory readout on `get_drift_risk`, not an
  enforced spray/manure gate.
- **Economic result:** the only settled consequence of creek standing is the NAV
  conduct line `(standing − 50) × 400` cents per neighbour in
  `scoring.ts#environmentalQualityBreakdown` — a magnitude-1 `file_complaint`
  debits 12 standing points (≈ −4,800 cents NAV). There is no cash trade with
  the creek. One seed does not establish entity profitability; the effect is a
  bounded, source-derived book adjustment, not measured season economics.

## Documents

| Stage | Document | Result |
|---|---|---|
| 1 Exposed | [01-exposed.md](01-exposed.md) | Pass |
| 2 Reachable | [02-reachable.md](02-reachable.md) | Pass |
| 3 Executed | [03-executed.md](03-executed.md) | Pass |
| 4 Effective | [04-effective.md](04-effective.md) | Partial |
| 5 Observable and recoverable | [05-observable-recoverable.md](05-observable-recoverable.md) | Partial |
| 6 Settled and durable | [06-settled-durable.md](06-settled-durable.md) | Pass |
| 7 Repeatable and economical | [07-repeatable-economical.md](07-repeatable-economical.md) | Partial (runtime not re-probed) |

Findings and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).
Method, evidence classes and resolved-since-prior-audit: [verification.md](verification.md).

### Severity summary

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 0 | — |
| Medium | 4 | NCR-A1, NCR-A2, NCR-A3, NCR-A4 |
| Low | 1 | NCR-A5 |

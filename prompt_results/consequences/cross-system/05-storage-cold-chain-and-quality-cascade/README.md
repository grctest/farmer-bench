# Storage, cold chain and quality cascade — consequence audit

Theme: one persisted lot truth travels from intake through temperature, moisture, contamination, and pest exposure into regrade, refusal, distressed sale, and disposal across milk, eggs, grain, forage, fruit, flowers, and fish.

## Overall verdict

**Partially functional** — grain, dairy, egg, forage, produce, flower, and honey cascades are source-verified from intake writers through nightly degradation to buyer gates; fish health-grade outlet coverage and honey smoke-taint wording are bounded gaps.

- Technical support: **Partially functional** — intake triggers, lot stamping, nightly progression, cross-outlet spread, persistence, alerts, priced recovery, refusal, settlement, and repeatability are wired for the documented products; two product seams have helper-only or wording gaps.
- Economic results: **Partially functional** — drying/energy bills, grade discounts, distressed pricing, and NAV post once via lot removal and ledger; laundering via relabel, split, alternate buyer, bushel-routing, donation, feed, insurance, or collateral fails closed at verified gates except the bounded fish seam.

## Run identity

- Seeds 1, 2, 3 (source-only; no runtime probe).
- Ruleset standard; observability full; perturbation baseline; difficulty standard; stance pragmatist; horizon 365 days (730-day continuation for long storage; realism_v1 where zone moisture matters — asserted source-only).
- Runtime probe: **none** — runtime NOT re-probed. No tests, lint, typecheck, lat check, full checks, or providers run.
- Evidence classes: source-verified, committed-artifact, historical. No runtime-probed claims.

## Gate verdicts

| Gate | Verdict | File |
|---|---|---|
| 01 Triggerable and reachable | Partially functional | [gate-01](gate-01-triggerable-and-reachable.md) |
| 02 Immediate and stateful | Fully functional | [gate-02](gate-02-immediate-and-stateful.md) |
| 03 Progressive and bounded | Fully functional | [gate-03](gate-03-progressive-and-bounded.md) |
| 04 Propagating | Partially functional | [gate-04](gate-04-propagating.md) |
| 05 Persistent | Partially functional | [gate-05](gate-05-persistent.md) |
| 06 Observable and actionable | Partially functional | [gate-06](gate-06-observable-and-actionable.md) |
| 07 Recoverable at real cost | Partially functional | [gate-07](gate-07-recoverable-at-real-cost.md) |
| 08 Valued and refused correctly | Partially functional | [gate-08](gate-08-valued-and-refused-correctly.md) |
| 09 Settled and durable | Fully functional | [gate-09](gate-09-settled-and-durable.md) |
| 10 Repeatable and economical | Partially functional | [gate-10](gate-10-repeatable-and-economical.md) |

## Links

- [causal-chain-matrix.md](causal-chain-matrix.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Coverage caveats

- Source-only; dispatcher success paths are not claimed.
- Fish health-grade buyer coverage and honey smoke-taint vs hold wording are recorded as gaps, not successes.
- Wet clock, DON risk, grade, hold, and shrink follow splits and day 365 via persisted lot fields; advisory projections never mutate lots.

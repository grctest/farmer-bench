# Insurance adjuster claim relationship entity audit (`insurance_adjuster`)

Audit label: seed `farmbench-audit-insurance-adjuster-01` · ruleset `standard` · opening scenario `default home-place farm` · horizon 365 days. **Source-only audit** — no dispatcher, test harness, or live provider was run, so the seed is an audit label, not runtime evidence. Runtime behavior was not re-probed (no operator authorization for a fixed-seed probe); see [verification.md](verification.md).

## Overall verdict

- **Overall: Partially functional.**
- **Technical support: Partially functional.** Enrollment/renewal, the 72-hour notice gate, prevented-planting filing, and once-only year-end indemnity/premium posting are source-verified and live. Two material gaps remain: crop indemnity prices actual yield across *all* planted acres of the crop (insured or not), and the advertised appeal path cannot be exercised in a run because the authoritative denial is only written on the terminal day-365 Night tick.
- **Economic: Not verifiable from source.** Premium and indemnity are engine-derived, integer-cent and post once, but no fixed-seed 365-day run was performed, so neither entity profitability nor the denied-and-appealed recovery path is established. Reference profitability is not used as a proxy.

## Findings by severity

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 2 | INS-A1, INS-A2 |
| Medium | 1 | INS-A3 |
| Low | 4 | INS-A4, INS-A5, INS-A6, INS-A7 |

See [findings-and-fixes.md](findings-and-fixes.md) for exact file/symbol fixes and positive/negative regressions.

## Documents — one per section-3 gate stage

| Stage | Document | Result |
|---|---|---|
| 1 Exposed | [01-exposed.md](01-exposed.md) | Pass (1 Low drift) |
| 2 Reachable | [02-reachable.md](02-reachable.md) | Pass |
| 3 Executed | [03-executed.md](03-executed.md) | Partially functional (INS-A2 gap) |
| 4 Effective | [04-effective.md](04-effective.md) | Partially functional (INS-A1) |
| 5 Observable and recoverable | [05-observable-recoverable.md](05-observable-recoverable.md) | Partially functional (INS-A2, INS-A4, INS-A6) |
| 6 Settled and durable | [06-settled-durable.md](06-settled-durable.md) | Pass |
| 7 Repeatable and economical | [07-repeatable-economical.md](07-repeatable-economical.md) | Not verifiable |

## Coverage of the 13 section-3 numbered stages

Every numbered stage is walked in the gate documents above; this table is the index.

| # | Numbered stage | Analysed in |
|---|---|---|
| 1 | Identity, service ID and discovery | [01-exposed.md](01-exposed.md) |
| 2 | What it actually does vs what it only records | [03-executed.md](03-executed.md) |
| 3 | Best time to engage (72h, deadlines) | [02-reachable.md](02-reachable.md), [05-observable-recoverable.md](05-observable-recoverable.md) |
| 4 | Worst time / deadline consequence codes | [05-observable-recoverable.md](05-observable-recoverable.md) |
| 5 | Booking, lead time and capacity | [02-reachable.md](02-reachable.md) |
| 6 | Pricing and reputation | [04-effective.md](04-effective.md) |
| 7 | Service quality and gates (four outcomes, event IDs) | [03-executed.md](03-executed.md), [05-observable-recoverable.md](05-observable-recoverable.md) |
| 8 | Cancellation, penalties and failure modes | [05-observable-recoverable.md](05-observable-recoverable.md) |
| 9 | Interaction with fields, herds, machines, staff | [02-reachable.md](02-reachable.md) |
| 10 | Settlement, ledger and NAV | [06-settled-durable.md](06-settled-durable.md) |
| 11 | Standing and reputation | [04-effective.md](04-effective.md) |
| 12 | Profit and repeatability | [07-repeatable-economical.md](07-repeatable-economical.md) |
| 13 | Invariants, guard paths, 365-day durability | [06-settled-durable.md](06-settled-durable.md), [07-repeatable-economical.md](07-repeatable-economical.md) |

## Evidence classes used

`source-verified` = derived by direct reads of current source/docs; `committed-artifact` = a checked-in file used as dated evidence; `runtime-probed` = a dispatcher run (none performed); `historical` = prior report used only as a lead. Unqualified claims in the stage documents are `source-verified`.

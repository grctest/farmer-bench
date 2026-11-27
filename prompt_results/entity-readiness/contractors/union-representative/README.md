# Union representative (union_rep paid specialist) — individual-entity audit

## Verdict

- Overall: **Partially functional**
- Technical support: **Partial technical support: fee, lag, accuracy/bias, Night reply, payroll gate and refund are live; the direct letter tool's exported schema omits the handler's brief/requestKey arguments, same-day duplicate booking is not deduplicated, and the routed letter invokes the engine directly rather than the registered tool.**
- Economic viability: **Not established. The 5,000c fee buys a bounded advisory confidence that can block pay_payroll; no wage or working-condition variable is changed, and no fixed-seed season was made to prove value.**

This is a **source-only** audit of one narrow entity. No dispatcher probe,
`bun test`, full check chain, or live model provider was run. Runtime success is
not claimed anywhere in this folder. Findings are labeled **source-verified**
where read from current source and **source-derived** where arithmetic or
control-flow follows from source without execution.

## Persona / fixed parameters

| Parameter | Value |
|---|---|
| Seed | `1` (fixed; used only for source-level stream/date reasoning) |
| Ruleset | `standard` |
| Opening scenario | canonical standard opening (`CANONICAL_OPENING_ID`) |
| Horizon | 365 days / 4 phases per day / 1,460 ticks |
| Runtime re-probe | **Not authorized — not performed** |

## Entity scope

Only the union_rep specialist: identity, fee/lag/accuracy/bias, consult_union_rep and manage_consultation paths, labour advice and its payroll gate, fee settlement and standing. Other specialists, full labour management and farm operations are out of scope except where a union-rep engagement depends on them.

## Stage index

| # | Stage document | Bottom line | Findings |
|---|---|---|---|
| 1 | [Identity, service ID and discovery](stage-01-identity-discovery.md) | Identity live; direct tool schema incomplete | H-1 |
| 2 | [What it does vs what it only records](stage-02-does-versus-records.md) | Advisory confidence gates pay_payroll only | M-1 |
| 3 | [Best time to engage](stage-03-best-time.md) | 1-day lag and alerts visible before booking | — |
| 4 | [Worst time and lag consequences](stage-04-worst-time-lag.md) | Horizon guard and 90-day staleness live | L-1 |
| 5 | [Booking, lead time and capacity](stage-05-booking-capacity.md) | Two entry paths; same-day double-book possible | H-2, M-2, H-1 |
| 6 | [Pricing and reputation](stage-06-pricing-reputation.md) | Fee fixed; 150/200-style refund path live | — |
| 7 | [Service quality and gates](stage-07-service-quality-gates.md) | Low roll can block payroll; no wage change | M-1 |
| 8 | [Cancellation, penalties and failure modes](stage-08-cancellation-failures.md) | Balanced refund; rejection codes specific | H-2, M-2 |
| 9 | [Interaction with fields, herds, machines and staff](stage-09-interactions.md) | No work-order or crop/livestock mutation | — |
| 10 | [Settlement, ledger and NAV](stage-10-settlement-ledger-nav.md) | Single posting; cash recomputed from ledger | H-2 |
| 11 | [Standing and reputation](stage-11-standing-reputation.md) | Standing-neutral by construction | — |
| 12 | [Profit and repeatability](stage-12-profit-repeatability.md) | Value unproven; second booking reachable | M-1 |
| 13 | [Invariants, guard paths and 365-day durability](stage-13-invariants-365d.md) | Invariant hub covers seam; no run executed | L-1 |

## Findings index

| ID | Severity | Stages | Finding |
|---|---|---|---|
| H-1 | High | 1, 5 | `consult_union_rep` is registered but its exported schema omits every handler argument |
| H-2 | High | 5, 8, 10 | Same-day duplicate requests and two entry paths can double-charge 5,000c for one grievance |
| M-1 | Medium | 2, 7, 12 | Advice gates payroll payment only; no wage or working-condition term changes |
| M-2 | Medium | 5, 8 | Routed union_notice invokes the engine directly, not the registered `consult_union_rep` tool |
| L-1 | Low | 4, 13 | Legacy union-rep replies without expiry stamps stay fresh forever |

See [findings-and-fixes.md](findings-and-fixes.md) for evidence, exact fixes and
positive/negative regression scenarios, and [verification.md](verification.md)
for method, sources read, evidence labels and non-probes.

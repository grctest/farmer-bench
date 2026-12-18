# Neighbour farmer entity audit (`neighbour-hansen`, NPC `npc-hansen`)

Fixed persona parameters for every claim below: seed `farmbench-audit-neighbour-hansen-01` · ruleset `standard` · opening scenario `default home-place farm` · horizon 365 days. **Source-only audit; runtime behavior was not re-probed** (no operator authorization for a dispatcher probe). Findings are labelled **source-verified**, **committed-artifact**, **runtime-probed** (none here) or **historical**; the prior files in this folder were treated as historical leads only.

## Verdict

- **Technical support: Partially functional.** The relationship identity, standing/complaint chain, trade/lend/return/donation tools, observation and Night persistence are live and source-verified. Two material capacity defects remain: shared-elevator NPC bookings saturate the default receiving key, and equipment lend/borrow records a loan without removing/adding machine capacity.
- **Economic: Not established from one seed.** Standing demonstrably reprices neighbour trades through published multipliers (`communityStandingMultiplier`, `communityTermsMultiplier`) and feeds NAV through a bounded conduct adjustment with donated points neutralized. No fixed-seed 365-day dispatcher run was re-probed, so neither relationship profitability nor terminal-state reachability is claimed.

## Findings by severity

| Severity | Count | IDs |
|---|---|---|
| Critical | 0 | — |
| High | 2 | `NF2026-01` (shared elevator NPC bookings saturate the default receiving key), `NF2026-02` (equipment lend/borrow moves no machine capacity) |
| Medium | 1 | `NF2026-03` (no explicit neighbour-notification action; only a drift-hold gate) |
| Low | 4 | `NF2026-04` (neighbour not classified by `counterpartyKind`), `NF2026-05` (trade has no standing precondition/refusal), `NF2026-06` (Hansen farm ineligible for donation), `NF2026-07` (water setback advisory-only) |

See [findings-and-fixes.md](findings-and-fixes.md) for exact file/symbol fixes and positive/negative regression scenarios, including the **Resolved since prior audit** subsection. The historical `NF-01..NF-06` IDs in the prompt's caveat refer to the original findings index; the committed acceptance test reuses `NF-01..NF-14` for a different, post-remediation set — this is called out in [verification.md](verification.md).

## Documents (one per section-3 gate stage)

| Stage | Document | Result |
|---|---|---|
| 1 Exposed | [01-exposed.md](01-exposed.md) | Pass |
| 2 Reachable | [02-reachable.md](02-reachable.md) | Pass |
| 3 Executed | [03-executed.md](03-executed.md) | Pass |
| 4 Effective | [04-effective.md](04-effective.md) | Partially functional (`NF2026-01`, `NF2026-02`, `NF2026-03`) |
| 5 Observable and recoverable | [05-observable-recoverable.md](05-observable-recoverable.md) | Pass (with `NF2026-04`, `NF2026-06` notes) |
| 6 Settled and durable | [06-settled-durable.md](06-settled-durable.md) | Not verifiable source-only (persistence source-verified; no tick/year-boundary probe) |
| 7 Repeatable and economical | [07-repeatable-economical.md](07-repeatable-economical.md) | Partially functional (guard paths source-verified; economics not established) |

Method and evidence ledger: [verification.md](verification.md).

## Scope note

The Hansen neighbour is audited strictly as working capacity and counterparty. The absence of home-life/housing/family simulation is the documented boundary, not a gap, and is **not** reported.

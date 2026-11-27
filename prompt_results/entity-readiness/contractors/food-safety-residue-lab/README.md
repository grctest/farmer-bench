# Food-safety residue lab — individual-entity audit

## Verdict

- Overall: **Partially functional**
- Technical support: **The service is agent-invocable (`run_residue_test`, `cancel_residue_test`, `clear_honey_residue`), fee/lineage/withdrawal are state-derived, and sale-side residue gates block lots. Gaps: the agent test refuses active withdrawal — the only condition that makes a positive antibiotic screen reachable — and its persisted outcome zeroes the 30,000c fine; the fine posts only on the buyer-side sale path.**
- Economic viability: **Not established. The 1,500c fee and 30,000c fine are source-verified, but no fixed-seed season measured the value of a passing screen versus gate risk.**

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

Only the residue lab: test requirement/outcome, fee and fine, withdrawal clocks, antibiotic screen, traceability/lot lineage, apiary sale block and settlement. Full veterinary treatment and herd management are out of scope except where a test depends on them.

## Stage index

| # | Stage document | Bottom line | Findings |
|---|---|---|---|
| 1 | [Identity, service ID and discovery](stage-1-identity-discovery.md) | Engine helpers are not tools; actual tools are run/cancel/clear | L-1 |
| 2 | [What it does vs what it only records](stage-2-effect-vs-record.md) | Test result gates sale through lotConsumptionBlock | H-1 |
| 3 | [Best time to engage](stage-3-best-time.md) | Withdrawal clock visible; early test refused | — |
| 4 | [Worst time and failure consequences](stage-4-worst-time.md) | Active withdrawal blocks lab test; buyer test can fine | H-1 |
| 5 | [Booking, lead time and capacity](stage-5-booking-capacity.md) | Idempotent by lot; no lab capacity gate | — |
| 6 | [Pricing and reputation](stage-6-pricing-reputation.md) | Fee/fine rule-owned; buyer standing drops on rejection | — |
| 7 | [Service quality and gates](stage-7-quality-gates.md) | Outcome reads treatment/lineage; honey block live | — |
| 8 | [Cancellation, penalties and failure modes](stage-8-cancellation-failure.md) | Re-sample/cancel non-destructive; specific codes | L-3 |
| 9 | [Interaction with fields, herds, machines and staff](stage-9-interactions.md) | No work-order binding; lot gates shared at sale | — |
| 10 | [Settlement, ledger and NAV](stage-10-settlement-nav.md) | Fee at test, fine at sale; cash from ledger | H-1 |
| 11 | [Standing and reputation](stage-11-standing-reputation.md) | Buyer standing -10 on rejection | — |
| 12 | [Profit and repeatability](stage-12-profit-repeatability.md) | Value unproven; second test respects lineage | — |
| 13 | [Invariants, guard paths and 365-day durability](stage-13-invariants-365d.md) | Invariants guard residue state; no run executed | — |

## Findings index

| ID | Severity | Stages | Finding |
|---|---|---|---|
| H-1 | High | 2, 4, 10 | Agent-invocable residue test cannot produce a positive antibiotic screen and zeroes the published fine |
| L-1 | Low | 1 | Prompt cites `residueTestRequired`/`residueTestOutcome` as exposed tools; they are engine helpers |
| L-3 | Low | 8 | cancel_residue_test cannot cancel a pending test because tests are synchronous |

See [findings-and-fixes.md](findings-and-fixes.md) for evidence, exact fixes and
positive/negative regression scenarios, and [verification.md](verification.md)
for method, sources read, evidence labels and non-probes.

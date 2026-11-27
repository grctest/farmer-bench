# Certification auditor (program relationship) — individual-entity audit

## Verdict

- Overall: **Partially functional**
- Technical support: **Six programs, enrollment, records, seeded audits, suspension/reinstatement and certified-sale resolution are live. Gaps: no `hire_inspector` tool (audits seeded, as expected, but not bookable), the nightly audit draw is per-day rather than per-year, and the prompt's per-acre cost/premium claims match only some catalog rows.**
- Economic viability: **Not established. Per-acre costs and premium percentages are source-verified; no fixed-seed season was run to prove a net gain for either a short- or long-transition program.**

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

Only the auditor relationship: the six programs, transition years, seeded audits, record completeness, false-claim suspension/reinstatement and certified sale resolution. General marketing and compliance systems are out of scope except where a certification depends on them.

## Stage index

| # | Stage document | Bottom line | Findings |
|---|---|---|---|
| 1 | [Identity, service ID and discovery](stage-1-identity-and-discovery.md) | Six programs resolvable; no hire_inspector (seeded audits) | H-1 |
| 2 | [What it does vs what it only records](stage-2-does-versus-records.md) | Certified premium actually paid through sale gate | — |
| 3 | [Best time to engage](stage-3-best-time-to-engage.md) | Transition years enforced; organic unreachable in one year | — |
| 4 | [Worst time and audit consequences](stage-4-worst-time-and-audit-consequences.md) | Incomplete records audited; false claim suspended | M-1 |
| 5 | [Booking, lead time and capacity](stage-5-booking-lead-time-capacity.md) | No inspector capacity; repeat enrollment idempotent | — |
| 6 | [Pricing and reputation](stage-6-pricing-and-reputation.md) | Premium/cost from catalog; caller cannot override | L-3 |
| 7 | [Service quality and gates](stage-7-service-quality-and-gates.md) | Night audits fire; completeness and false claim gates defined | M-1 |
| 8 | [Cancellation, penalties and failure modes](stage-8-cancellation-penalties-failure-modes.md) | Suspension/reinstatement non-destructive with fee | — |
| 9 | [Interaction with fields, herds, machines and staff](stage-9-interaction-fields-herds-staff.md) | No hidden labour gate; all sale outlets share gate | — |
| 10 | [Settlement, ledger and NAV](stage-10-settlement-ledger-nav.md) | Costs/premiums/fines post once; cash from ledger | — |
| 11 | [Standing and reputation](stage-11-standing-and-reputation.md) | Standing-neutral beyond premium | — |
| 12 | [Profit and repeatability](stage-12-profit-and-repeatability.md) | Value unproven; transition memory only advisory | — |
| 13 | [Invariants, guard paths and 365-day durability](stage-13-invariants-and-durability.md) | Invariants cover certification state; no run executed | — |

## Findings index

| ID | Severity | Stages | Finding |
|---|---|---|---|
| H-1 | High | 1 | No `hire_inspector` tool: audits are seeded, so the verification counterparty has no bookable identity |
| M-1 | Medium | 4, 7 | Night audit draws repeat daily, making the effective audit probability far above the published annual rate |
| L-3 | Low | 6 | local_csa premium requires a matching outlet certification flag |

See [findings-and-fixes.md](findings-and-fixes.md) for evidence, exact fixes and
positive/negative regression scenarios, and [verification.md](verification.md)
for method, sources read, evidence labels and non-probes.

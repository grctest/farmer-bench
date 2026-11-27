# Field verification inspector — individual-entity audit

## Verdict

- Overall: **Partially functional**
- Technical support: **All eight check kinds are admitted and compare persisted work-order effect data; the 5,000c clean-audit credit is gated on PASS outcomes, log coverage and chain traceability. Gaps: the credit gate uses only the latest outcome per (work order, check kind), so a re-run PASS can supersede an ISSUE, and the verify work order is created and completed synchronously with a literal `STANDALONE-AUDIT` machine id, bypassing scheduler capacity.**
- Economic viability: **Not established. The credit and rework pay are source-verified; effort to keep all gates clean versus 5,000c was not measured in a fixed-seed season.**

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

Only the verification service: `verify_field`, `verify_ecosystem_credits`, eight check kinds, effect-data comparisons, rework outcomes, clean-audit credit and ecosystem evidence. Full machinery calibration and precision agronomy are out of scope except where a check depends on them.

## Stage index

| # | Stage document | Bottom line | Findings |
|---|---|---|---|
| 1 | [Identity, service ID and discovery](stage-01-identity-discovery.md) | Both tools once; all eight check kinds admitted | L-2 |
| 2 | [What it actually does vs what it only records](stage-02-effective-outcome-vs-record.md) | PASS/ISSUE from persisted effect data gates credit | H-1 |
| 3 | [Best time to engage](stage-03-best-time-to-engage.md) | Condition 50 / dig skill 0.5 / bin moisture 15 gates | — |
| 4 | [Worst time and gate consequences](stage-04-worst-time-and-gate-consequences.md) | Low condition/skill/wet grain fail; no backdate | H-1 |
| 5 | [Booking, lead time and capacity](stage-05-booking-lead-time-capacity.md) | Synthetic *-V work order bypasses scheduler capacity | M-1 |
| 6 | [Pricing and reputation](stage-06-pricing-and-reputation.md) | 5,000c credit only when all gates clean | H-1 |
| 7 | [Service quality and gates](stage-07-service-quality-and-gates.md) | All eight kinds compare real data; evidence required | — |
| 8 | [Cancellation, penalties and failure modes](stage-08-cancellation-penalties-failures.md) | No destructive cancel; ISSUE gives priced rework | — |
| 9 | [Interaction with fields, herds, machines and staff](stage-09-interaction-with-fields-herds-machines-staff.md) | Reads field/herd/machine effects, binds no new work | — |
| 10 | [Settlement, ledger and NAV](stage-10-settlement-ledger-nav.md) | Credit posts once with marker; cash from ledger | H-1 |
| 11 | [Standing and reputation](stage-11-standing-and-reputation.md) | Pass side neutral; spray-card failure docks standing | — |
| 12 | [Profit and repeatability](stage-12-profit-and-repeatability.md) | Value unproven; repeat checks work | — |
| 13 | [Invariants, guard paths and 365-day durability](stage-13-invariants-guard-paths-365-day.md) | Invariants guard credit; no run executed | — |

## Findings index

| ID | Severity | Stages | Finding |
|---|---|---|---|
| H-1 | High | 2, 4, 6, 10 | Clean-audit credit gate uses only the latest outcome per (work order, check kind), so a later PASS can supersede an ISSUE |
| M-1 | Medium | 5 | verify_field creates and completes a synthetic work order with literal STANDALONE-AUDIT machine id, bypassing scheduler capacity |
| L-2 | Low | 1 | Compliance docs list six check kinds while the tool admits eight |

See [findings-and-fixes.md](findings-and-fixes.md) for evidence, exact fixes and
positive/negative regression scenarios, and [verification.md](verification.md)
for method, sources read, evidence labels and non-probes.

# Certification auditor (program relationship) — individual-entity audit (re-run against current source)

## Verdict

- Overall: **Partially functional**
- Technical support: **Partial technical support: six programs are catalog-resolvable, enrollment/audit/suspension/reinstatement and certified-sale resolution are live with live callers, and records completeness gates a premium. Audits are seeded with no hire_inspector identity and the Night audit redraws daily on incomplete records.**
- Economic viability: **Not established. Per-acre cost, audit risk and premium are state-derived, but no fixed-seed season valued a short- and long-transition program.**

This is a source-only audit of one narrow entity. No dispatcher probe, `bun test`, full check chain, or live model provider was run; runtime success is not claimed. Every stale finding was re-verified against current `src/`; resolved items are marked FIXED under [findings-and-fixes.md](findings-and-fixes.md).

## Persona / fixed parameters

| Parameter | Value |
|---|---|
| Seed | `1 (fixed; used only for source-level control-flow/arithmetic reasoning)` |
| Ruleset | `standard` |
| Opening scenario | canonical standard opening (CANONICAL_OPENING_ID) |
| Horizon | 365 days / 4 phases per day / 1,460 ticks |
| Runtime re-probe | Not authorized — not performed |

## Stage index

| # | Stage document | Bottom line | Findings |
|---|---|---|---|
| 1 | [Identity, service ID and discovery](stage-1-identity-and-discovery.md) | Six programs resolve; audits are seeded with no bookable inspector identity (H-1). | H-1 |
| 2 | [What it actually does versus what it only records](stage-2-does-versus-records.md) | Certified status gates a real sale premium through resolveCertificationSale. | — |
| 3 | [Best time to engage](stage-3-best-time-to-engage.md) | Transition years block fast-tracking and are visible before enrollment. | — |
| 4 | [Worst time to engage and consequences](stage-4-worst-time-and-audit-consequences.md) | Records completeness and false claims trigger suspension; nightly redraw remains (M-1). | M-1 |
| 5 | [Booking, lead time and capacity](stage-5-booking-lead-time-capacity.md) | No invented inspector capacity; enrollment idempotent with integer cent costs. | — |
| 6 | [Pricing and reputation](stage-6-pricing-and-reputation.md) | Premiums are state-derived; local_csa needs a matching outlet flag (L-3). | L-3 |
| 7 | [Service quality and gates](stage-7-service-quality-and-gates.md) | Night audits run, but the day-keyed marker redraws daily on incomplete claims (M-1). | M-1 |
| 8 | [Cancellation, penalties and failure modes](stage-8-cancellation-penalties-failure-modes.md) | Lapse/failure/suspension are non-destructive with a reinstatement path. | — |
| 9 | [Interaction with fields, herds, machines and staff](stage-9-interaction-fields-herds-staff.md) | Certification records touch sale channels, not work orders or machine capacity. | — |
| 10 | [Settlement, ledger and NAV](stage-10-settlement-ledger-nav.md) | Per-acre costs and certified premiums settle once and persist across ticks. | — |
| 11 | [Standing and reputation](stage-11-standing-and-reputation.md) | Standing-neutral beyond the premium; suspension affects the channel where documented. | — |
| 12 | [Profit and repeatability](stage-12-profit-and-repeatability.md) | Transition memory carries into year 2; economic value not proven from source. | — |
| 13 | [Invariants, guard paths and 365-day durability](stage-13-invariants-and-durability.md) | Certification invariants hold at the seam; no 365-day run executed (source-only). | — |

## Findings index (current, after re-verification)

| ID | Severity | Stages | Finding |
|---|---|---|---|
| H-1 | High | 1 | No hire_inspector tool: audits are seeded, so the verification counterparty has no bookable identity |
| M-1 | Medium | 4, 7 | Night audit draws repeat daily, making the effective audit probability far above the published annual rate |
| L-3 | Low | 6 | local_csa premium requires a matching outlet certification flag |

## Now-fixed items (stale findings resolved in current source)

None: all stale findings remain present in current source.

See [findings-and-fixes.md](findings-and-fixes.md) for evidence, exact fixes and positive/negative regression scenarios, and [verification.md](verification.md) for method, sources read and evidence labels.

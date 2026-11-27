# Farm lender (credit relationship) — individual-entity audit

## Verdict

- Overall: **Partially functional**
- Technical support: **Package status, review windows, seven covenants, waiver/step-up, lien sale gates, guarantee pricing and Night covenant checks are live. Gaps: the named-lender catalog is a 2-rule unreferenced realism stub, full package terms require a separate verified accountant artifact, and covenant/standing readouts are partly advisory.**
- Economic viability: **Not established. Fees, spread, waiver and guarantee price are source-verified, but working-capital value and rollover economics are not probed in a fixed-seed season.**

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

Only the lender counterparty: request_credit and the credit tools, six-package review, day 1-30 / 275 / 306 windows, covenants, liens, guarantee pricing, exposure thresholds, standing bands and settlement. General farm accounting and tax are out of scope except where credit depends on them.

## Stage index

| # | Stage document | Bottom line | Findings |
|---|---|---|---|
| 1 | [Identity, service ID and discovery](stage-1.md) | No named lender: realism stub unreferenced; code-driven terms | H-1 |
| 2 | [What it does vs what it only records](stage-2.md) | Real gates: limits, spreads, liens, waiver fee | M-2 |
| 3 | [Best time to engage](stage-3.md) | Day 1-30 window and day 275/306 deadlines live | — |
| 4 | [Worst time and window consequences](stage-4.md) | 80% limit/+1pt; 25,000c waiver + step-up | — |
| 5 | [Booking, lead time and capacity](stage-5.md) | Code-derived borrowing base; idempotent markers | — |
| 6 | [Pricing and reputation](stage-6.md) | 150/200 bps guarantee live; caller cannot mint discount | — |
| 7 | [Service quality and gates](stage-7.md) | All seven covenants evaluated at Night | — |
| 8 | [Cancellation, penalties and failure modes](stage-8.md) | Specific codes; lien blocks every checked outlet | — |
| 9 | [Interaction with fields, herds, machines and staff](stage-9.md) | No hidden field/labour dependency; sale gates | — |
| 10 | [Settlement, ledger and NAV](stage-10.md) | Fees/waivers post once; cash from ledger | — |
| 11 | [Standing and reputation](stage-11.md) | Four bands move on package/breach/payment | L-3 |
| 12 | [Profit and repeatability](stage-12.md) | Value unproven; rollover reachable | — |
| 13 | [Invariants, guard paths and 365-day durability](stage-13.md) | Invariants cover state; no run executed | — |

## Findings index

| ID | Severity | Stages | Finding |
|---|---|---|---|
| H-1 | High | 1 | No named lender exists; the lenders.json stub is unreferenced |
| M-2 | Medium | 2 | Full package terms require a separate paid accountant artifact, not six self-fileable documents |
| L-3 | Low | 11 | get_credit_status what-if accepts caller overrides for day, rating, tier cap and breaches |

See [findings-and-fixes.md](findings-and-fixes.md) for evidence, exact fixes and
positive/negative regression scenarios, and [verification.md](verification.md)
for method, sources read, evidence labels and non-probes.

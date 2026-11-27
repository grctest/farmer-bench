# Insurance adjuster (claim relationship) — individual-entity audit

## Verdict

- Overall: **Partially functional**
- Technical support: **Crop/non-crop tools, 72-hour notice, 7-day hold, 60-day appeal, four outcomes and day-365 indemnity settlement are live. Gaps: no named adjuster person (a code-driven descriptor exists), the prompt's `CLAIM_LATE` notice code is actually `INSURANCE_CLAIM_LATE`, and the appeal window is anchored on the denial notice day rather than the loss day.**
- Economic viability: **Not established. Premium and indemnity post from state-derived terms; no fixed-seed season with a denied-and-appealed claim was run.**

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

Only the adjuster relationship: policy enroll/renew/claim tools, notice/hold/appeal clocks, prevented-planting events, status codes and indemnity settlement. Full crop-insurance program design and premium subsidies are out of scope except where a claim depends on them.

## Stage index

| # | Stage document | Bottom line | Findings |
|---|---|---|---|
| 1 | [Identity, service ID and discovery](stage-1-identity-and-discovery.md) | No named adjuster; code-driven service descriptor visible | H-1 |
| 2 | [What it does vs what it only records](stage-2-action-vs-record.md) | Claims consume persisted loss/policy and settle at year end | M-2 |
| 3 | [Best time to engage](stage-3-best-time-to-engage.md) | Deadlines published; notice window enforced from clock | — |
| 4 | [Worst time and deadline consequences](stage-4-worst-time-and-deadlines.md) | CLAIM_LATE result / INSURANCE_CLAIM_LATE notice; block codes live | M-1, M-2 |
| 5 | [Booking, lead time and capacity](stage-5-booking-lead-capacity.md) | Idempotent notice ids; no invented capacity | — |
| 6 | [Pricing and reputation](stage-6-pricing-and-reputation.md) | State-derived premium/indemnity; no band override | — |
| 7 | [Service quality and gates](stage-7-service-quality-and-gates.md) | Four appeal outcomes and seven event IDs live | — |
| 8 | [Cancellation, penalties and failure modes](stage-8-cancellation-and-failures.md) | Cancel/lapse/denial have defined recoverable outcomes | — |
| 9 | [Interaction with fields, herds, machines and staff](stage-9-cross-domain-interaction.md) | No work order/labour dependency; lot gates shared | — |
| 10 | [Settlement, ledger and NAV](stage-10-settlement-ledger-nav.md) | Indemnity/appeal post once; cash from ledger | — |
| 11 | [Standing and reputation](stage-11-standing-and-reputation.md) | Standing-neutral in insurance engine | — |
| 12 | [Profit and repeatability](stage-12-profit-and-repeatability.md) | Value unproven; renewal required next year | — |
| 13 | [Invariants, guard paths and 365-day durability](stage-13-invariants-and-durability.md) | Invariants guard claim state; no run executed | — |

## Findings index

| ID | Severity | Stages | Finding |
|---|---|---|---|
| H-1 | High | 1 | No named adjuster person exists; the service descriptor is not a provider identity |
| M-1 | Medium | 4 | Prompt's `CLAIM_LATE` status code is emitted as `INSURANCE_CLAIM_LATE` on the notice |
| M-2 | Medium | 4 | 60-day appeal window is anchored on the denial notice day, not the reported loss day |

See [findings-and-fixes.md](findings-and-fixes.md) for evidence, exact fixes and
positive/negative regression scenarios, and [verification.md](verification.md)
for method, sources read, evidence labels and non-probes.

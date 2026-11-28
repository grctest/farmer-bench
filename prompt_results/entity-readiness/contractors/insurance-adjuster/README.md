# Insurance adjuster (claim relationship) — individual-entity audit (re-run against current source)

## Verdict

- Overall: **Partially functional**
- Technical support: **Partial technical support: crop/non-crop tools are provider-visible, the 72-hour notice and 7-day hold are live clocks, four appeal outcomes are computed from evidence, and indemnity/premium settle through the ledger. There is no named adjuster identity and two code/window labels drift from the prompt.**
- Economic viability: **Not established. Premium and indemnity are state-derived, but no fixed-seed season reconciled a denied-and-appealed claim.**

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
| 1 | [Identity, service ID and discovery](stage-1-identity-and-discovery.md) | No named adjuster exists; the service descriptor is not a provider identity (H-1). | H-1 |
| 2 | [What it actually does versus what it only records](stage-2-action-vs-record.md) | Filing a claim persists a 7-day hold that resolves to a payable outcome. | — |
| 3 | [Best time to engage](stage-3-best-time-to-engage.md) | Notice deadlines and enrollment windows are observable before filing. | — |
| 4 | [Worst time to engage and consequences](stage-4-worst-time-and-deadlines.md) | Late-notice code drifts (M-1) and the appeal window anchors on the denial day (M-2). | M-1, M-2 |
| 5 | [Booking, lead time and capacity](stage-5-booking-lead-capacity.md) | Enrollment/appeal are idempotent with integer-day holds. | — |
| 6 | [Pricing and reputation](stage-6-pricing-and-reputation.md) | Premium and indemnity are state-derived and not caller-adjustable. | — |
| 7 | [Service quality and gates](stage-7-service-quality-and-gates.md) | Four appeal outcomes and seven event IDs are gated by real state. | — |
| 8 | [Cancellation, penalties and failure modes](stage-8-cancellation-and-failures.md) | Denial and returned appeal have specific, non-destructive outcomes. | — |
| 9 | [Interaction with fields, herds, machines and staff](stage-9-cross-domain-interaction.md) | Claims touch no work orders or machine capacity. | — |
| 10 | [Settlement, ledger and NAV](stage-10-settlement-ledger-nav.md) | Indemnity/premium post once and survive a tick and year boundary. | — |
| 11 | [Standing and reputation](stage-11-standing-and-reputation.md) | Standing-neutral: no band moves from a claim or denial. | — |
| 12 | [Profit and repeatability](stage-12-profit-and-repeatability.md) | Renewal required in year 2; economic value not proven from source. | — |
| 13 | [Invariants, guard paths and 365-day durability](stage-13-invariants-and-durability.md) | Claim invariants hold at the seam; no 365-day run executed (source-only). | — |

## Findings index (current, after re-verification)

| ID | Severity | Stages | Finding |
|---|---|---|---|
| H-1 | High | 1 | No named adjuster person exists; the service descriptor is not a provider identity |
| M-1 | Medium | 4 | Prompt's CLAIM_LATE status code is emitted as INSURANCE_CLAIM_LATE on the notice |
| M-2 | Medium | 4 | 60-day appeal window is anchored on the denial notice day, not the reported loss day |

## Now-fixed items (stale findings resolved in current source)

None: all stale findings remain present in current source.

See [findings-and-fixes.md](findings-and-fixes.md) for evidence, exact fixes and positive/negative regression scenarios, and [verification.md](verification.md) for method, sources read and evidence labels.

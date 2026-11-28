# Beekeeper and the pollination contract — individual-entity audit (re-run against current source)

## Verdict

- Overall: **Partially functional**
- Technical support: **Partial technical support: neighbour apiary is a non-bookable counterparty, manage_bees offers/accept/inspect is the real surface, colony reservation and apiary seams work, and Night settlement posts a factored fee with risk-note diagnostics. No fee posts at acceptance and the settlement-risk string does not change the payable amount.**
- Economic viability: **Not established. The per-hive fee is state-derived and settles once at Night, but no fixed-seed season was run to compare it with pollination yield gain.**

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
| 1 | [Identity, service ID and discovery](stage-1-identity-discovery.md) | Apiary identity is discoverable but non-bookable; manage_bees is the single surface. | L-1 |
| 2 | [What it actually does versus what it only records](stage-2-effect-vs-record.md) | Acceptance reserves colonies but posts no fee until Night (H-1). | H-1 |
| 3 | [Best time to engage](stage-3-best-time.md) | Bloom-window offers let the agent accept before flowering; windows are visible before committing. | — |
| 4 | [Worst time to engage and consequences](stage-4-worst-time.md) | Late or no-overlap contracts settle booking-only; risk strings are diagnostics, not price gates (H-2). | H-2 |
| 5 | [Booking, lead time and capacity](stage-5-booking-capacity.md) | Offer IDs are unique and capacity is bounded living colonies; one contract per year holds. | — |
| 6 | [Pricing and reputation](stage-6-pricing-reputation.md) | The calibrated per-hive price is state-derived and cannot be caller-forged. | — |
| 7 | [Service quality and gates](stage-7-quality-gates.md) | Colonies land on the field and on-farm contribution stops on rental. | H-2 |
| 8 | [Cancellation, penalties and failure modes](stage-8-cancellation-failure.md) | Cancellation and rejection codes are specific and non-destructive. | — |
| 9 | [Interaction with fields, herds, machines and staff](stage-9-interactions.md) | No work-order, machine or staff capacity is bound by the contract. | — |
| 10 | [Settlement, ledger and NAV](stage-10-settlement-nav.md) | Fee settles once at Night; the risk string does not change the amount (H-2). | H-1, H-2 |
| 11 | [Standing and reputation](stage-11-standing-reputation.md) | Apiary is a beekeeper counterparty; standing is discoverable and not silently moved. | — |
| 12 | [Profit and repeatability](stage-12-profit-repeatability.md) | Fresh yearIndex offers recur; yield value not proven from source. | — |
| 13 | [Invariants, guard paths and 365-day durability](stage-13-invariants-365d.md) | Apiary-contract invariants hold at the seam; no 365-day run executed (source-only). | — |

## Findings index (current, after re-verification)

| ID | Severity | Stages | Finding |
|---|---|---|---|
| H-1 | High | 2, 10 | No fee is charged at acceptance; the contract is only a record until a Night settlement pass |
| H-2 | Medium | 2, 4, 7, 10 | Settlement-risk strings are recorded but do not gate the payable fee |
| L-1 | Low | 1 | Prompt cites bees.ts#pollinationOffers, but the live generator is private to the tool layer |

## Now-fixed items (stale findings resolved in current source)

None: all stale findings remain present in current source.

See [findings-and-fixes.md](findings-and-fixes.md) for evidence, exact fixes and positive/negative regression scenarios, and [verification.md](verification.md) for method, sources read and evidence labels.

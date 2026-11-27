# Beekeeper pollination contract — individual-entity audit

## Verdict

- Overall: **Partially functional**
- Technical support: **The offers/accept/inspect actions are live through `manage_bees`, colonies are reserved and briefed onto fields through apiary seams, and settlement posts at Night with a booking-fee fallback. Gaps: the prompt's engine `pollinationOffers` symbol is actually private to the tool layer, no fee is posted at signing, and the advertised settlement-risk string is recorded but not enforced.**
- Economic viability: **Not established. The per-hive fee is engine-derived from the calibrated midpoint and bid factor, but a no-delivery contract still pays 25% as a booking fee and the yield benefit is not probed in a fixed-seed season.**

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

One service: neighbour apiary identity, `manage_bees` contract actions, per-hive fee and living-colony capacity, bloom windows, colony seams onto a field, settlement risk strings, and the effect of renting colonies on on-farm hive contribution. Honey production and apiary management are out of scope.

## Stage index

| # | Stage document | Bottom line | Findings |
|---|---|---|---|
| 1 | [Identity, service ID and discovery](stage-1-identity-discovery.md) | Willow Creek Apiary is a neighbour, not a bookable specialist | L-1 |
| 2 | [What it does vs what it only records](stage-2-effect-vs-record.md) | Accept reserves colonies and writes field seams | H-1, H-2 |
| 3 | [Best time to engage](stage-3-best-time.md) | Bloom windows computed from GDD; risk string published | — |
| 4 | [Worst time and window consequences](stage-4-worst-time.md) | Late/elapsed accept refused; risk string only noted | H-2 |
| 5 | [Booking, lead time and capacity](stage-5-booking-capacity.md) | IDs unique; capacity from living colonies; one/year | — |
| 6 | [Pricing and reputation](stage-6-pricing-reputation.md) | Fee from calibrated midpoint × bid factor; caller cannot set | — |
| 7 | [Service quality and gates](stage-7-quality-gates.md) | Rented hives excluded from on-farm pool, credited to field | H-2 |
| 8 | [Cancellation, penalties and failure modes](stage-8-cancellation-failure.md) | Cancel frees colonies and seams, no fee posted | — |
| 9 | [Interaction with fields, herds, machines and staff](stage-9-interactions.md) | No work order or labour bound; spray-hazard gate exists | — |
| 10 | [Settlement, ledger and NAV](stage-10-settlement-nav.md) | Night posts once; booking fallback at 25% | H-1, H-2 |
| 11 | [Standing and reputation](stage-11-standing-reputation.md) | Delivered contracts move beekeeper standing +2 | — |
| 12 | [Profit and repeatability](stage-12-profit-repeatability.md) | Value unproven; next-year offers reachable | — |
| 13 | [Invariants, guard paths and 365-day durability](stage-13-invariants-365d.md) | Invariant validates settlement; no run executed | — |

## Findings index

| ID | Severity | Stages | Finding |
|---|---|---|---|
| H-1 | High | 2, 10 | No fee is charged at acceptance; the contract is only a record until a Night settlement pass |
| H-2 | Medium | 2, 4, 7, 10 | Settlement-risk strings are recorded but do not gate the payable fee |
| L-1 | Low | 1 | Prompt cites `src/farmbench/engine/bees.ts#pollinationOffers`, but the live function is private to the tool layer |

See [findings-and-fixes.md](findings-and-fixes.md) for evidence, exact fixes and
positive/negative regression scenarios, and [verification.md](verification.md)
for method, sources read, evidence labels and non-probes.

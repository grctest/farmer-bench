# Equipment dealer — individual-entity audit

## Verdict

- Overall: **Partially functional**
- Technical support: **Advice source parameters, equipment recommendation, new/used lead times, factory options, calibration kits and financing are live through `get_advice`/`buy_machine`. Gaps: the caller-proof single quote authority `src/farmbench/engine/quote.ts#equipmentDealerQuote` does not exist, the advertised 800 bps / 365-day equipment loan is actually dealer_financing at 1,050-1,400 bps / 1,095 days, and the seller-conflict bias is a hard new/used branch rather than a graded draw.**
- Economic viability: **Not established. Price, options, kit, interest and auction/relist fees are source-derived; no fixed-seed season measured the machine's net value.**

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

Only the equipment dealer: info source identity, advice/quote tools, new/used lead-time queues, factory options and calibration kits, repair quotes, auction/relist fees, equipment financing, counterparty standing and the declared seller conflict. The full machinery model and all other advice sources are out of scope.

## Stage index

| # | Stage document | Bottom line | Findings |
|---|---|---|---|
| 1 | [Identity, service ID and discovery](stage-1-identity-service-id-discovery.md) | Source row exact; get_advice once; conflict visible | H-2 |
| 2 | [What it actually does vs what it only records](stage-2-effective-action-vs-record.md) | Recommendation persisted and consumed by buy_machine | H-1 |
| 3 | [Best time to engage](stage-3-best-time-to-engage.md) | 0-day advice but 0/7/14/21/35-day delivery; lead visible | — |
| 4 | [Worst time and lead-time consequences](stage-4-worst-time-and-lead-time.md) | Late tier-3 order cannot be backdated | H-2 |
| 5 | [Booking, lead time and capacity](stage-5-booking-lead-time-capacity.md) | Catalog lead times, used immediate at condition 58 | — |
| 6 | [Pricing and reputation](stage-6-pricing-and-reputation.md) | Missing single quote authority; 800bps/365d claim stale | H-1, M-2 |
| 7 | [Service quality and gates](stage-7-service-quality-and-gates.md) | 0.65/0.20 shapes quality; conflict is hard new/used branch | M-3 |
| 8 | [Cancellation, penalties and failure modes](stage-8-cancellation-and-failures.md) | No cancel tool; failed purchase leaves cash intact | — |
| 9 | [Interaction with fields, herds, machines and staff](stage-9-interaction-with-farm-systems.md) | Machine becomes usable asset bound to work orders | — |
| 10 | [Settlement, ledger and NAV](stage-10-settlement-ledger-nav.md) | Purchase/loan/fees post once; NAV counts asset+debt | — |
| 11 | [Standing and reputation](stage-11-standing-and-reputation.md) | Standing-neutral; COUNTERPARTY has no dealer | — |
| 12 | [Profit and repeatability](stage-12-profit-and-repeatability.md) | Value unproven; repeat quote works | — |
| 13 | [Invariants, guard paths and 365-day durability](stage-13-invariants-and-365-day-durability.md) | Invariants cover machine/loan; no run executed | — |

## Findings index

| ID | Severity | Stages | Finding |
|---|---|---|---|
| H-1 | High | 2, 6 | No `src/farmbench/engine/quote.ts#equipmentDealerQuote` exists; there is no single caller-proof quote authority |
| M-2 | Medium | 6 | Advertised 800 bps / 365-day equipment loan does not exist; dealer_financing is 1,050-1,400 bps / 1,095 days |
| M-3 | Medium | 7 | Seller conflict is a hard new/used branch, not a graded bias draw |

See [findings-and-fixes.md](findings-and-fixes.md) for evidence, exact fixes and
positive/negative regression scenarios, and [verification.md](verification.md)
for method, sources read, evidence labels and non-probes.

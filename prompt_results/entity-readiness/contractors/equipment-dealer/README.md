# Equipment dealer — individual-entity audit (re-run against current source)

## Verdict

- Overall: **Partially functional**
- Technical support: **Partial technical support: the dealer advice source is discoverable and `equipmentDealerQuote` now exists as a state-derived, caller-proof authority (H-1 module fixed), but no tool calls it, the advertised 800 bps / 365-day loan is absent, and the seller conflict is a deterministic new/used branch rather than a bias draw.**
- Economic viability: **Not established. Quote, purchase, loan and auction/relist costs are state-derived, but no fixed-seed season valued a full dealer purchase.**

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
| 1 | [Identity, service ID and discovery](stage-1-identity-service-id-discovery.md) | Dealer source is discoverable once with a seller conflict; not aliased to other advisors. | — |
| 2 | [What it actually does versus what it only records](stage-2-effective-action-vs-record.md) | Advice returns a recommendation; equipmentDealerQuote exists but no tool consumes it (M-1 residual). | M-1 |
| 3 | [Best time to engage](stage-3-best-time-to-engage.md) | 0-day lag/0c fee and visible tier lead times let the agent plan an early order. | — |
| 4 | [Worst time to engage and consequences](stage-4-worst-time-and-lead-time.md) | Late orders cannot be backdated; used machines are immediate at condition 58 / 2,000 hours. | — |
| 5 | [Booking, lead time and capacity](stage-5-booking-lead-time-capacity.md) | Lead times are exact tier days with no invented capacity; orders are idempotent. | — |
| 6 | [Pricing and reputation](stage-6-pricing-and-reputation.md) | quote.ts ignores caller price keys, but is unwired; the 800 bps / 365-day loan is absent (M-2). | M-1, M-2 |
| 7 | [Service quality and gates](stage-7-service-quality-and-gates.md) | preferredNew is a hard branch always true for the dealer (M-3); kits can change machine state. | M-3 |
| 8 | [Cancellation, penalties and failure modes](stage-8-cancellation-and-failures.md) | Cancel/quote/return paths are defined with auction/relist fees and specific codes. | — |
| 9 | [Interaction with fields, herds, machines and staff](stage-9-interaction-with-farm-systems.md) | Delivered machines bind to work orders; the conflict is visible at choice. | — |
| 10 | [Settlement, ledger and NAV](stage-10-settlement-ledger-nav.md) | Purchases, fees and loan disbursements post once and survive a tick and year boundary. | — |
| 11 | [Standing and reputation](stage-11-standing-and-reputation.md) | Dealer paths are standing-neutral by construction. | — |
| 12 | [Profit and repeatability](stage-12-profit-and-repeatability.md) | A second cycle works with fresh quote/lead time; economic value not proven from source. | — |
| 13 | [Invariants, guard paths and 365-day durability](stage-13-invariants-and-365-day-durability.md) | Dealer invariants hold at the seam; no 365-day run executed (source-only). | — |

## Findings index (current, after re-verification)

| ID | Severity | Stages | Finding |
|---|---|---|---|
| M-1 | Medium | 2, 6 | equipmentDealerQuote now exists but is not called by any dealer tool (unwired authority) |
| M-2 | Medium | 6 | Advertised 800 bps / 365-day equipment loan does not exist; dealer_financing is 1,050-1,400 bps / 1,095 days |
| M-3 | Medium | 7 | Seller conflict is a hard new/used branch, not a graded bias draw |

## Now-fixed items (stale findings resolved in current source)

| Prior ID | Status | Evidence |
|---|---|---|
| H-1 (module) | Missing engine/quote.ts#equipmentDealerQuote — MODULE FIXED | source-verified — `src/farmbench/engine/quote.ts` now exists (added in commit d65e9624, 117 lines) exporting `equipmentDealerQuote(state, catalog, input)` with an ignored caller-price-key list. The 'no such file/symbol' portion of the stale H-1 is resolved; only the absence of a live caller remains (reported above as the residual M-1). |

See [findings-and-fixes.md](findings-and-fixes.md) for evidence, exact fixes and positive/negative regression scenarios, and [verification.md](verification.md) for method, sources read and evidence labels.

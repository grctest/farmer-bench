# Stage 6 — Pricing and reputation

**Stage verdict: Partially functional.** The fine and all sale prices are rule/catalog-derived; buyer standing and harvest bands are state-owned and cannot forge a positive screen. There is no test fee (no service to price), and the 30,000-cent fine is a constant rather than a ruleset-derived band.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| Fine is rule-owned, integer, not caller-supplied | source-verified | `RESIDUE_TEST_FINE_CENTS = 30_000` (`food-safety.ts:107`), `INSPECTION_FINE_CENTS.residue_test = 30000` (`compliance.ts:770`); sale handler rejects caller price args (`registry-livestock-sales.ts:283-295`) | PASS |
| Test fee computed from rules | source-verified | no fee exists | FAIL (**FSL-01**) |
| Buyer/herd standing cannot override a positive screen or lineage | source-verified | residue check precedes standing/premium logic (`registry-livestock-sales.ts:457-529` before `:640-704`); `honeyBuyerPremiumPct` only lowers/worsens band (`:654-673`) | PASS |
| Cent amounts integer; no path pays a blocked sale | source-verified | `Number.isSafeInteger` guards (`registry-livestock-sales.ts:468,796`); rejected branch returns before revenue (`:517`) | PASS |
| No NAV tie from residue result itself | source-verified | `traceabilityCreditCents` reads verification seam, not residue test (`scoring.ts:406-425`); `recordVerificationOutcome` is the producer (`verification.ts:543-575`) | PARTIAL (**FSL-10**) |

## Full trace

- **Public tool/action + exact schema.** `sell_product`/`sell_spot`/`sell_direct`/`sell_to_neighbour` (generated schemas; `buyerStanding`, `priceCents*` are either absent or reported as ignored — `registry-livestock-sales.ts:266-281`). No `fineCents`/`testFee` argument is admitted.
- **Registration / availability predicate.** Sale tools in `markets`/`market-channels`/`community` groups (`registry.ts:149,151,182`); `sell_product` livestock-gated (`registry.ts:493`).
- **Handler.** `sellLivestockProduct` pricing (`registry-livestock-sales.ts:745-795`), honey band gate (`:640-704`), residue fine (`:463-529`), `buyerChannelGate` (`:675`), `auctionBidsForState` via `registry-livestock-depth.ts:360`.
- **Engine mutation.** Fine ledger post (`registry-livestock-sales.ts:473-489`), standing decrement (`:510-514`), `recordViolation` (`compliance.ts:814`). `auctionSpreadFractionForState` reads `counterpartyStanding['livestock_buyer']` (`engine/livestock-processing.ts:186-198`).
- **Scheduler/Night caller.** Standing is read at sale time; no Night residue pricing pass.
- **Persisted state + invariants.** `counterpartyStanding` on `extendedSystems.marketSalePaths` (`state/types.ts:290`); apiary buyer standing bounds validated (`invariants-livestock.ts:355-377`); no invariant on livestock_buyer score bounds.
- **Observation/alert.** `get_food_safety_status` discloses `residueTestFineCents` (`w3-read-tools.ts:436`); standing observable via `get_community`/buyer-standing views (`observe-views.ts:732,807`).
- **Ledger/NAV settlement.** Fine posts once per rejected call (FSL-03); traceability NAV credit is generic verification credit, not residue-specific (`scoring.ts:409-425`).
- **Evidence class:** all **source-verified**; no runtime probe.

## Findings

- **FSL-01 (Critical)** — no fee/service pricing exists.
- **FSL-03 (High)** — repeated fines undermine the "posts once" guarantee.
- **FSL-10 (Low)** — no residue-test-driven NAV adjustment; traceability bucket is verification-only.

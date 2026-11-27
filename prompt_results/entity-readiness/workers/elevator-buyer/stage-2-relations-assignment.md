# Stage 2 — Best/worst relations and sale assignment

**Verdict: Partially functional.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| `getBuyerStanding` price/terms multipliers | `src/farmbench/engine/buyer-standing.ts:63-108` | source-verified |
| neg-buyer-standard 4/1.5/1/20/10/5 | `src/farmbench/catalog/data/negotiation/profiles.json` | source-verified |
| Buyer profile forces elevator-staff counterparty | `src/farmbench/tools/registry/advanced-systems.ts:368-385` | source-verified |
| `buyerStandingBlock` BUYER_SUSPENDED | `src/farmbench/engine/buyer-standing.ts:112-117` | source-verified |

## Complete trace

- Standing changes price/terms and delivery-miss penalty; blacklist blocks before quoting.
- Negotiation opens against `elevator-staff` but prices from `COUNTERPARTY.elevator` via `buyerStandingKey` — this seam is consistent.
- Sale tools route through `settle_elevator`/`sell_spot` and use `getBuyerStanding` for the destination.

## §3 specific checks

- Low standing yields worse price/terms or structural refusal, not the same deal.
- The `neg-buyer-standard` profile is selected by `counterparty_kind=buyer`.
- Caller-supplied counterparty id is ignored for buyer profiles (`advanced-systems.ts:386-392`).

## Findings raised here

- None beyond those in `findings-and-fixes.md`.

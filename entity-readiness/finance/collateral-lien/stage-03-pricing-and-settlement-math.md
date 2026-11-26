# Stage 3 — Pricing and settlement math (collateral and lien) — partial

Verdict: **partial** — `lienSaleGuard` is live and returns `SALE_REQUIRES_LIEN_RELEASE`, but the source has **16** call sites (prompt header says 16, stage 3 says 17). Evidence: source-verified; runtime not re-probed.

## Evidence matrix

| Claim | Class | Source symbol | Result |
|---|---|---|---|
| `lienSaleGuard` exists and derives from pledge/release markers | source-verified | `lender.ts#lienSaleGuard:650-680` | pass |
| `SALE_REQUIRES_LIEN_RELEASE` code exists | source-verified | `lender.ts:663`, `core/errors.ts:52`, `tool-codes.ts:394` | pass |
| Live guard call sites | source-verified | 16: market-system:1074, perennial-blocks:536, crop-animal-expansion:556, leases:583, logistics:1285, machinery-auction:164,388, machinery:1493, manure:51, market-channels:338, markets-specialty:880, markets-tool-sell-spot:153, markets:130,539,700, structures:173 | pass |
| Claim of 17 call sites | source-verified | count mismatch | **fail (F-08)** |
| `pay_off_lien` → `release_lien` gating | source-verified | `finance-credit.ts:755-765`, `#payOffLienTool:814-...` | pass |

## Full trace

- **Public tool/action + schema:** `pledge_collateral`, `pay_off_lien`, `release_lien`, all sale tools.
- **Registration/availability:** one registration each.
- **Handler:** `lender.ts#lienSaleGuard`, `#pledgedSaleAllowed`, `#hasLienPayoff`, `#recordLienRelease`.
- **Engine mutation:** pledge/payoff/release markers; no cash on a blocked sale.
- **Scheduler/Night:** pending pledges settled at Night; covenant default may freeze the line.
- **Persisted state/invariants:** marker prefixes; invariant hub checks defaulted loan membership.
- **Observation/alert:** `SALE_REQUIRES_LIEN_RELEASE → release_lien`, `PAYOFF_REQUIRED → pay_off_lien`.
- **Ledger/NAV:** payoff debits debt/credits cash; scoring is lien-agnostic by design (`scoring.md:11`).
- **Fix refs:** F-08.

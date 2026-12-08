# Stage 3 - Pricing and settlement math

## Evidence matrix

| Item | Detail | Source | Evidence |
|---|---|---|---|
| Guard | `lienSaleGuard(applications, collateralId)` | `engine/lender.ts:815-825` | source-verified |
| Decision | pledged and not released -> `SALE_REQUIRES_LIEN_RELEASE` | `engine/lender.ts:855-867` | source-verified |
| Guard enabling tool | `pay_off_lien` | `engine/lender.ts:824` | source-verified |
| Release tool | `release_lien`, refused unless payoff artifact exists | `tools/registry/finance-credit.ts:863-899` | source-verified |
| Payoff artifact | `hasLienPayoff` / `recordLienPayoff` | `engine/lender.ts:683-706` | source-verified |
| Direct sale call sites | 17 (listed in README), plus fish wrapper at `crop-animal-expansion.ts:674` | grep `lienSaleGuard\(` | source-verified |
| Shared market guard | `tools/registry/markets.ts:176`, `:695`, `:929` | source-verified |
| Alias names | `record_collateral_pledge`, `record_lien_release` registered and forward | `finance-credit.ts:1336-1359` | source-verified |

## Trace

The guard is a pure function of the applications marker set: a pledge marker without a release marker blocks the sale. Release requires a payoff marker first. Every enumerated outlet returns the specific code and a non-destructive state. Caller-supplied collateral values are ignored.

## Gaps

1. The notice-enabling map sends `SALE_REQUIRES_LIEN_RELEASE` to `release_lien` (`observe-alerts.ts:3281`), but the guard and `release_lien` itself say the first step is `pay_off_lien` (`finance-credit.ts:889-898`). The agent is pointed at a tool that will refuse.
2. Alias tools have no fallback arg keys (`input-schema-fallbacks.ts` has no `record_collateral_pledge`/`record_lien_release` entries).
3. **NEW-01 (High):** the trace above ("a pledge marker without a release marker blocks the sale") is false after a release: pledge markers are never removed and release/payoff artifacts are permanent, so re-pledging the same id leaves the old release in place and `lienSaleGuard` allows the sale (`engine/lender.ts:631-651`, `:692-706`, `:766-784`, `:815-825`; `finance-credit.ts:811-829`).

## Stage verdict

**Partially functional.** The guard and payoff-gated release are correct; the remediation pointer and alias schema are not.

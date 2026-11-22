# Stage 6 — NAV

Credits reach NAV only after `settle_ecosystem_credits` converts them to cash. `ecosystemNavCents` is a display helper on the read tool, not a scoring input, so a verified-but-unsettled credit has no balance-sheet presence. Land enterprises, by contrast, are counted twice — once as paid cash and again as a receivable.

## What works

- `ecosystemNavCents` (`src/farmbench/engine/ecosystem-markets.ts:313-322`) is correctly defined as `payment − registryFee` for `verified` records and 0 otherwise, and is consumed by `get_ecosystem_markets` for `navCents` and `totalNavCents` (`src/farmbench/tools/registry/advanced-systems.ts:190-201`). For a settled 40-acre carbon record that display is 126,000¢ − 14,000¢ = **112,000¢**.
- Settlement really moves cash: `settle_ecosystem_credits` posts `cash` debit / `other_income` credit (`advanced-systems.ts:1457-1473`) and recomputes `finance.cashCents` from the ledger (`:1476-1492`). `computeNav` reads `state.finance.cashCents` as the `cash` bucket (`src/farmbench/engine/scoring.ts:220`), so settled credits do change the score through the cash bucket with no haircut.
- Clawbacks and registry fees move the same bucket: fee is `professional_fees` debit / `cash` credit (`advanced-systems.ts:1295-1314`), clawback is `fines` debit / `cash` credit (`registry/programs.ts:716-742`). [[lat.md/finance#Ledger]] [[lat.md/scoring#NAV and outcomes]]
- Dual-basis scoring is intact: `scoreFarmRun` (`scoring.ts:436-471`) always returns holding and forced-liquidation bases, and `reconcileNavBreakdown` keeps parts summing to whole. [[lat.md/scoring#NAV and outcomes]]

## What is broken or missing for an AI agent

- **`ecosystemNavCents` is display-only.** A definitive repo scan finds its only callers at `advanced-systems.ts:16,191`. It is not imported by `scoring.ts`, so `computeNav` (`:322-327`) and `forcedLiquidationNav` (`:418-423`) never see credit value. Verified-but-unsettled credits are off the balance sheet; only the manual `settle_ecosystem_credits` tool makes them count. [[lat.md/marketing-channels#Ecosystem markets]] claims credits "carry value into NAV" via this helper, which is true only for the read view.
- **No NAV bucket or haircut for credits.** `FORCED_LIQUIDATION_HAIRCUTS` (`scoring.ts:342-357`) and `RAW_HAIRCUTS` (`:363-378`) have no ecosystem key; there is no receivable line for `verified` credits and no forced-sale discount. A verified credit is worth exactly 0 in NAV until an agent manually settles, and exactly par after.
- **Land-enterprise payments are double-counted.** `enrollLandEnterprise` already credits cash by `annualPaymentCents` (`land-enterprises.ts:172-188`), yet `collectRawSums` adds `landEnterpriseReceivableCents(state)` into receivables (`scoring.ts:205-207`; helper at `:159-171`). A 40-acre easement adds 260,000¢ of cash *and* 260,000¢ of receivables for one payment. This makes land income look twice as valuable as credit income.
- **No NAV reconciliation for credits.** `computeDetailedNav` (`scoring.ts:906`) and `detailedNavSync` do not break out ecosystem value, so an agent comparing `get_ecosystem_markets.totalNavCents` with the score's `terminal.total` will see two numbers with no bridge.
- **Clawback can leave NAV inconsistent.** `cancel_ecosystem_enrollment` zeroes `creditsIssued` (`ecosystem-markets.ts:226-229`) and debits `fines`, but any display NAV computed before cancellation is not reconciled; since `ecosystemNavCents` is not a scoring input, the score only sees the cash outflow.

## How to fix

- Add an `ecosystemCredits` bucket to `RawNavSums`, `NavBreakdown`, `RAW_HAIRCUTS` and `FORCED_LIQUIDATION_HAIRCUTS` (`scoring.ts:342-378`), populated from `ecosystemNavCents` for `verified` unsettled records; zero it on settlement and on cancellation so cash + credit buckets reconcile exactly.
- Import `ecosystemNavCents` in `scoring.ts` and include the bucket in `navAssetTotalCents` and `computeDetailedNav` (`:482`, `:906`); add an invariant that a record cannot be both `verified` with `note:'credits settled'` and still carry a credit asset.
- Remove or net out `landEnterpriseReceivableCents` (`scoring.ts:159-171,205-207`) because the annual payment is booked to cash at enrollment; if a receivable is intended for future years, restrict it to enrollments whose term extends beyond `state.clock.yearIndex`.
- Publish a `navBridge` in `get_ecosystem_markets` (`advanced-systems.ts:194-203`) that maps `totalNavCents` into the score's buckets so the agent can reconcile the two views.

## Evidence

Source-verified: `ecosystem-markets.ts:313-322`; `advanced-systems.ts:1295-1314,1457-1492,190-201`; `registry/programs.ts:716-742`; `scoring.ts:159-171,205-207,220,322-327,342-378,418-423,482,906`; `land-enterprises.ts:172-188`. Runtime probe unavailable (environment EIO); see folder README.

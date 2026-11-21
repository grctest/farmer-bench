# Stage 7 — Profit

**Question:** Does a fixed-seed 365-day year reward clean product and punish blocked sales and fines through cash, or are the gates cosmetic?

## Intended behavior (lat.md)

`lat.md/scoring.md#NAV and outcomes` says `scoreFarmRun` scores opening against terminal on a policy-selected basis and always carries both bases. `lat.md/finance.md#Ledger` and `#Night settlement` say every money movement is a balanced posting settled nightly in a fixed order, and `lat.md/finance.md#Obligations, tax, and bankruptcy` ties unpaid obligations to the bankruptcy gate. `lat.md/enterprise-economics.md#Chains and sale paths` says sale paths pay settled lot value so premiums and grades reach cash. `README.md` is candid that the shipped scripted driver is "not reliably profitable across fixed seeds" and FarmBench is "not yet a complete, proven-playable scored benchmark."

## What works now

- **Gates and fines move real cash.** Verified: a failed residue test debited exactly 30,000 cents to `cash` via a balanced `fines`/`cash` posting (`src/farmbench/tools/livestock/registry-livestock-sales.ts:287-317`); elevator inspection dockage and grade discounts are posted against cash in `settle_elevator` (`src/farmbench/tools/registry/logistics.ts:771-809`); a quarantined or withdrawal-active animal books no receivable (`src/farmbench/tools/registry/markets.ts:1398-1437`). These are not notices.
- **Clean sales pay settled value.** `sell_product` and elevator settlement price from catalog/state and the lot's carried settled value, with caller prices ignored (`src/farmbench/engine/market-sale-paths.ts:60-68,114-160`; `src/farmbench/tools/livestock/registry-livestock-sales.ts:97-107`). A clean seed-1 egg sale returned `OK` with `revenueCents` and a positive cash delta (verified).
- **Cash/ledger invariants hold through the gates.** The residue fine updates `finance.cashCents` from the posted ledger (`accountBalanceCents`, `src/farmbench/tools/livestock/registry-livestock-sales.ts:312-317`), so the next tick's ledger-cash invariant is preserved.
- **Scoring is dual-basis and fail-fast** (`src/farmbench/engine/scoring.ts#scoreFarmRun`, `forcedLiquidationNav`), so a disciplined run is comparable to any other.

## What is broken or missing now

- **No profitability floor (FS-7, still-open).** The published reference 365-day result (`docs/reference/scripted-year-baseline.json`) shows seed 1: opening NAV 26,586,000 cents -> terminal 20,951,406 cents, profit **-5,634,594 cents** (~$56k loss), outcome `completed` (not even bankrupt). Seeds 2 and 3 lose ~$51k and ~$49k. The brief's current-state context confirms this is the unresolved cross-persona gap: fixed-cost/yield calibration needs external economic data or a product decision; no fixed-seed strategy is rewarded with a profit. A saleability guardian that avoids fines and waits out withdrawals cannot overcome the fixed-cost drag — the clean-product edge is economically invisible at the top line.
- **Evidence discipline earns nothing (FS-3).** Chain-audit completeness and verification findings carry no direct cash/score effect (Stage 6), so "never blocked, records complete" has no upside beyond the $300 fine avoided per residue failure. The strategy is punished for mistakes but not rewarded for correctness.
- **The fine is small and conditional.** A $300 residue fine is trivial next to a ~$56k structural loss, and it is skipped entirely when cash is short (FS-10). The economic signal for saleability is weak in both directions.

## Exact fixes

- FS-7 — Calibrate fixed costs/yields and add a profitability floor for the reference driver (external economic-data decision; out of scope for a local code patch). Record the decision in `lat.md/agent-readiness.md#Final remediation pass` when resolved. Until then, this audit's bottom line must state that no strategy, including saleability, is profitable at fixed seeds.
- FS-3c — Wire chain-audit completeness into scoring or the Night compliance pass (Stage 6 fix) so a clean audit is worth cash, giving the guardian a measurable upside.
- FS-10 — Make the residue fine unconditional via an account-payable obligation (Stage 3 fix) so punishment scales with the violation rather than current cash.

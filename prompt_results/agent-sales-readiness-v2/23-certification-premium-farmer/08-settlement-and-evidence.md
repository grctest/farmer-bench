# Stage 8 - Settlement and evidence

Question: does a fixed-seed 365-day year show the value landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## Evidence chain

- Cash: the premium is multiplied into the payable price before `sellSpotLot`/channel settlement (`markets.ts:855-866`; `markets-tool-sell-spot.ts:683-690`; `markets-specialty.ts:1791`; livestock `registry-livestock-sales.ts:1239`), so it reaches the ledger as sale revenue. The fee and fraud fine leave cash (`certification.ts:191-211`; `certifications.ts:605-669`).
- Receivables/NAV: no certification-specific receivable exists; certification affects NAV only through cash and any inventory value it prices at sale. There is no certification asset on the balance sheet.
- Buyer standing: suspension records a compliance violation (`certifications.ts:759-762`, `:1095-1098`) and posts a fine; the certification path itself does not move community/reputation standing (`reputation.ts` is not called here).
- Evidence: sale responses carry `certificationPremiumPct` and `certificationProrationBasis` (`markets.ts:881-886`; `markets-tool-sell-spot.ts:915-917`; `markets-specialty.ts:1795`; livestock `registry-livestock-sales.ts:1623`). Observation carries the credential summary (`observe-views.ts:1187-1217`). `get_certifications` carries audit history.

## What works

The premium lands in cash; the fee and fine land in cash; a withheld premium is explained. The mechanic is not cosmetic.

## What is broken or missing

- No fixed-seed probe was executed in this batch, so no observed dollar figures are claimed. Source-level, the transmission is one multiplication on the settled price, and the magnitude is the proration-gutted rate (H1).
- No certification line in a P&L or NAV report: the premium is inside sale revenue and the fee inside `marketing`, so year-end attribution requires manual matching.
- Buyer standing is untouched by certification, so the "buyer standing" limb has no certification-driven signal.

## Agent impact

The agent can verify a premium on each ticket via `certificationPremiumPct`, but cannot reconcile the season's certification P&L without tagging postings.

## Fix

- Add a `certification` expense sub-account for fees/fines and include the premium cents paid in the sale response (not only the percentage), so cash can be reconciled.
- Add a per-application `premiumPaidCents` accumulator to the certification state for the year-end read.

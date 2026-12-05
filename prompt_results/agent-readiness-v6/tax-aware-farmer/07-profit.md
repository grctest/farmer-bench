# 51.7 Profit — not verifiable (economic); reconciliation materially overstated until F-TAX-02 fixed

| Item | Source | Ledger/NAV effect | File:symbol | Verdict |
|---|---|---|---|---|
| Tax due/refund | filing handler (`finance-tax.ts:263-347`) | taxes expense, prepaid apply, cash refund/payable postings; cash synced `accountBalanceCents` | `stateDerivedTaxPosition tax.ts:318` | Settled ✓ (amounts inherit F-TAX-02 inflation) |
| Penalties | filing unsupported (`:254-262`), Night audit (`tax-audit-night.ts:81-163`), underpayment (`tax.ts:737+`) | taxes/cash debits, once/yr markers each | stage 04 | Settled ✓, stacking risk F-TAX-06 |
| Property tax | `propertyTaxNight` | liability→cash installments | stage 05 | Settled ✓ |
| Capital gains | land immediate-ish, assets next Night | reclass to `capital_gains` (income neutral) + funds account | `tax.ts:890,1054` | NAV-neutral reclass; gains *taxation* itself: measured income includes `other_income` (`tax.ts:88-104`) so gain is taxed as ordinary at 20% in position — no preferential rate anywhere read |
| Prepaid assets | `prepaid_taxes` (tax) vs `prepaid_expenses` (inputs, `tax.ts:326` reads ledger acct) | two distinct seams; position caps prepaid at income (`:333`) | stage 01 | Settled ✓, cap base wrong (F-TAX-05) |
| Debt/NAV | `computeNav scoring.ts:782`, invariants `state/invariants.ts:118` | terminal NAV includes cash after tax postings | — | ✓ |

Second filing cycle: markers are year-keyed (`tax_filed:<year>`, `tax_election:<year>:`, `tax_depreciation_posted:<year>`, `period_closed:<year>`) so year 2 can re-file/re-elect/re-close in source ✓. But basis funds are cumulative and never decremented on disposal/depreciation (stage 05 note), so cycle 2 deductions compound cycle 1's inflated basis — repeatability is mechanical, correctness is not.

Economic verdict: **not demonstrated, and current tax benefit is overstated** by F-TAX-02 (double basis → up to 2–3× eligible spend → §179 to cap sooner, larger depreciation). Any seed-1 profit claim from this build would be unsafe. No run executed (runtime not probed); generic reference (crop/layer) is not persona evidence.

Gate: Exposed ✓ Reachable ✓ Executed ✓ Effective ~ Observable ✓ Settled ✓ Repeatable ~ Economical **not verifiable**.

# Stage 5 — Solvency and NAV

Verifies the margin asset is counted once in NAV and an unmet call reaches payables and credit without minting cash.

| Claim | Evidence | Class |
|---|---|---|
| Margin asset helper is live | `engine/market-system.ts#futuresMarginAssetCents:1073-1075` returns the ledger `margin` balance | source-verified |
| NAV counts it once | `engine/scoring.ts:591` reads the helper; `:675,697` apply it once in totals | source-verified |
| Doc drift resolved | helper comment at `:1069-1072` says the bucket lives outside the module, but `scoring.ts:42,591` imports and uses it — FMN-03 | source-verified |
| Unpaid loss becomes payable | `futuresSettlementEntries:944-951` credits `accounts_payable` for loss beyond posted margin | source-verified |
| No credit authority effect | no `applyCreditRatingEvent` or operating-line draw is triggered by futures settlement; `accounts_payable` is a NAV liability only — FMN-02 | source-verified |
| No cash mint | all entries balance; cash recomputed from ledger at `enforceFuturesMaintenance:1014-1017` | source-verified |

**Trace:** margin → ledger `margin` → `computeNav` (once). Unmet loss → `accounts_payable` liability, but no rating/debt update.
**Verdict:** PARTIAL — FMN-02/FMN-03.

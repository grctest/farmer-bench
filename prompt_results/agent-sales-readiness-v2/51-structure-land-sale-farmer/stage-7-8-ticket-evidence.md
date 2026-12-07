# Stages 7-8 - Settlement ticket and evidence

## Stage 7 - Settlement ticket
Confirm cash/receivable posting and the engine-derived quote; a caller-supplied
price must be rejected.

| Gate | Evidence | Class |
|---|---|---|
| Land: engine quote | `parcelSaleQuoteCents` → `revaluedLandQuoteCents` (`leases.ts:1086-1091`) | source-verified |
| Land: caller price ignored | `ignoredArgs` + `callerPricing.status` (`leases.ts:1181-1186`) | source-verified |
| Land: cash posting | `postLedgerEntry` + `accountBalanceCents(ledger,'cash')` (`leases.ts:1122-1160`) | source-verified |
| Structure: engine quote | `structureSaleGrossCents` (`structures.ts:195`) | source-verified |
| Structure: caller price ignored | echoed `ignoredArgs` (`structures.ts:191-194,298`) | source-verified |
| Structure: cash posting | `postLedgerEntry` + cash balance (`structures.ts:245-282`) | source-verified |
| Receivables | neither path posts receivables | source-verified |

**Result: functional.** Both sell tickets are engine-derived and reject caller
prices. The land ticket's loss leg is incomplete (LS-1).

## Stage 8 - Settlement and evidence
Does a fixed-seed 365-day year show value landing in cash, receivables, NAV or
buyer standing, or is it cosmetic?

| Channel | Evidence | Class |
|---|---|---|
| Cash | both handlers debit `cash` (`leases.ts:1128-1131`; `structures.ts:208-215`) | source-verified |
| NAV | parcel/structure removed from state; cash increases | source-verified |
| Receivables | none | source-verified |
| Buyer standing | neither path mutates reputation | source-verified |
| 365-day run | not run | not re-probed |

**Result: not cosmetic.** Both sales are real cash conversions in source.
Economic summary: land sale is gain-only (losses unposted) and structures NAV
is not fully realizable. Runtime: **not re-probed**.

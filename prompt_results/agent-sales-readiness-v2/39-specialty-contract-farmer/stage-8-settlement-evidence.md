# Stage 8 - Settlement and evidence

Does a fixed-seed 365-day year show value landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Premium reaches cash | `postSpecialtySettlement` (`markets-specialty.ts:1593-1631`, `:1736+`) | source-verified |
| Failed lot discount reaches cash | `specialty-contracts.ts:379` -> `:1373-1406` | source-verified |
| Caller price cannot mint | `settledLotPriceCents` + ignored args (`:1258`, `:1272-1304`) | source-verified |
| Documents gate (contracted) | `:1019-1035` | source-verified |
| Documents gate (uncontracted) | bypassed (F39-01) | source-verified |
| Standing/reputation effects | not part of the specialty settle path (no buyer-standing write found in settle) | source-verified |
| 365-day realized outcome | not executed | not re-probed |

## Trace

At the source level a conforming contracted lot converts inventory into cash at `price + programme premium`, and a non-conforming gated lot converts at `price - 40c/bu`. The value is real. The evidence that the *programme* was earned is weaker than advertised only in the uncontracted path.

## Result

Partial. Settlement is live and premium/discount are real; the document precondition is bypassable (F39-01) and the terms are code-resident (F39-02). No fixed-seed run was executed.

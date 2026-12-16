# Verification record: collateral → lien → rating → solvency

## What was checked and how

- Method: source-first static audit. No `bun test`, no full check chain, no live model provider, no dispatcher probe (none authorized).
- Evidence frame: seed 1, `standard` ruleset, default opening scenario, 365-day horizon (recorded, not executed).
- Labels: **source-verified** for current statements; **historical** only for prior-audit caveats. No **runtime-probed** or **committed-artifact** claim.

## Source files inspected

- `src/farmbench/engine/lender.ts` (`recordCollateralPledge` `:630`; `recordLienRelease` `:787`; `lienSaleGuard` `:832`; `lienSaleStatusForLot` `:881`; `lenderStandingBand` `:1242`)
- `src/farmbench/engine/credit.ts` (`applyCreditRatingEvent` `:636`; `applyOverdraftDistress` `:705`; `creditRateBps` `:892`; `pledgedCollateralValueCents` `:961`)
- `src/farmbench/engine/finance.ts` (`borrowOperatingLine` `:274-300`)
- `src/farmbench/tools/registry/community.ts` (`deliver_to_coop` `:511-640`); `src/farmbench/engine/community.ts` (`neighbourSaleBlock` `:372`)
- `src/farmbench/tools/registry/finance-credit.ts`

## Limits

- No 365-day run proves repeatability or economics.
- The outlet bypass was established by reading the handlers, not by dispatching a delivery or donation.

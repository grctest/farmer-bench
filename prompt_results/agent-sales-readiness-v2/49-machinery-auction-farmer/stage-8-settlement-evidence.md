# Stage 8 - Settlement and evidence

- Status: **works** (value reaches cash and NAV; the mechanic is not cosmetic).
- Probe convention: `--seed 1`; no dispatcher run executed (source-verified only).
- Symbols inspected: `src/farmbench/tools/registry/machinery-auction.ts` settle branch, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `#computeNav`, `FORCED_LIQUIDATION_HAIRCUTS` (machinery 0.75).

## What works

- The hammer reaches `cash` through a real `post` effect and the machine leaves state, so a 365-day run that lists and settles changes cash, the equipment ledger and the machinery NAV bucket. On the forced basis machinery is haircut at 0.75 (`lat.md/scoring.md`; `scoring.ts#FORCED_LIQUIDATION_HAIRCUTS`), so converting a machine to cash at a hammer above the haircut value can raise terminal NAV legitimately - the auction is a priced conversion, not a mint, because the hammer is bounded by condition/hours/age/noise ≤ book.
- No buyer standing is touched, which is consistent: an auction has no named counterparty.
- `machineSaleQuoteCents` and `realisticResaleValueCents` share the full-condition basis, so the auction is not a second, looser sale authority.

## What is broken

The estimate/settlement drift (stages 1 and 7) means a year-long agent plan built on `grossEstimateCents` is not reproducible at settlement; and with no auction day, an agent can list and settle in one phase, so there is no market exposure between listing and hammer.

## Fix

Share the quote (stage 1) and add a one-day minimum auction window (stage 7); then the observed estimate is exactly the settled hammer for the same seed.

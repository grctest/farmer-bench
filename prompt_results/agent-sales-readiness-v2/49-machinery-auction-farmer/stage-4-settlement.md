# Stage 4 — Settlement

Settlement posts real cash, credits/removes the machine, records gain or loss, and closes the listing. It is a state-mutating action, not a notice.

## What works

- On a cleared reserve, `auctionSettlement(gross)` (`src/farmbench/engine/machinery.ts:1286-1305`) deducts 3% commission and 15,000¢ transport; `machinery-auction.ts:224-225` uses the net as `proceeds`.
- `bookValue = machineBookValueCents(machine, accountBalanceCents(state.ledger,'equipment'))` (`:226-229`) and gain/loss are computed against net proceeds (`:230-231`).
- A balanced four-leg posting is made via `applyEffects`: cash debit, equipment credit, `other_income` credit or `equipment_disposal_loss` debit (`:232-279`). The machine is filtered out of `state.machinery.machines` and the listing is stamped `sold` with `realisedPriceCents` (`:280-295`).
- Result data includes `bookCents`, `grossCents`, `noisePct`, `commissionCents`, `transportCents`, `proceedsCents`, `gainCents`, `lossCents` and `reserveMet` (`:297-313`).

## What is broken or missing for an AI agent

- **Book basis for gain/loss differs from the hammer book.** Settlement uses `fullConditionValueCents` as hammer book (`:179`) but `machineBookValueCents` for the accounting basis (`:226-229`); the reported loss may not equal `bookCents − proceedsCents`.
- **No `navDeltaCents`.** NAV marks machinery at `resaleValueCents` (`scoring.ts:384-386`), so the score drop is much smaller than the reported loss; the agent cannot reconcile the two.
- **No buyer-standing/receivable effect.** Proceeds are immediate cash (`:233-241`); there is no `directStandingDelta`, default haircut or collection schedule for auctions ([[lat.md/marketing-channels#Forward contracts and collections]]). [[lat.md/scoring#NAV and outcomes]]

## How to fix

- Return `navDeltaCents` computed from `resaleValueCents` and the cash credit, and explicitly label the two book bases in result data.
- If standing is in scope for auctions, route a bounded state-derived delta into the existing standing seam; otherwise document auctions as cash-only.

## Evidence

Source-verified: `machinery.ts:1286-1305`; `machinery-auction.ts:224-313`; `scoring.ts:384-386`. Runtime probe unavailable (F-07).

# Stage 4 — Yield contribution and settlement

**Verdict:** Fully functional for this persona at current source. Bloom delivery and booking-fee fallback are live, and rent-out settlements now post cash/revenue instead of an expense (prior F100-01 resolved).

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Bloom factor from rented colonies | `src/farmbench/engine/bees.ts#pollinationFactor`, `#pollinationSensitivity` | source-verified | pass |
| Delivery/booking split | `bees.ts:1537-1599` settles `settlementKind:'delivery'|'booking'`; no-delivery sets `settlementNote` | source-verified | pass |
| Own-colony contracts | `registry-apiary-contracts.ts:406-414` selects `state.apiary` colonies; `:432` stamps `direction:'rent-out'` | source-verified | pass |
| Rent-out revenue posting | `bees.ts:1553-1557` accumulates `pollinationRevenueCents`; `:1613-1630` posts `debit cash / credit custom_work` | source-verified | pass (F100-01 resolved) |
| Hired-in cost posting | `bees.ts:1632-1650` posts `debit contractor_expense / credit cash` | source-verified | pass |
| Cash sync | `bees.ts:1737-1743` sets `finance.cashCents = accountBalanceCents(ledger,'cash')` | source-verified | pass |

## Complete trace

- **Exposed / reachable / executed:** accept → reserve → bloom settlement runs from the apiary Night pass; `pollinationFactor` reads rented colonies at bloom.
- **Effective:** a delivered contract contributes on-farm pollination through state; a no-delivery contract settles only as a booking fee. Money direction: `direction:'rent-out'` contracts book revenue (cash debit), hired-in contracts book expense (cash credit). Standing is also improved via `postCustomWorkStanding`, but revenue is now real cash/NAV.
- **Observable/recoverable:** settlement data discloses fee, booking/delivery basis, calibrated band and settlement note; revenue line observable.
- **Settled/durable:** one posting per settlement; contracts persist with `status:'settled'`; finance cash synced.
- **Repeatable/economical:** a second contract repeats the correct-direction posting; runtime success and profitability not re-probed.
- **Finding links:** none open (F100-01 resolved — see `findings-and-fixes.md`).

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `bees.ts` rent-out branch, `rentedHivesForField`, `cancel_contract`, `invokeApiaryTool`, `apiarySeams`. Historical stage analysis above is retained.

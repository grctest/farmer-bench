# Stage 4 — Yield contribution and settlement

**Verdict:** Not functional for this persona. Bloom delivery and booking-fee fallback are live, but every settlement is posted `debit contractor_expense / credit cash`, so renting out the farm's own colonies reduces cash and never books revenue (F100-01).

## Evidence matrix

| Claim | Current symbol / source | Evidence class | Status |
|---|---|---|---|
| Bloom factor from rented colonies | `src/farmbench/engine/bees.ts#pollinationFactor`, `#pollinationSensitivity` | source-verified | pass |
| Delivery/booking split | `bees.ts:1555-1580` settles `settlementKind: 'delivery' | 'booking'`, booking-only when no colonies delivered | source-verified | pass |
| Own-colony contracts | `registry-apiary-contracts.ts:406-414` selects colonies from `state.apiary` | source-verified | pass |
| Revenue posting | `bees.ts:1591-1608` posts `debit contractor_expense / credit cash` for all contracts | source-verified | **F100-01** |
| Cash asset sign | `src/farmbench/engine/ledger.ts#accountBalanceCents` treats `cash` as an asset, so a credit decreases cash | source-verified | **F100-01** |

## Complete trace

- **Exposed / reachable / executed:** accept → reserve → bloom settlement runs from the apiary Night pass; `pollinationFactor` reads the rented colonies at bloom.
- **Effective:** a delivered contract contributes on-farm pollination through state; a no-delivery contract settles only as a booking fee (`settlementNote` at `bees.ts:1574`). **But the money direction is wrong for rented-out own colonies**: `contractor_expense` debit / `cash` credit decreases the farm's cash, and no receivable or `custom_work_income` credit is posted. Standing is improved via `postCustomWorkStanding` (:1621), but that is not cash/NAV revenue.
- **Observable/recoverable:** settlement data discloses fee, booking/delivery basis and calibrated band; no revenue line exists to observe.
- **Settled/durable:** one posting per settlement; contracts persist with `status:'settled'`.
- **Repeatable/economical:** a second contract repeats the wrong-direction posting; the enterprise cannot earn the advertised per-hive fee from source.
- **Finding link:** F100-01.

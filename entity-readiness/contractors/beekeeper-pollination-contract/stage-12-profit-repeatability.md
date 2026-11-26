# Stage 12 — Profit and repeatability

**Stage verdict: Not functional as a buyer-side pollination service.** The fee is a cash inflow to the farm and rented colonies produce no crop yield gain, so the persona's "pay for pollination → gain yield" reconciliation cannot hold. A second year does generate fresh offers with a new `yearIndex`, but the one-per-year rule holds only because any prior contract bumps the year.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| Second year produces fresh offers with new `yearIndex` | source-verified | `clock.yearIndex` advances at year boundary; `pollinationOffers` keys to `state.clock.yearIndex` (`registry-apiary-contracts.ts:53,125-129`) | PASS |
| One-contract-per-year holds across years | source-verified | Year bump on existing contract (`:126-128`); `yearIndex > currentYear+1` → no offers (`:129`) | PASS |
| Fee reconciles against yield gain on pollinated crop | source-verified | Rented hives excluded from `effectiveHives` (`agronomy.ts:661`), no field credit; fee is revenue (`bees.ts:1430`) | **FAIL (BP-02, BP-03)** |
| No seed/profitability evidence relied upon | method | No runtime probe; committed baseline not used as proof | PASS (per prompt) |
| Repeatable 365-day path without harness faults | source-verified | Happy path (accept before bloom) is source-consistent; in-bloom/calendar accepts crash (BP-01) | PARTIAL |

## Full trace

- **Public tool/action + exact schema.** `offers`/`accept_contract`/`inspect_contracts`; schema stages 1 & 5.
- **Registration/availability predicate.** Stage 1.
- **Handler.** Year/fee logic `registry-apiary-contracts.ts:115-180`; one-per-year `:126-129`.
- **Engine mutation.** Contract appended; at year boundary old-year contracts remain settled; new-year offers generated.
- **Scheduler/Night caller.** Apiary system settlement per year (`bees.ts:1316`).
- **Persisted state + invariants.** `assertApiaryContracts` across years; `acceptedYearIndex <= yearIndex` (`invariants-livestock.ts:435-437`).
- **Observation/alert.** `inspect_contracts` for history; no profit/opportunity hint.
- **Ledger/NAV settlement.** Fee revenue (BP-03); no yield gain (BP-02); scoring cash + apiary value (`scoring.ts:482-485,508`).
- **Evidence class:** source-verified; **economic viability not verifiable without a runtime probe** and, on source reading, inverted.

## Findings

- **BP-02 (High)**, **BP-03 (High)**, **BP-01 (Critical)**, **BP-07 (Medium)** apply. No runtime prosperity claim is made.

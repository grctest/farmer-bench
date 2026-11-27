# Stage 09 — Profit, invariants and repeatability

**Verdict: Partial — technical wiring source-verified; economics not verifiable (no probe).**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| Cash/ledger post once | `engine/ledger.ts#postLedgerEntry`, `assertLedgerBalanced` | Balanced sequential `POST-` rows; closed ledger refused (CA `finance.md#Ledger`) | S/CA |
| NAV includes margin asset and unpaid loss obligation | `engine/scoring.ts#computeDetailedNav` at `591,604-605,623` | `margin` bucket added; `accounts_payable` in obligations | S |
| Tick / year boundary survival | `engine/tick.ts#runTick`, `engine/state/invariants.ts#assertStateInvariants` (call at `175`), `engine/scoring.ts#scoreFarmRun` | Invariants after every validated tick; positions persist in `state.market.positions` across year index rollover | S |
| Second season / standing persists | `reputation.ts#adjustReputation` persisted record; `market-system.ts#futuresMaintenanceFloorCents` reads state | Default count and score survive year boundary | S |
| Profitability of the instrument | none computed | No per-instrument profit figure is published; no fixed-seed season was run | S |

## Complete trace

- **Public tool / handler**: `buy_futures`, `close_position`, `get_futures_positions`; traced in stages 01–08.
- **Engine mutation / settlement**: margin debit at open, P&L and AP at close/liquidation (`futuresSettlementEntries`).
- **Scheduler / Night**: `market-system.ts#createMarketSystem` (`328`) and `engine/finance-system.ts#createFinanceSystem` Night passes (CA `finance-night.md`).
- **Persistence / invariants**: `assertStateInvariants` hub (`state/invariants.ts:175`), `assertLedgerBalanced`, `computeNav` both bases (`scoring.ts#scoreFarmRun`).
- **Observation / alerts**: `buildObservation` deadlines (FUT-02), `MARGIN_LIQUIDATION`.
- **Technical support verdict**: **Partially functional** — full cash loop exists; FUT-01/02 remain disclosure defects.
- **Economic viability verdict**: **Not verifiable (source-only)** — no probe, no seed-specific or generic profitability inference; the repo's reference baseline is a scripted crop driver (CA `README.md`) and does not price a futures strategy.
- **Evidence class**: S/CA; R none.

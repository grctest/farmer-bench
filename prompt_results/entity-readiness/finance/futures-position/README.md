# Futures position - individual-entity readiness audit

Entity: **futures position** (Futures, a marked-to-market futures position with margin).
Evidence setup: seed **42**, current ruleset, opening scenario **standard diversified farm**, horizon **365 days**. Runtime behaviour is **not re-probed** (no dispatcher probe authorized); every claim below is **source-verified** unless labelled otherwise.

## Overall verdict

**Partially functional.** (original verdict -> enhanced verdict: Partially functional -> Partially functional)

- **Technical support: partial.** Opening, marking, closing, expiry settlement, maintenance floor and a margin-cure tool exist and are wired into Night. The margin-call observation path is incomplete: the readout and notice-enabling map do not point an agent at the cure tool, and a forced liquidation does not record a reputation/default consequence. The margin-call deadline also fails to roll across the year boundary, and position ids can be reused after a close.
- **Economic result: not established.** No fixed-seed 365-day run was executed. Source shows a zero-sum mark-to-market plus carry, so profitability depends on prices actually realized; one seed would not establish it anyway.

**Enhancement pass:** 4 confirmed, 0 corrected, 0 invalidated, 2 new (NEW-01 year-boundary cure window, NEW-02 position id reuse). The stage-9 open question about `accounts_payable` in NAV was resolved in source (it is counted, `scoring.ts:1274-1304`). Overall verdict unchanged. Details in `findings-and-fixes.md` and `verification.md`.

## Key source

- Constants: `src/farmbench/engine/markets.ts:126` (`FUTURES_INITIAL_MARGIN_RATE = 0.08`), `:133` (`FUTURES_MAINTENANCE_MARGIN_RATE = 0.06`), `:136` (`FUTURES_CARRY_BPS_PER_DAY = 0.6`), `:139` (`FUTURES_CONVERGENCE_DAYS = 120`).
- Opening/closing/deposit: `src/farmbench/tools/registry/markets.ts:1050` (`buy_futures`), `:1191` (`close_position`), `:1267` (`deposit_futures_margin`).
- Settlement maths: `src/farmbench/engine/market-system.ts:1060` (`futuresSettlementEntries`), `:1110` (`futuresMaintenanceFloorCents`), `:1219` (`enforceFuturesMaintenance`), `:1725` (`markFuturesToMarket`), `:1763` (`settleExpiredFutures`).
- Observation: `src/farmbench/tools/registry/quotes.ts:653` (`get_futures_positions`); deadline wall `src/farmbench/engine/observe-alerts.ts:583`.

## Files

- Stage documents: `stage-1-identity-terms.md` ... `stage-9-profit-invariants-repeatability.md`
- `findings-and-fixes.md`
- `verification.md`

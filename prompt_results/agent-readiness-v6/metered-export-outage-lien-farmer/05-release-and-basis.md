# 104 Stage 5 — Release and basis

Question: does a posted payoff release the lien, does one metered settlement post cash, and is the same asset valued once in the forced-liquidation basis?

| Gate | Evidence (source-verified) | Verdict |
|---|---|---|
| Exposed | `pay_off_lien` order 21.92, `release_lien` 21.9 (`finance-credit.ts:860-1066`) | Pass |
| Reachable | `pay_off_lien` requires pledge, is idempotent when payoff artifact exists (:976-986), pays only posted operating-loan principal (:990), refuses on insufficient cash with `borrow_operating_line` (:1014-1024); zero-debt path still records artifact (:995-1013) | Pass |
| Executed | Payoff posts operating_loan debit/cash credit + `recordLienPayoff` (:1025-1055); `release_lien` requires payoff artifact else throws→`PAYOFF_REQUIRED` (:889-913, `lender.ts:767-784`), then `recordLienRelease` + funds re-derive (:914-948) | Pass |
| Effective | Post-release `powerExportLienBlock` clears; `settlePowerExport` posts once (stage 1 sequence guard) | Pass |
| Observable | Notices `COLLATERAL_PLEDGED`/`LIEN_RELEASED` with ids from persisted `nextCreditSequence` (`finance-credit.ts:85-90,833-836,934-937`) + `uniqueNoticeId` collision guard | Pass |
| Settled/durable | NAV: energy site is a structure (`convertFieldToEnergy` creates structure resale 50% capital, `diversified-enterprises.ts:674-684`) counted **once** in structures bucket (`scoring.ts:584-590`); decommission liability in obligations via diversified counters; unsettled meter kWh is not a NAV bucket (correct: not cash until settled). Scoring is lien-agnostic in both bases (lat scoring#NAV and outcomes: LC-16); liens affect recovery only via `terminalSettlementPayout`/`insolvencyRecovery` | Pass |
| Repeatable | Next year: contracts re-settle, meter re-credits, export settles again — sequence guard is per credit batch | Partial (F104-02) |

**Gap (F104-02, High):** `settleEnergyContracts` pays the agent twice for the same kWh across the two tools. Revenue per site = `max(40% floor, kwhGenerated × buyPrice)` — i.e. 100% of generation at 8¢ (`diversified-enterprises.ts:813-829`) — **and** credits 50% of kWh to the export meter (:827,891-894), which `settlePowerExport` then pays at 8¢/kWh (`power-system.ts:52,593`). Source arithmetic: total cash = 150% of generation value whenever metered revenue beats the floor. The meter settles once; the *kWh* is paid twice.

Notice-id integrity (prompt M104-03): **resolved** — ids key on persisted credit sequence, not array length.

**Stage verdict: Partial (source-verified) — release/basis pass, F104-02 fails "valued/posted once". Runtime not re-probed.**

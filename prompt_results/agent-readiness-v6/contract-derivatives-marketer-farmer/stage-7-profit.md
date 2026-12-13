# Stage 7 - Profit

Fixed setup: seed 42, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365
days. Runtime not re-probed. Mechanics source-verified; **economics not
established**.

## Reward channels (source-verified)

- Forward/HTA locks at the engine offer (`marketing-contracts.ts:395-410,564`).
- Min-price floors are bounded but can sit above the offer up to the band
  (`:575-590`).
- Basis locks a bounded basis over spot (`:592-600`).
- Options settle at engine intrinsic/time value (`options.ts:266-330`).

## Penalty channels (source-verified)

- Roll carry fee and cancel shortfall buyback plus fee
  (`marketing-contracts.ts:1522-1680`).
- Delivery shortfall, buyer default haircut and write-off
  (`marketing-contracts.ts:838-990`).
- Futures/options margin calls, forced Night liquidation on maintenance breach
  after cure days (`market-system.ts:1197-1410,2090-2180`).
- Adverse P&L posts to `marketing` and unpaid margin to `accounts_payable`
  (`market-system.ts:1197-1240`).

## Repeat and durability

- A second contract/option cycle is structurally available (contracts persist by
  status, positions by id, margin accounts persist).
- Terminal NAV and score: `computeNav` (`src/farmbench/engine/scoring.ts:1063-1069`),
  `scoreFarmRun` (`:1334`); invariants guard every mutation.
- No runtime evidence of a completed second cycle exists in this re-run.

## Why profitability is not concluded

Source proves price-locking and hedging post real cash and real liabilities; it
cannot prove a 365-day marketing policy nets positive returns. Because the
hedge constraint is unenforced (M35-R1), a policy could also drift into
speculation whose result source cannot predict.

## Stage verdict

**Not verifiable (economics).** Technical support is broad; persona
profitability is unproven.

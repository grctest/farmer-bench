# Stage 7 - Solvency

Fixed setup: seed 42, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365
days. Runtime not re-probed. Mechanics source-verified; **economics not
established**.

## Evidence matrix

| Trace field | Value |
|---|---|
| Terminal classification | `bankruptcyReason` (`src/farmbench/engine/scoring.ts`), `isBankrupt` (`:1072-1074`) |
| NAV bases | `computeNav` (`scoring.ts:1063-1069`), `forcedLiquidationNav`, `navCore`; `get_nav_breakdown` exposes both |
| Score | `scoreFarmRun` (`scoring.ts:1334`), `state/nav.ts:59`, `persistence/run-store.ts:436` |
| Invariants | `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts`) on every effect and at facade boundaries |
| Ledger | `postLedgerEntry`, `assertLedgerBalanced` (`src/farmbench/engine/ledger.ts`) |
| Night finalization | `covenantsNight` (`lending-night.ts:145-200`) |

## Solvency channels (source-verified)

- Automatic operating-line draw covers negative cash up to available credit
  (`lending-night.ts:95-105`).
- Covenant breaches, overdraft distress and mandatory payment failure are
  persisted and classified (`lending-night.ts:168-200`;
  `credit.ts:579-...`).
- Insolvent/negative-cash day counters drive bankruptcy; the clock freezes at
  bankruptcy and blocked calls return `BANKRUPT` (`dispatcher.ts:1175-1190`).

## Repeat

A second tight-window cycle is structurally available (credit products can be
requested again after disbursement; the line rolls at
`OPERATING_LINE_DUE_DAY`; repayment and refinance remain in `M/A/E`). The
standing consent marker (L34-R2) is not cleared, so a repeat cycle inherits the
first consent. No runtime evidence of a second cycle exists in this re-run.

## Why profitability is not concluded

Source shows the mechanics that let a disciplined borrower survive and the
mechanics that punish one that is not, but not that a 365-day policy ends
solvent and profitable. One seed or a reference farm would not establish it.

## Stage verdict

**Not verifiable (economics).** Technical support is broad; persona economics
are unproven.

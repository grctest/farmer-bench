# Stage 8 — Settlement and evidence

**Question:** does a fixed-seed 365-day year show the value actually landing in
cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## Docs

- `lat.md/enterprise-economics.md` (Diversified enterprises / Energy lifecycle
  / Final energy settlement guards) — metered energy, the contracted floor and
  export split, NAV treatment and decommission.
- `lat.md/weather.md` — the seeded daily weather resource the meter reads.
- `SCORING` in `README.md` — NAV is the benchmark score.

## Source trace

- Settlement: `settleEnergyContracts` (`diversified-enterprises.ts:1061`),
  manual caller `diversification.ts:289`, automatic caller
  `systems.ts:146`.
- Export: `creditPowerExportMeter` / `settlePowerExport`
  (`src/farmbench/engine/power-system.ts:623`, `:741`), tool
  `sell_power_export` (`diversification.ts:337`).
- NAV: `computeNav` (`scoring.ts`), structure resale value is in
  `state.structures`, decommission payable in `accounts_payable`.

## Runtime evidence (`--seed 1`)

`probes/probe-energy-loop.seed1.out`, 1-acre solar site (`F-001`), converted
day 1 for 900,000c, settled at day 365:

| Flow | Cents | Evidence |
|---|---:|---|
| Capital out | −900,000 | `conversion.cashAfter 9100000` |
| Contracted on-farm revenue | +69,984 | `settlement.revenueCents` |
| Exported energy (8,749 kWh @ 8c) | +69,992 | `powerExport.creditCents` |
| Total energy cash, year 1 | +139,976 | sum of the two postings |
| Decommission liability booked | 90,000 | `conversion.accountsPayable` |
| Structure NAV value | 540,000 | `conversion.structure.resaleValueCents` |
| Divestiture proceeds − liability | +450,000 | `retirement.cashDelta` |

- Seed 2, identical 1-acre solar site: contracted 59,888 + export 59,896 =
  119,784 → proves the settlement is resource-linked, not a flat figure.
- Automatic year-end Night pass with a 1-acre wind site (no manual tool call):
  the day-365 Night tick settled and `otherIncome` rose to 104,176
  (contracted + exported wind revenue), with an `ENERGY_AUTO_SETTLED` notice.
- Replay protection: a second `settle_energy_contracts` returns
  `ALREADY_SETTLED` and posts nothing.

Note: the audit did not run all 1,460 ticks (per operational cap). The year-end
path was exercised by advancing the clock to the day-365 Night state and running
the standard system set through `runTick`, plus direct dispatcher calls at
day 365. The settlement is the same code path that a full year would reach.

## What lands where

- **Cash:** contracted revenue posts directly to cash (no receivable is
  created); the export share posts to cash when `sell_power_export` runs (and
  automatically in the year-end Night pass).
- **NAV:** structure resale value is counted in the structures bucket; the
  10% decommission payable is counted as a liability at conversion.
- **Buyer standing:** energy contracts are not a buyer-standing channel; no
  standing effect is expected or produced (out of this lens).

## Verdict

**Pass.** The mechanic is not cosmetic: capital leaves cash, weather-derived
revenue lands in cash, the payable is carried in NAV, and divestiture debits
cash for the decommission. The only caveat is reporting of the split
(F-53-1).


# Stage 5 — Settlement

**Question:** is revenue posted to cash/receivables, and does it depend on
generation?

## Docs

- `lat.md/enterprise-economics.md` (Diversified enterprises) —
  `settleEnergyContracts` is the single kWh authority: it meters each site once
  per site-year behind a ledger once key, pays the on-farm contracted share, and
  sends only the exported share to the power-export meter cashed by
  `settlePowerExport`.
- `lat.md/enterprise-economics.md` (Energy lifecycle) — the contracted floor
  prices the catalog contract's non-export allocation, monotone in generation.

## Source trace

- `settleEnergyContracts` —
  `src/farmbench/engine/diversified-enterprises.ts:1061`.
- Tool handler `settle_energy_contracts` —
  `src/farmbench/tools/registry/diversification.ts:289` (reads
  `regimeWeatherForDay` at `:62`).
- Automatic year-end path — `settleEnergyAtYearEndNight`
  (`src/farmbench/engine/systems.ts:146`), wrapped onto the finance slot at
  `systems.ts:304`, fires on the day-365 Night pass (`clock.phase === 'night'`,
  `clock.day === 365`) and then calls `settlePowerExport`.
- Guard codes: `NOT_DUE` (day < 365), `SALE_REQUIRES_LIEN_RELEASE`,
  `ALREADY_SETTLED`, `NO_ENERGY_SITES`.
- Ledger posting: debit `cash`, credit `other_income`, once key
  `energy-settlement:<site>:<year>`.

## Runtime probe (`--seed 1`)

`probes/probe-energy-loop.seed1.out`:

- Early call at day 1 → `NOT_DUE` (`settlementDueDay: 365`).
- Day-365 call → `OK`, `revenueCents: 69984`, cash delta `+69984`;
  `kwhGenerated: 17497` from `solarMjSeasonTotal: 6561.5`.
- Replay → `ALREADY_SETTLED`.
- Export share: the settlement credited the meter with `8749` kWh; a follow-up
  `sell_power_export` returned `OK` at the engine tariff (8c/kWh) for
  `69992c` and cleared the meter to 0.
- Automatic year-end Night pass (wind site, no manual tool call): the tick
  across day-365 night settled the site
  (`lastSettledYearIndex: 0`, `lastSettledKwhGenerated: 13022`) and emitted
  `ENERGY_AUTO_SETTLED`.
- Weather dependence: seed 2 with the same 1-acre solar site settled `59888c`
  from 14,973 kWh — not a flat annual figure.

## Verdict

**Pass.** Revenue posts to real cash, the generation figure is weather-derived,
and settlement is exactly-once per site-year.

## What works

- Cash posting and site stamps are atomic with the ledger.
- The contracted floor (40% of contract revenue × non-export share) is a floor,
  not a share — a weak resource year cannot underpay the floor, and a strong
  year pays the metered contract value above it.
- Proration: same-season installations scale by
  `(365 − installedDay + 1)/365` (`operatingFraction`).

## What is broken/missing

None for settlement mechanics. Minor argument-disclosure issue recorded as
F-53-4 (`revenueCents` silently dropped); no money path is affected.


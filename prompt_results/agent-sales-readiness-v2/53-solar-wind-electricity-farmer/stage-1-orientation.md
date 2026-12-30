# Stage 1 — Orientation

**Question:** does `buildObservation` surface energy capacity, contract terms
and daily solar/radiation before conversion?

## Docs

- `lat.md/enterprise-economics.md` (Diversified enterprises) — `ENERGY_TECHNOLOGIES`
  and `ENERGY_ECONOMICS` publish solar/wind field conversion, capital and annual
  revenue; `convertFieldToEnergy` is the conversion entry.
- `lat.md/weather.md` — daily weather (including solar radiation and wind) is
  the resource the settlement should read.
- `lat.md/tool-domains.md` — the read tool surface the agent uses for orientation.

## Source trace

- `buildObservation` — `src/farmbench/engine/observe.ts:5509`.
- Energy quote block — `src/farmbench/engine/observe.ts:6380` `diversified`,
  building `energyQuotes` from `energyConversionQuote`
  (`src/farmbench/engine/diversified-enterprises.ts:182`).
- Daily weather block — `observe.ts:4445` (`solarMj`, `windMs`), sourced from
  `observe-views.ts:3262`.
- Full contract terms live in the separate read tool `get_enterprise_status`
  (`src/farmbench/tools/registry/diversification.ts:460`, `energySiteStatus` /
  `energyWeather`).

## Runtime probe (`--seed 1`)

`probes/probe-energy-loop.seed1.out`:

- `orientation.energyQuotes` publishes solar and wind quotes for `F-001`
  (40 acres): `capitalCents`, `annualRevenueCents`, `paybackYears`,
  `capacityKw`, `affordable` — presented before any conversion.
- `orientation.weatherSolarMj = 8.9`, `orientation.weatherWindMs = 11.1` —
  today's radiation/wind is in the observation.
- `orientation.contractTermsInObservation = false` — the observation does not
  contain `contractedFloorShare`, export share, settlement day or decommission
  liability; those are reachable only via `get_enterprise_status`
  (probe: `enterpriseStatus.energySiteStatus[0]` shows
  `contractedFloorShare: 0.4`, `gridExportShare: 0.5`,
  `settlementDueDay: 365`, `decommissionLiabilityCents: 90000`).

## Verdict

**Pass with gap (F-53-2, medium).** Capacity, capital, quoted annual revenue and
today's solar/wind are surfaced before conversion, and the enabling tool
(`convert_field_to_energy`) is named by the profit-lever report. Contract terms
are reachable, but not in the primary observation block the prompt asks about.

## What works

- Conversion economics reach the agent before commitment.
- `weather.solarMj` / `weather.windMs` give the daily resource signal.
- `affordable` is an explicit, honest gate (the 40-acre full-field solar quote
  is `affordable: false` on seed-1 starting cash of $10,000,000c; the agent can
  discover `acres` staging).

## What is broken/missing and fix

See F-53-2: add the published contract constants + per-site last-settled state
to `observation.diversified` in `observe.ts:6380`.


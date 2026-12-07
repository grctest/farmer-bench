# Stage 7 — Profit

Does a fixed-seed 365-day year reward high-radiation years and punish low ones,
or is solar revenue cosmetic?

## Verdict: Partially functional

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Partial | Only 1-day solar shown (`solarMjToday`) |
| Reachable | Yes | Settlement tool |
| Executed | Yes | Season sum over 365 days |
| Effective | Yes, above floor | `revenue = max(floor, metered)` (`diversified-enterprises.ts:835-838`) |
| Observable | Partial | No season-to-date or year-over-year solar |
| Settled | Yes | Cash posted |
| Repeatable | Yes | Seeded weather |

## Per-stage trace

- Metred revenue is linear in `seasonSolarMj` (`diversified-enterprises.ts:809-812`,
  `835-838`), so a sunnier season pays more.
- The 40% contracted floor (`ENERGY_CONTRACTED_FLOOR_SHARE`,
  `diversified-enterprises.ts:108`, `824-828`) means a low-radiation year is
  partly insulated: revenue never falls below `annualRevenue * 0.4 *
  contractedShare`.
- The agent's short-horizon read is `energyWeather.solarMjToday`
  (`diversification.ts:464-476`), a one-day proxy, not a seasonal expectation.

## What works

Solar revenue is not cosmetic: the settled amount tracks seasonal irradiation
above the floor, so careful capacity/site choice and high-radiation years do pay
more.

## What is broken/missing

Profit is only weakly observable and the floor dampens downside; combined with
the full-year settlement exploit (H1) and flat payback (H2) the economic loop is
not trustworthy as a planning signal.

# Solar-radiation generation farmer — agent readiness (renewed analysis, 2026-11-30 current-source trace)

Verdict: **published weather seed, Ames-anchored fallback, `acres` schema and real conversion/settlement are resolved. 6 findings remain (1 High, 3 Medium, 2 Low): 1-day availability proxy, payback ignoring metered kWh, full-year mid-season settlement, unpublished regime gap, wrong advertised tool, duplicated clear-sky constant.**

Scope: daily solar radiation and its forecast converted into settled electricity revenue and capital payback. The agent reads `solarMj`/forecast confidence, converts fields to energy capacity, settles contracts and tracks payback; crop yields, livestock and grain marketing are out of scope. Fixed seed (`--seed 1`), public tools only, no live model provider.

Evidence key: **[S]** source-verified, **[R]** runtime-probed (read-only Node TS-strip probe), **[C]** committed-artifact.

## Design intent (docs read this pass)

- `lat.md/weather.md#Daily weather` / `#Forecasts` — seeded daily solar and confidence-banded forecasts; `lat.md/enterprise-economics.md#Diversified enterprises` and `#Final energy settlement guards` — field-to-energy conversion, metered export, lien gate, anchor-normalised fallback.
- `lat.md/events-markets.md#Events` — energy markets and weather-linked events; `lat.md/tool-domains.md`, `lat.md/tool-catalog.md` — energy tool group and schema fallbacks.

## Stage index

| # | Stage | Verdict | Doc |
|---|-------|---------|-----|
| 1 | Orientation | Works | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Radiation signal | Works | [stage-2-radiation-signal.md](stage-2-radiation-signal.md) |
| 3 | Calibration | Partial (`F-04`) | [stage-3-calibration.md](stage-3-calibration.md) |
| 4 | Conversion | Works | [stage-4-conversion.md](stage-4-conversion.md) |
| 5 | Settlement | Partial (`F-03`) | [stage-5-settlement.md](stage-5-settlement.md) |
| 6 | Payback | Advertised-only (`F-02`) | [stage-6-payback.md](stage-6-payback.md) |
| 7 | Profit | Unproven (`F-01`) | [stage-7-profit.md](stage-7-profit.md) |

## Headline findings

1. **High `F-01`** — the committed solar lens is a 1-day power/NAV proxy, not a 365-day settlement season.
2. **Medium `F-02`** — payback and NAV delta ignore metered kWh and condition.
3. **Medium `F-03`** — settlement integrates a whole 365 days even when called mid-season.

Full list with fixes: [findings-and-fixes.md](findings-and-fixes.md).

## Now fixed / no longer reproducing this pass

- Weather seed is published once via `run-config.ts#publishWeatherSeed` → `facade.ts#createRun`; settlement consumes it (source-verified).
- Conversion and settlement are real ledger/state mutations with hand-written schemas including `acres` (source-verified).
- The fallback is anchor-normalised to the Ames value (`diversified-enterprises.ts:719-725`) and `AMES_ANCHOR` is consumed by the live generator.
- Earlier "flat revenue / unpublished seed / unused anchor" findings are resolved.

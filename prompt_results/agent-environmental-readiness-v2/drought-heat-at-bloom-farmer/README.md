# Drought-heat-at-bloom farmer - re-audit of current source

Fresh source-only audit for the lens: dry hot regimes desiccate nectar and
extreme heat at anthesis blasts pollination. No app run, dispatcher probe or
live provider was used; everything is source-verified and marked "not
re-probed" where runtime behavior would be required.

## Overall verdict

**PARTIAL** - drought reaches apiary forage and honey gain, and flowering heat
kills crops, but heat at anthesis never reaches the bees' pollination service
or honey, and regime application has two divergent implementations.

- Technical: `DROUGHT.APIARY.FORAGE` works (drought desiccation is in
  `forageIndex`, applied to daily honey gain and dearth health);
  `HEAT.CROP.KILL` works (per-crop threshold and hot-day minimum); but
  `HEAT.BEE.LINK` is missing and `REGIME.APPLY` is engine-only and
  inconsistent on ET0.
- Economic: **not demonstrated**. No fixed-seed 365-day run was executed
  ("runtime not re-probed").

## Findings by severity

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 1 |
| Medium | 3 |
| Low | 1 |

See [findings-and-fixes.md](findings-and-fixes.md) and
[verification.md](verification.md).

## Index

- [01-orientation.md](01-orientation.md) - stage 1: regime, drought and heat reads.
- [02-regime-application.md](02-regime-application.md) - stage 2: applying dry/hot regimes.
- [03-nectar-desiccation.md](03-nectar-desiccation.md) - stage 3: drought to honey.
- [04-anthesis-heat.md](04-anthesis-heat.md) - stage 4: heat at flowering.
- [05-pollination-contracts.md](05-pollination-contracts.md) - stage 5: heat-scaled settlement.
- [06-harvest-and-grade.md](06-harvest-and-grade.md) - stage 6: honey out.
- [07-profit.md](07-profit.md) - stage 7: does hedging pay?
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Method

Read `README.md` and the non-test `lat.md` docs (focus: `weather.md`,
`events-markets.md`, `crops.md`, `livestock.md`,
`environmental-systems.md`), then verified the named symbols in
`src/farmbench/engine/weather.ts`, `crop-kill-gates.ts`, `timing-curves.ts`,
`agronomy.ts`, `calibrated-weather.ts`, `bees.ts`, `apiary-quality.ts`,
`events.ts`, `water-rights.ts`, `agronomy-field-weather.ts` and the apiary tool
registries.

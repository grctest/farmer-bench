# Verification - stale-observation farmer

## What was verified

- `infoNotExpired` is inclusive (`<=`) on a fixed 365-day basis, with many live callers (`engine/info-state.ts:324-332`).
- `offsetInfoDays` has a live caller (`tools/registry/info-advice.ts:611`).
- `imageryAlerts` fires at `days <= 2` and after expiry, and names `order_imagery` (`engine/imagery.ts:364-379`).
- `sensorNoiseMultiplier` reaches installed sensors in scouting, advice and imagery confidence (`info-sensors.ts:185-202`; `imagery.ts:171-194`).
- Imagery tools are registered and have live handlers (`tools/registry.ts:157`; `registry/imagery.ts:22-103`).
- The order cap is a hard reject with no pruning path (`imagery.ts:52,153-156,238`).

## What was not verified

- No dispatcher probe, no `--seed 1` run, no model provider, no test/check chain (runtime "not re-probed"). The brief forbids them.
- The economic outcome of freshness-aware imagery over 365 days.
- The persisted-snapshot population that might actually lack `validUntilYearIndex` (F-09-02 is a latent risk, proven from the type, not from a live record).

## Queries used

- `grep infoNotExpired|offsetInfoDays|imageryAlerts|sensorNoiseMultiplier|weatherSensorMultiplier|scoutingSensorMultiplier|marketSensorMultiplier` over `src/farmbench`
- `grep imagery` over `src/farmbench`
- reads of `engine/imagery.ts`, `engine/info-state.ts`, `engine/info-sensors.ts`, `tools/registry/imagery.ts`, `engine/observe-views.ts:3380-3406`, `tools/registry/info-economy.ts:625-664`

## Evidence summary

| Class | Count |
| --- | --- |
| source-verified | all findings and all stage checks |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 365-day probe outcome |

## Fixed setup

seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.

## Enhancement pass

### Re-verified against current source

- `imagery.ts` whole file: cap and append (`:52,153-156,238`), expiry/fallback (`:77-92,95-109`), alert timing and severity (`:364-379`), engine failure data (`:275-283,292-303`).
- `info-state.ts:307-344` (`addInfoDays` wrap, `infoNotExpired` inclusive, `offsetInfoDays` clamp) and all 22 `infoNotExpired|offsetInfoDays` matches.
- `info-sensors.ts:156-202` (active sensors, field filter, clamp 0.15) and the scouting/advice/observe callers (`info-economy.ts:642`, `info-advice.ts:543-547,611`, `observe.ts:536`).
- `tools/registry/imagery.ts` whole file (tool registration, phase gates, handler data paths).
- `observe-views.ts:3406` (imagery alerts reach `allAlerts`), `invariants-extra.ts:1675-1710`, `invariants.ts:140`, `dispatcher.ts:1518-1534` (invariant rejection envelope), `snapshot-storage.ts:343-349` (load-time invariants), `ecosystem-markets.ts:344-356`.
- `core/rng.ts:73` (dedicated `imagery` stream).

### Not re-verified

- No dispatcher/seed probe was run, so the year-end rejection and the cap dead-end are proven from the code path, not observed in a live session.
- Whether any persisted snapshot actually carries a cross-year order without `validUntilYearIndex`; the invariant analysis says it cannot load.

### Queries used

- `grep imagery` over `src/farmbench` (`*.ts`)
- `grep infoNotExpired|offsetInfoDays` over `src/farmbench`
- `grep validUntilYearIndex`, `grep assertImageryState`, `grep apply_imagery_prescription`, `grep nitrogenFactor|irrigationFactor`
- reads: `engine/imagery.ts`, `engine/info-state.ts:220-344`, `engine/info-sensors.ts:140-266`, `tools/registry/imagery.ts`, `engine/state/invariants-extra.ts:1660-1710`, `runner/dispatcher.ts:1425-1535`, `persistence/snapshot-storage.ts:315-350`, `engine/ecosystem-markets.ts:330-356`, `lat.md/crops.md:105-111`, `lat.md/information-programs.md:55-61`.

### Evidence-class summary

| Class | Count |
| --- | --- |
| source-verified | all enhanced findings (F-09-01..04, NEW-01..03) and stage checks |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | the original 365-day probe outcome |

New canonical cross-references: `information-staleness-farmer#NEW-01` (same cross-year invariant root cause as NEW-01 here).

# Deer - stage 04: failure modes, invariants, repeatability and economics

Covers section-3 stages 7 and 8. Evidence setup: seed `42`, current ruleset, "standard diversified farm", horizon 365; runtime not re-probed.

## Failure modes and recovery (stage 7)

| Failure | Where handled | Code / behaviour | Specific? | Non-destructive? | Recovery |
|---|---|---|---|---|---|
| Out-of-season sighting | `wildlifePressure` band days 60-360; `recordWildlifeObservation` (`wildlife.ts:752`) | returns zeros; unseamed all-zero is a no-op (`wildlife.ts:777-782`) | No specific code (silent zero) | Yes | Wait for season; no state harm |
| Stale observation | `freshWildlifeObservation` (`wildlife.ts:535`), status (`wildlife.ts:575`) | stale after 30 d; status reports `stale: true`, pressure null | Yes (labelled) | Yes | Re-scout |
| Four-control cap | `installWildlifeControl` (`wildlife.ts:662`) | `RECORD_CAP_EXCEEDED` | Yes | Yes (no ledger post) | Wait for expiry (filter at `wildlife.ts:656`) |
| Insufficient cash | `wildlife.ts:669`, scout `registry/wildlife.ts:49` | `INSUFFICIENT_FUNDS` with required/cash | Yes | Yes | Sell/marketing then retry |
| Habituation | `controlEfficacy` (`wildlife.ts:274`) | efficacy decays each day; expires | Displayed in status | Yes | Reinstall after expiry |
| Duplicate control | `wildlife.ts:659` | `DUPLICATE_CONTROL` | Yes | Yes | Use another control or wait |
| Scout on unseamed all-zero draw | `recordWildlifeObservation` no-op + `registry/wildlife.ts:101-102` | reports `seamActive:true`, `damageModelActivated:true` despite no record | **Misleading** | Cash is spent | None - defect (WLD-deer-H1) |

## Invariants, durability and repeatability (stage 8)

- Invariants: caps 4 controls / 12 observations, valid control ids, `installedDay`/`observation.day` in 1..365, values finite 0..1 (`invariants-extra.ts:521-550`).
- Durability: `field.wildlife` is part of `FieldState` (`state/field-state.ts:223`) and is carried through ticks; control elapsed and observation age use `yearIndex*365 + day`, so they survive phase and year boundaries (`wildlife.ts:280-286`,`543-545`).
- Repeatability: pressure is year-addressed through `rngPhaseCoordinate(clock.yearIndex,...)` (`wildlife.ts:210-215`), so a second season draws a fresh but reproducible curve; controls installed in year 0 persist and decay into year 1. Source-verified, not runtime-probed.
- Settlement: control cost posts once to `crop_protection`/`cash` (`wildlife.ts:696-728`); scouting posts once (`registry/wildlife.ts:74-95`); damage reaches crop yield/grade (stage-02) and therefore NAV; community standing feeds the conduct channel (`community.ts:1505`).

## Economics (source arithmetic, not a year run)

- Max single-species deer damage at pressure 1 = `0.045` share of crop value = 4,500 c/acre (cap 0.18 is never reached by deer alone).
- Cheapest control `repellent`: 900 c/acre, efficacy 0.38 -> max preventable 1,710 c/acre.
- `deer_fence`: 5,200 c/acre, efficacy 0.78 -> max preventable 3,510 c/acre, i.e. below its own cost even at pressure 1.
- The payback guard uses `maxLossPct = min(0.18, pressure x 0.045 x 120)` (`wildlife.ts:332-335`), which at pressure 1 is 0.18, so it computes 14,040 c/acre preventable for the fence and can approve it. This is the 120-exposure-day annualisation, not the per-day band; the two should be reconciled (WLD-deer-M1).
- Enhancement-pass qualifier: the 4,500 / 1,710 / 3,510 c/acre figures are **one-day** values at peak pressure; `seasonQualityIndex` averages daily quality (`phenology.ts:943-976`), so they are not season totals. The guard's 0.18 cap is reached at deer pressure 0.033, and the fence threshold is 0.370 (WLD-deer-M1 correction).

## Verdict

Stage 7: **partially functional** - five of seven failures are specific and recoverable; the all-zero scout path is misleading (High) and out-of-season is a silent zero.
Stage 8: **partially functional / economics not established** - invariants and durability are sound, repeatability is source-supported but unprobed, and control profitability cannot be established without reconciling the exposure-day model.

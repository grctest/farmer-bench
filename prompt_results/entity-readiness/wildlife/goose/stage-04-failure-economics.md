# Goose - stage 04: failure modes, invariants, repeatability and economics

Covers section-3 stages 7 and 8. Evidence setup: seed `42`, current ruleset, "standard diversified farm", horizon 365; runtime not re-probed.

## Failure modes and recovery (stage 7)

| Failure | Where handled | Code / behaviour | Specific? | Non-destructive? | Recovery |
|---|---|---|---|---|---|
| Out-of-season sighting | pressure band days 30-210; `recordWildlifeObservation` (`wildlife.ts:752`) | zeros; unseamed all-zero is a no-op (`:777-782`) | No specific code | Yes | Wait for season |
| Stale observation | `freshWildlifeObservation` (`:535`), status (`:575`) | stale after 30 d, pressure null | Yes | Yes | Re-scout |
| Four-control cap | `installWildlifeControl` (`:662`) | `RECORD_CAP_EXCEEDED` | Yes | Yes | Wait for expiry |
| Insufficient cash | `:669`, scout `registry/wildlife.ts:49` | `INSUFFICIENT_FUNDS` with required/cash | Yes | Yes | Sell then retry |
| Habituation | `controlEfficacy` (`:274`) | efficacy decays and expires | Shown in status | Yes | Reinstall |
| Duplicate control | `:659` | `DUPLICATE_CONTROL` | Yes | Yes | Another control or wait |
| Scout on unseamed all-zero draw | no-op + `registry/wildlife.ts:101-102` | reports active despite no record | **Misleading** | Cash spent | None - WLD-goose-H1 |

## Invariants, durability and repeatability (stage 8)

- Caps 4/12, valid ids, day 1..365, values 0..1 (`invariants-extra.ts:521-550`).
- `field.wildlife` persists in `FieldState` (`state/field-state.ts:223`); age/elapsed use `yearIndex*365+day`, so controls and staleness survive phase/year boundaries (`wildlife.ts:280-286`,`543-545`).
- Pressure is year-addressed (`wildlife.ts:210-215`): a second season draws a fresh reproducible curve; controls persist and decay. Source-verified, not runtime-probed.
- Settlement: control and scout costs post once (`wildlife.ts:696-728`, `registry/wildlife.ts:74-95`); damage reaches yield/grade/NAV; standing feeds conduct scoring (`community.ts:1505`).

## Economics (source arithmetic, not a year run)

- Max single-species goose damage at pressure 1 = `0.03` -> 3,000 c/acre.
- `repellent` (900 c/acre, 0.38): max preventable 1,140 c/acre - positive only near pressure 1.
- `bird_netting` (3,400 c/acre, 0.7): max preventable 2,100 c/acre, below its own cost even at pressure 1.
- The guard computes with `min(0.18, 0.03 x 120) = 0.18` (`wildlife.ts:332-335`), so it prices netting at 12,600 c/acre preventable and can approve it. Effective damage days (band 30-210 intersect window 0-150) are exactly 120, so the exposure convention happens to match goose - but the cap-vs-band issue remains (WLD-goose-M1).
- Enhancement-pass qualifier: the 3,000 / 1,140 / 2,100 c/acre figures are **one-day** values at peak pressure; `seasonQualityIndex` averages daily quality (`phenology.ts:943-976`), so they are not season totals. The guard's 0.18 cap is reached at goose pressure 0.05, making `treat` a 0.270 threshold test (WLD-goose-M1 correction).

## Verdict

Stage 7: **partially functional** - five of seven failures specific/recoverable; all-zero scout misleading (High); out-of-season silent.
Stage 8: **partially functional / economics not established** - invariants and durability sound; repeatability source-supported but unprobed; control profitability not established.

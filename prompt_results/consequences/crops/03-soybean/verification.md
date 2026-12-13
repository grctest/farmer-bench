# Verification - soybean

Runtime behavior is **not re-probed**. No dispatcher probe, test, lint,
typecheck, `lat check`, full check chain or live model provider was run. All
checks below are source-derived or committed-artifact.

## Source-derived checks

| Check | Method | Result |
|---|---|---|
| Catalog identity | Read `catalog/data/crops/soybean.json` | GDD 10/30/1200, no vernalization; plant May 10-Jun 25, optimum May 20-Jun 5; harvest Sep 25-Nov 15; 70 bu/ac; 1,150 c/bu; 140,000 seeds/ac; 0.875 stand; N reference 30 / credit 40 lb/ac; flags row/stubble/pollination/storage |
| Storage-sensitive mirror | `catalog/crops.ts#STORAGE_SENSITIVE_CROP_IDS` vs catalog flags | `soybean` present; `parseCropCatalog` rejects drift |
| Specialty crop scope | `SPECIALTY_CROP_IDS` | Soybean is **not** specialty; programme gates come from `specialtyIdentity` records, not the specialty-crop list |
| Planting window authority | `timing-curves.ts#CALIBRATED_PLANTING_WINDOWS.soybean` | Optimum DOY 140-156; -0.4%/day 157-166; -1.2%/day from 167; 10 C soil gate |
| Final planting | `RMA_CROP_PROFILES.soybean.finalPlantingDay` | 166 (Jun 15); past it `finalPlantingCoverage` = `void_uninsured`, fitness x0.7 |
| Replant trigger | `REPLANT_TRIGGERS.soybean` | 65,000 threshold vs 135,000 target before DOY 161 |
| Flowering heat | `FLOWERING_HEAT_RULES.soybean` | >32 C at R1-R2 for >=4 hot days, 3%/day |
| Pollination | `bees.ts` | 0.25 hives/acre, light sensitivity 0.25; factor range 0.9625-1.0375 |
| Shatter | `calibrated-weather.ts#soybeanShatterBushelsPerAcre` + harvest floor | 0.5 bu/ac per point below 11%, factor floored at 0.5 |
| Legume credit | `crop-completion-harvest.ts` :617-640 | 40 lb/ac x 1.12085 = 44.834 kg/ha, half nitrate/half ammonium, no consecutive stack |
| Rotation bonus | `crop-quality.ts#refinedRotationQualityFactor` :664-669 | x1.02 after soybean for eligible successors (canola excluded); live at `agronomy.ts` :1992 |
| Harvest window gate | `registry-work-order-harvest.ts` :324-360 | Only dry_bean/sugar_beet/year_offset >= 1; soybean warning-only (SB-H1) |
| Unharvested markers | `field-history.ts` :710-714 | Only pumpkin/dry_bean; no soybean; planting-row writer uncalled (SB-H2) |
| Termination | `crop-completion.ts` :1721-1732 | Stand cleared with no cost/history (SB-M1) |
| IP premium inputs | `markets-specialty.ts` :1137-1390 | `passedSpec` from paperwork gates only; grade/moisture not required (SB-M2) |
| Zoned settlement | `crop-zone-commit.ts` :420-680 | Moisture/combine/disease/sprout/nutrients/legume credit present; soybean shatter and bee hazard absent (SB-M3) |
| Neighbour spread | `pests.ts#advancePestPressure`, agronomy callers | Per-field only; no adjacency caller (SB-L1) |

## Replay and year-boundary assertions (source-derived)

- Harvest completion requires the order's crop and acres to match the current
  stand (`crop-completion-harvest.ts` :366-372); after completion the stand is
  gone, so a replay throws instead of posting twice.
- The legume credit guard reads the pre-harvest last history row and the stand
  is cleared in the same transition; consecutive soybean cannot stack.
- The credit re-split preserves `nitrogenKgHa == nitrate + ammonium`
  (`state/invariants.ts#assertStateInvariants`).
- `combineLossApplied` is the single-writer marker for Night combine loss.
- The four-season history ring and the soil pool survive `advancePhase`
  rollover; no reset code was found.
- An unharvested soybean stand creates no lot and no credit, so it cannot mint
  phantom inventory or a phantom credit; it also earns no carryover penalty
  (SB-H2).

## Authorized probe evidence

None. No operator authorization was given for a fixed-seed dispatcher probe.

## Explicit non-re-probed statements

- Dispatcher success for plant/harvest/store/sell paths: not re-probed.
- End-to-end pollination yield effect: not re-probed.
- `realism_v1` pollination and late-autumn moisture seams: read in source, not
  executed.
- Two-season termination and NAV continuity: source-derived, not executed.

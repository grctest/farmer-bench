# Verification — hay windrow weather

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime **not re-probed**. No source, test, catalog, config or `lat.md` file was modified.

## What was verified (source-verified)

- Cut moisture is derived from seeded humidity, never a caller label.
- The Night pass cures windrows and spoils stored lots on separate RNG streams.
- The bale gate refuses hay above the severe-moisture threshold, enforces storage capacity, mints a provenance lot and caps combustion loss at 20%.
- Combustion risk is stamped from windrow moisture; losses post balanced ledger entries.
- `forageAlerts` and the cut window are exposed in observation.

## What was not verified

- No runtime probe, so no stage is `runtime-probed`.
- The season-level feed/cash delta of good vs bad curing.
- Whether the counterfactual harness can attribute the forage economics (it cannot for curing; only a sale-price proxy exists).

## Queries used

- `FORAGE_CROPS|FORAGE_STORAGE|advanceForageNight|applyForageWorkOrderCompletion|forageAlerts|bale|moisture|combustion` in `src/farmbench/engine/forage.ts`
- `advanceForageNight|forageAlerts|forageCutWindow` over `src/farmbench`
- `forage|hay|windrow|bale` in `lifecycle-drivers-environmental.ts`

## Evidence summary

| Claim | Class |
|---|---|
| Weather-derived cut moisture | source-verified |
| Real Night cure | source-verified |
| Bale gate + capped combustion | source-verified |
| Unreachable silage branch | source-verified |
| Season profit delta | not re-probed |

## Notes on prompt-note caveats

The prompt note "cuttable stands are narrower than public forage crop ids" is confirmed: `FORAGE_CROPS` publishes only `alfalfa` and `cover_mix`, while `COVER_FORAGE_STANDS` maps clover/vetch/cereal_rye onto the cover-mix profile. The "no forage counterfactual" caveat is partly stale: a hay sale lens exists, but no curing lens does.

## Enhancement pass (enh-006)

Every finding was re-derived from current source.

- Re-verified: `forage.ts:80-110` (`FORAGE_CROPS`, `isForageCropId`), `:415-474` (cut gate),
  `:476-566` (`beginForageCut`, weather-derived moisture at `:517-519`), `:569-597`
  (`advanceCuring`), `:680-874` (`advanceForageNight`, cut-day skip `:693-698`, spoilage
  `:702-729`, combustion `:734-781`), `:908-1101` (`baleForage`, wet gate, capacity, lot mint,
  storage cost), `:1595-1650` (`forageAlerts`); `lifecycle-drivers-environmental.ts:1512-1514`;
  `registry-work-order-forage.ts:34,271,347`; `observe.ts:544`; `observe-views.ts:3411`.
- Newly checked: the ledger side of the Night spoilage write-down (NEW-01) and the alert
  contract (NEW-02).
- Corrected: the README's "spoilage ... post real cash/loss" is imprecise - spoilage reduces
  inventory value but posts no ledger entry; combustion and emergency feed do post.
- Not re-verified: no seed-42 365-day run, no dispatcher probe - runtime not re-probed (fixed
  setup would be seed 42, current ruleset, "standard diversified farm", 365 days). The
  season-level feed/cash delta and the curing counterfactual remain unproven.
- Queries used (grep scoped to `src/farmbench`, include `*.ts`): `FORAGE_CROPS|FORAGE_STORAGE|
  advanceForageNight|advanceCuring|baleForage|beginForageCut|forageAlerts|moistureFactor|
  WET_BALING_SEVERE_MOISTURE_PCT|FORAGE_COMBUSTION_MAX_LOSS_SHARE|isForageCropId|
  forageCutBlockReason`; `consumeInventoryQuantity`; `58-forage-seed-byproduct-farmer|saleLens`.
  Docs re-read this pass: `lat.md/weather.md`, `lat.md/environmental-systems.md` and
  `prompts/environmental-prompts/56-hay-windrow-weather-farmer.md`; `lat.md/crops.md` was not
  re-read, the source symbols were checked directly instead.
- Evidence-class summary of the enhancement: all re-derivations are source-verified
  (file:line); no committed-artifact, runtime-probed or historical evidence was added.

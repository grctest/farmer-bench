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

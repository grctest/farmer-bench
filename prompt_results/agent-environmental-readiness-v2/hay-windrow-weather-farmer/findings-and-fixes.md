# Findings and fixes — hay windrow weather

Verdict **READY-WITH-GAPS**: the windrow→cure→bale→spoil/burn chain is live and weather-driven; coverage of crop ids and counterfactual evidence are missing.

## F1 [Medium] Cuttable stands are narrower than public forage ids

- **Where:** `src/farmbench/engine/forage.ts#FORAGE_CROPS` vs the forage handling profiles used by harvest/storage.
- **Why:** an agent can hold a forage-capable crop that the cut path refuses, with no priced alternate.
- **Fix:** extend the map to every crop with a forage profile, or refuse with an enabling alternate.
- **Evidence:** source-verified (map) + committed-artifact (prompt note).

## F2 [Medium] Night cure ignores humidity, heat and solar

- **Where:** `src/farmbench/engine/forage.ts#advanceForageNight` (constant drying term + rain).
- **Why:** every night cures the same, so weather beyond rain does not matter.
- **Fix:** scale drying by VPD (temperature/humidity) from `dailyWeather`, keeping the seeded stream.
- **Evidence:** source-verified.

## F3 [Medium] No forage counterfactual lens

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts#COUNTERFACTUAL_LENSES`.
- **Why:** the feed/cash benefit of curing vs. baling wet is unpublished.
- **Fix:** add a forced-rain `hay_dry_cured`/`hay_rained_on` pair with a NAV or feed metric, then regenerate the reference artifact.
- **Evidence:** source-verified (registry) + committed-artifact (baseline).

## F4 [Low] Bale handler should echo caller moisture/quality

- **Where:** `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries`.
- **Why:** the engine owns the windrow record, but the handler must not accept a caller label that contradicts it.
- **Fix:** reject or echo caller moisture/quality in `ignoredArgs`.
- **Evidence:** source-verified boundary (handler not fully read).

## F5 [Low] Combustion cap may under-price a bad bale

- **Where:** `FORAGE_COMBUSTION_MAX_LOSS_SHARE` (`src/farmbench/engine/forage.ts:146`).
- **Why:** a wet bale is capped, so baling wet can be cheaper than curing.
- **Fix:** add the bale-mustiness grade cap to the sale price (already exists in harvest-moisture helpers) so the wet bale is penalized at sale too.
- **Evidence:** source-verified.

## Verified working

- **source-verified** cut moisture is derived from seeded weather and catalog bands, not a caller label.
- **source-verified** the Night cure dries/rewets windrows, cuts quality and sets readiness.
- **source-verified** baling refuses severe-moisture hay and stamps a bounded combustion risk on a provenance lot.
- **source-verified** `forageAlerts` surfaces moisture and combustion risk before the cut/bale.
- **source-verified** the seam is optional so default hashes stay frozen.

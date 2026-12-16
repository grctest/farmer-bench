# Stage 3 - Storage conditions

## What works (source-verified)

- `dryStorageSuitability({moisturePct, tempC, humidityPct, days})` validates inputs and grades loss from warmth above 30 C, humidity above 65% and moisture above 18.6%, scaled by sqrt(days) and capped at 60%, projecting a grade after the holding period (crystallization if below 10 C and held > 90 days).
- `apiaryStorageQuality` turns conditions into grade, loss, price multiplier, crystallized flag and issues; `honeyGrade` grades from moisture, purity, crystallization, residue and smoke taint.
- Night settlement (`bees-winter-storage.ts#settleApiaryWinterAndStorage`) updates storage days/temperature/humidity with `advanceHoneyStorage` and applies the resulting grade to the lot.
- `manage_bees dry_storage` runs the same suitability and applies it on demand.

## Gaps for an agent

- **The on-demand storage action is caller-climate-driven and farm-wide.**
  `manageBeesStorage` reads moisture/purity/temp/humidity/days from the tool arguments (defaulting to the first honey colony), regrades *every* `honey_extracted` lot and revalues it, and writes the same climate to *every* apiary entry (High - the prompt's caveat).
- Cool storage crystallizes only after 90 days, so a short cold snap is harmless - good - but the crystallization threshold is a hard step (Low).

## Fix

Make `dry_storage` apply to a named lot/colony, reject caller climate in favour of persisted storage state (or echo it as ignored), and let the Night settlement be the only regrade/revalue authority.

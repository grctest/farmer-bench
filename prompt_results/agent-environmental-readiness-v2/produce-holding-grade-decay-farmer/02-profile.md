# Stage 2 — Profile

Question: does `produceHoldingProfileForCrop` select the right decay curve from the catalog rather than a caller label?

## What works

- **source-verified** `produceHoldingProfileForCrop(cropId)` reads the loaded grain-handling catalog for a row whose `crop_id` matches and whose `handling_class` is `produce`, returning its holding hours, temperature band and humidity band; it is a pure catalog read.
- **source-verified** `produceHoldingDays(cropId)` derives the holding window from `short_term_holding_hours.max` for the desk, so the readout and the Night loss share one profile.
- **source-verified** the caller passes the lot's persisted `storageQuality.cropId ?? productId`, not a user-supplied label.

## Gaps

- A crop without a `produce` handling-class row silently skips decay (`if profile === undefined return lot`), so a perishable with missing catalog metadata never rots.
- The profile is read from the process catalog at Night; there is no per-run override, which is correct but means a catalog edit changes stored-run behavior on replay with a different catalog hash (replay guard covers it).

## Fix

- Refuse at harvest to mint a produce lot without a produce profile (or stamp a labelled fallback), so silence is not immunity.

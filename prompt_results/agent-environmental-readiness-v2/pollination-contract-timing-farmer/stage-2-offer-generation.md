# Stage 2 — Offer generation (pollination-contract timing)

**Intent.** Are offers generated with real timing, and from what window?

**Source-verified chain.** `pollinationOffers` (`registry-apiary-contracts.ts:67`) filters fields by `pollinationSensitivity(stand.cropId) > 0` and computes `dailyGdd` from `gddForDay` with live `weatherForRunDay` (`:87-101`). Start/end offsets target 50 %/70 % of `stand.gddTarget` minus accrued GDD (`:102-116`); `stageForGdd` supplies `settlementRisk` text (`:117-138`). When any such field exists, offers are field-specific with `fieldId`, `cropId`, `acres`, `requiredHives = ceil(acres * requiredHivesPerAcre)` (`:184-199`). Only with no field match does it fall back to `nectar_season_start_day/end_day` from the apiary catalog (`:144-215`), marked `observationOnly` when the window has begun.

**Finding (Medium).** Offer IDs embed the computed `startDay-endDay` (`:186,204`), so as GDD accrues the same field-year produces a different ID. The previous ID then fails `accept_contract` and returns `STALE_OFFER` with a `freshOfferId` (`:330-348`) — functional recovery, but an agent that cached the first offer must retry, and a late acceptance can be refused with `POLLINATION_WINDOW_ELAPSED` (`:369-383`). **Fix:** make `offerId` stable per field-year and carry the shifting window in the payload.

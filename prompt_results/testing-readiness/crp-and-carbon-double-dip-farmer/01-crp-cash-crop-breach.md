# CRP cash-crop breach

Covers `lat.md/information-programs.md#Programs` and
`lat.md/finance-night.md#Transfers and compliance` (committed-artifact) against source
(source-verified).

## Payment path

`crpRentalNight` (`src/farmbench/engine/finance/transfers-night.ts:349`) runs on the
calibrated October sweep (legacy day 200 kept as an alias) behind a once-per-year marker.
For each `crp:<parcelId>` application it resolves the parcel and any conservation-restricted
lease, then calls `crpCoverCashCropBreached(state, parcelId)`.

## On breach

- the rental is **withheld** (the loop `continue`s before the posting);
- with an active lease, the lease clawback path applies; otherwise a 25,000-cent fine posts
  through `payOrAccrue` under a once key `settlement:crp-breach:<parcel>:<year>`;
- a `NOTICE-CRP-BREACH-<parcel>-<year>` notice records the reason;
- the parcel is **unenrolled** from the CRP application list.

## Observed outcome

Planting and harvesting a cash crop on CRP land pays no rental and costs the fine (or the
clawback). The breach cannot be repeated for a second payment because the parcel is
unenrolled.

# Stage 2 - Offer gate: list an offer, settle only against it

## Intended

An agent lists a custom-work offer, and settlement uses only that published rate and units.

## Source

- Listing: `post_custom_offer` (`tools/registry/finance.ts:2588-2630`) validates `offerId`, positive integer `rateCents`/`units`, dedupes on `custom_offer:<id>:<rate>:<units>:<licence>` in `programsState.applications`, optionally records `custom_work_licence`.
- Settlement `record_ancillary_income` (`finance.ts:2633+`) reads only `custom_offer:` entries from applications, finds the matching offerId, and uses its stored rate/units (`:2655-2710`).
- Caller `rateCents`/`units` are never used: they are collected into `ignoredArgs` (`:2712-2715`) and echoed in the response.
- `accept_custom_job` (`market-channels.ts:1405-1430`) settles through `custom-job-market.ts#acceptCustomJob`, which resolves a `publishedCustomJobOffer` and ignores caller rate/units entirely.
- Licence gate: an offer marked `licenceRequired` is refused without `custom_work_licence` (`finance.ts:2690-2700`, `custom-job-market.ts:360-370`).

## Assessment

Works: the offer list is the only rate source, and caller price/units are ignored (never posted). Ignoring rather than returning `VALIDATION_ERROR` is consistent with the `ignoredArgs` design. No finding.

Runtime: not re-probed.

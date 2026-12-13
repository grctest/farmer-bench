# Findings and fixes - negotiated-sale-and-lease marketer farmer

Fixed setup: seed `42`, ruleset `realism_v1`, scenario "standard diversified farm", horizon 365 days. Runtime not re-probed; findings source-verified.

Counts: Critical 0, High 1, Medium 0, Low 1.

## NEG-01 (High) - Lease negotiation cannot be opened, so negotiated rent never binds

- Evidence class: source-verified.
- Where: `src/farmbench/tools/registry/advanced-systems.ts#open_negotiation` (fair-price resolution, lines 420-446) and `#catalogSubjectMarkCents` (lines 121-153); `src/farmbench/tools/registry/leases.ts#settle_negotiated_lease` (parcel lookup, lines 605-618).
- Why: `catalogSubjectMarkCents` resolves inventory lots, crops, products and wage bands only. A lease subject is a parcel id (`home_place_40`, `river_bottom_80`, ...), which overlaps no crop or product id, so opening a lease session returns `VALIDATION_ERROR: no engine mark for negotiation subject`. Opening with a crop id instead succeeds but `settle_negotiated_lease` then looks that id up as a parcel and returns `UNKNOWN_PARCEL`. No other tool creates a `subjectKind: 'lease'` session. The lease half of the advertised strategy is dead even though the settlement handler, band clamp, identity gate and notices are implemented.
- Fix: add a `subjectKind === 'lease'` branch to `catalogSubjectMarkCents` that resolves the parcel from `catalog.parcels.parcels` and returns its published rent mark (e.g. the midpoint of the Story County band used by `clampLeaseRentPerAcreCents`, or a parcel-specific rent field). Keep `settle_negotiated_lease`'s parcel lookup as the single identity authority.
- Positive regression: `open_negotiation({subjectKind:'lease', subjectId:'river_bottom_80', profileId:<landlord>})` returns OK with a positive fair price, and after an accepted offer `settle_negotiated_lease` creates a lease with that parcel id, a unique lease id and notice day 185.
- Negative regression: an unknown subject id still returns VALIDATION_ERROR, and a caller `fairPriceCents` is still ignored.

## NEG-02 (Low) - Accepted sessions never go stale before settlement

- Evidence class: source-verified.
- Where: `src/farmbench/engine/negotiation.ts#expireNegotiationSession` (only `status === 'open'`), `#isExpired`; settlement handlers in `advanced-systems.ts` and `leases.ts`.
- Why: acceptance is terminal for the session status, and the Night sweep never expires an accepted session. `settle_negotiated_sale`/`settle_negotiated_lease` therefore accept a quote agreed in an earlier season. The sale is partly protected by the current-mark band check, but the lease has no equivalent check beyond clamping rent to the band, so an old agreed rent can bind a new lease.
- Fix: record `acceptedYearIndex/Day` on the session and refuse settlement after `profile.expiry_days` (or at the next year boundary) with a code that names `reopen_negotiation` as the enabling tool.
- Positive regression: an accepted lease session from a prior year is refused at settlement with the enabling tool, and reopen creates a fresh session.
- Negative regression: a same-day accepted session settles normally.

## Prior F108 items

- Reservation redaction, Night expiry sweep and ignored caller fair price/standing/price/reserve are present and not re-reported.
- F108-01 (relationship factor fixed at open) is resolved: conceded rounds update `relationshipScore`/`relationshipFactor` (`negotiation.ts:463-476`).

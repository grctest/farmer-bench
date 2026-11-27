# Rent authority

**Verdict: PARTIAL.** `renegotiateLeaseRent` bounds a caller-supplied rent, but the public `plan_succession`-style lease tool surface has no mutation caller for the result; the helper is a priced advisory with a hard clamp.

## Design intent

[[lat.md/land-water.md#Leases]] names `renegotiateLeaseRent` as the authority for rent changes and notes only fixed, flex, 50/50 crop-share and per-acre/per-AUM grazing contracts are allowed. [[enterprise-economics#Options and negotiation]] documents the same "engine mark, caller cannot set price" posture for negotiation.

## Source trace (source-verified)

- `src/farmbench/engine/lease-engine.ts:899` `renegotiateLeaseRent(input)` validates positive whole-cent current rent (`:906-911`), positive acres (`:912-914`), finite landlord score (`:915-917`).
- `:918-923` clamps the commodity cycle, clamps the score to `[0,100]`, and computes `fair = round(round(current × cycle) × (1 + (50 − score)/1000))`; `minimum = 0.9 × fair`, `maximum = 1.1 × fair`.
- `:924-931` default request is the fair rent; an explicitly supplied `requestedAnnualRentCents` must be finite and positive or the helper throws `RangeError`.
- `:938-947` a request below the floor is refused with `reason: 'BELOW_FLOOR'`, `accepted:false`, and `newAnnualRentCents` left at the current rent.
- `:949-958` a request above the ceiling is **accepted but clamped**: `reason: 'ABOVE_FAIR'`, `newAnnualRentCents = maximumAnnualRentCents`.
- `:960-971` an in-range request is applied verbatim (`ACCEPTED`, or `UNCHANGED` when equal to current).
- `:975` `RENT_RENEGOTIATION_EXPIRY_DAYS = 14`; `:978` `rentRenegotiationDeadline` bounds an open request in absolute days.
- `src/farmbench/engine/lease-engine.ts:1477` a renegotiation caller resolves `landlordReputationKey` and at `:1499` adjusts reputation, so standing moves with the request.

## Observed state changes / rejection codes (source-derived)

- An inflated caller rent cannot mint rent: the helper's returned `newAnnualRentCents` never exceeds `1.1 × fair`. A deflated rent is refused rather than discounted.
- **No direct tool mutation found**: a repository-wide scan finds `renegotiateLeaseRent` only at its definition (`:899`) and at `:1477` (engine caller inside `lease-engine.ts`), with no `tools/registry/**` import. The agent cannot actually call this authority through a registered tool; it must go through the negotiation/auction surface. This is a reachability finding, not an authority bypass.
- Score effect: rent enters `contractedLeaseRentCents` (`scoring.ts:1146`), so a clamped rent keeps the liability truthful.

## Assessment

Rent authority holds in the engine maths. The gap is reachability: the prompt expects `renegotiateLeaseRent` to reject or bound a caller value **as a tool**, but there is no public tool entry for it. Record as Medium (discoverability) rather than a silent overpayment.

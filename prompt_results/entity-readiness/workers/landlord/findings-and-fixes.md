# Findings and fixes - landlord

All findings **source-verified** (seed 42, current ruleset, canonical opening, 365-day horizon; no
runtime probe). Summary: **0 Critical · 0 High · 2 Medium · 3 Low**.

---

## LL-01 (Low) - The audit contract's "no named landlord ID" premise is stale

- Evidence: `landlord-hansen` exists in catalog/data/community/landlords.json:3-8, is loaded by
  [[src/farmbench/catalog/community.ts#loadCommunityCatalog]] (9-66), is the default lessor in
  `create_lease` (registry/leases.ts:452-465), and is the key resolved by
  [[src/farmbench/engine/reputation.ts#landlordReputationKey]] (165-189).
- Impact: a reader of the prompt would conclude the lessor is abstract when it is named.
- Fix: update the audit contract / docs to state the named lessor exists; no source change.
- Positive regression: a lease with no `landlordId` shows `landlord-hansen` on the agreement.
  Negative regression: an unknown id is refused `UNKNOWN_LANDLORD`.

## LL-02 (Medium) - Grazing and crop-share forms lose their defining terms in `create_lease`

- Evidence: `create_lease` writes `createLeaseAgreement({ structure, ... })` with no
  `animalUnitMonths`, `rateCentsPerAum` or `pastureFieldId`, and always adds a plantable crop field
  (registry/leases.ts:466-535); [[src/farmbench/engine/lease-engine.ts#leaseStructureSettlement]]
  returns the annual rent for both `fixed` and `grazing` (566-572); the crop-share share is not a
  lease field and settlement uses the global 50/50 (`CROP_SHARE_FIFTY_FIFTY_PCT`, 1287-1310).
- Impact: choosing `grazing` or `crop_share` at the public tool yields the fixed-rent behaviour with
  a different label.
- Fix: in `create_lease`, branch on structure - for `grazing` require AUMs and set
  `animalUnitMonths`/`rateCentsPerAum`/`pastureFieldId` (no crop field; a pasture field instead),
  and for `crop_share` persist `landlordSharePct` on the agreement and read it in `settleDueCropShare`.
- Positive regression: a grazing lease charges AUMs x rate and creates a pasture; a 50/50 crop-share
  and a 40/60 crop-share settle differently. Negative regression: a fixed lease is unchanged.

## LL-03 (Medium) - The landlord's accept/counter/refuse is made by the agent

- Evidence: `decide_rent_renegotiation` takes a caller `decision` (`accept`/`refuse`) and applies it
  (registry/land-auctions.ts:789-865); the Night sweep only expires pending requests
  (`expireRentRenegotiations`, lease-engine.ts:1812-1846). No seeded landlord decision exists.
- Impact: a rent cut is self-approved - the counterparty has no autonomy, so standing only gates the
  size of the discount the agent grants itself.
- Fix: on `negotiate_lease`, resolve a seeded landlord counter-offer in the Night pass from standing
  (accept/counter/refuse with the 8% reservation spread) and make `decide_rent_renegotiation` the
  agent's response to that offer, not both sides.
- Positive regression: low standing gets a refusal or a smaller counter; high standing gets the
  full discount. Negative regression: the deadline still expires the request.

## LL-04 (Low) - A negotiated lease is always `fixed`

- Evidence: `settle_negotiated_lease` calls `createLeaseAgreement({ ..., structure: 'fixed', ... })`
  (registry/leases.ts:640-660); the negotiation session has no structure field.
- Fix: carry the chosen structure on the session (or a tool argument) and pass it through.
- Positive regression: a negotiated crop-share lease persists `structure: 'crop_share'`.
  Negative regression: the default stays `fixed`.

## LL-05 (Low) - Named lessor identity is cosmetic

- Evidence: the `landlords.json` row has only `id`, `name`, `acres`; the negotiation profile is selected globally by `counterparty_kind` (advanced-systems.ts:370-380; profiles.json:35).
- Impact: `landlord-hansen` and the abstract `landlord` key behave identically.
- Fix: allow per-lessor profile/pricing overrides keyed by landlord id, or document the single global profile.
- Positive regression: two lessors can offer different profiles. Negative regression: the default remains `neg-landlord-standard`.

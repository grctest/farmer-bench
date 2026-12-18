# Findings and fixes

Every finding is **source-verified** unless stated otherwise. None is
`runtime-probed`: no dispatcher probe was authorized. Committed artifacts are
cited only as context; they are not proof of current runtime behaviour.

Severity scale: **Critical** (core-loop blocker, state corruption, harness crash
or money mint), **High** (advertised capability dead, materially misleading,
economically exploitable or major compliance gap), **Medium** (partial mechanic,
hidden state or material agent friction), **Low** (localized schema/document/helper
drift).

Context for every finding: seed `1` (declared, not run), ruleset `realism_v1`,
opening `standard`, horizon 365 days / 1,460 ticks.

---

## PTF-01 — Ending a lease stops the rent but never releases the land

**Severity:** Critical. **Evidence class:** source-verified.

**Claim.** `terminate_lease` and the day-185 termination branch mark the agreement
terminated and stop rent, but the leased `LandParcelState` and the materialized
field remain in state and stay fully farmable. The parcel can never be re-leased,
bought or sold.

**Evidence.**
- `src/farmbench/tools/registry/leases.ts#leasesToolEntries` (`terminate_lease`,
  order 29.8): returns changes to `leases`, `programsState`, `scheduled`,
  `notices` only.
- `src/farmbench/engine/lease-engine.ts#renewLeasesOnNoticeDay`: sets
  `terminated: true` on a timely notice; never touches `land.parcels`/`fields`.
- `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight`: `if
  (agreement.terminated) continue;`.
- `src/farmbench/engine/lease-engine.ts#leaseRightsForTerm`:
  `possessionThroughTerm = !agreement.terminated`, so the engine already says
  possession ended; no tool consults it (PTF-18).
- `src/farmbench/engine/state/invariants.ts#assertLand` never requires a leased
  parcel to have an active lease.
- `create_lease` / `bid_on_land_auction` refuse `ALREADY_HELD`; `sell_land`
  refuses leased tenure.

**Economic path.** Day 1: `create_lease` (no cash/credit gate, PTF-06), then
`terminate_lease` before Night → no day-1 or day-215 rent, field retained all
season. Repeat over the catalog. Also: terminate after the day-275 CRP sweep, or
exit by notice at day 185 and skip the second installment.

**Fix.** Add `releaseLeaseHoldings(state, agreement)` in
`src/farmbench/engine/lease-engine.ts` that removes the leased parcel row and the
field tracked on the agreement (add `fieldId` to `LeaseAgreement`), or opens a
bounded possession window and refuses field work after it. Call it from
`terminate_lease`, the termination branch of `renewLeasesOnNoticeDay`, and lease
expiry. Add an invariant in `src/farmbench/engine/state/invariants.ts#assertLand`:
a `tenure: 'leased'` parcel must have an active lease. Prorate final rent through
possession end.

**Regression scenarios.**
- Positive: lease a parcel, farm it, terminate; the parcel leaves `land.parcels`,
  the field is no longer plantable, and final rent is prorated or fully posted.
- Negative: terminating a grazing lease bound to an owned field keeps the owned
  field and its crop; only the pasture assignment is released.

---

## PTF-02 — Share leases post no rent unless the agent chooses to pay

**Severity:** High (Critical if share structures become expressible, PTF-03).
**Evidence class:** source-verified.

**Claim.** `flex` and `crop_share` leases are excluded from automatic rent, from
the payable wall and from NAV. No Night pass creates a settlement. If the agent
schedules one, crop-share has no floor and can be discharged with one bushel;
flex can be double-charged by scheduling twice.

**Evidence.**
- `src/farmbench/engine/lease-engine.ts#payableLeaseInstallmentCents`: returns 0
  for `flex`/`crop_share`.
- `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems`:
  `if (structure === 'flex' || structure === 'crop_share') continue;`.
- `src/farmbench/engine/scoring.ts#contractedLeaseRentCents`: skips both.
- `src/farmbench/engine/lease-engine.ts#settleDueCropShare`: only scheduled
  items; crop-share landlord share is 50% of delivered revenue with no floor;
  flex is floored at annual rent but each scheduled item settles separately.

**Fix.** Make the share obligation engine-driven: at the term's rent day (or
harvest), auto-settle at least the annual-rent floor for flex and the landlord
share of attributable production for crop-share; or require settlement before
harvest/sale on the leased field. Enforce one settlement per lease/year. Include
the projected landlord amount in `contractedLeaseRentCents` and the wall.

**Regression scenarios.**
- Positive: a flex lease with no agent settlement posts at least the annual rent.
- Positive: one crop-share settlement posts 50% of delivered revenue and consumes
  the reserved bushels.
- Negative: a second flex settlement in the same lease-year cannot post the
  annual rent twice.
- Negative: a one-bushel crop-share delivery cannot discharge the season.

---

## PTF-03 — `create_lease` schema omits the honoured `structure` argument

**Severity:** High. **Evidence class:** source-verified.

**Claim.** The handler reads `structure`, but the exported schema does not admit
it; it does admit `annualRentCentsPerAcre`, which the handler only echoes.
Because no other creator makes share leases, the flex/crop-share loop is not
expressible by a schema-driven agent.

**Evidence.** `src/farmbench/tools/registry/leases.ts#leasesToolEntries` line
~447 (`stringArg(input,'structure')`); `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`;
`src/farmbench/tools/registry.ts#withRequiredArgs`; `input-schema-fallbacks.json`
`tools.create_lease` (has `annualRentCentsPerAcre`, no `structure`);
`settle_negotiated_lease` and `bid_on_land_auction` hard-code `fixed`, and
`lease_pasture` hard-codes `grazing`.

**Fix.** Add `structure` (enum `fixed|flex|crop_share|grazing`) to
`tools.create_lease` or a `HANDLER_ARG_KEY_MAPS` entry in
`src/farmbench/tools/input-schema-fallbacks.ts`; drop `annualRentCentsPerAcre`
from the provider table or keep it only as an echoed key.

**Regression scenarios.**
- Positive: `create_lease structure=crop_share` succeeds from the exported schema
  and `get_lease_status` shows `crop_share`.
- Negative: an unknown structure returns `VALIDATION_ERROR`; a duplicate parcel
  lease returns `PARCEL_ALREADY_LEASED`.

---

## PTF-04 — `decide_rent_renegotiation` cannot express its decision

**Severity:** High. **Evidence class:** source-verified.

**Claim.** Neither provider nor dispatch schema admits `decision`/`answer`, so
the handler can never receive `accept` or `refuse`; every request only expires.

**Evidence.** `src/farmbench/tools/registry/land-auctions.ts#landAuctionsToolEntries`
order 108.5 (`stringArgAny(input,'decision','answer')`); no schema; no entry in
`src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS`; `decision`/`answer` absent
from `input-schema-fallbacks.json` `all` and from `COMMON_TOOL_ARG_KEYS`;
`src/farmbench/runner/tool-validation.ts#validateToolArgs` enforces the closed
leases migration schema, which has no such property.

**Fix.** Add `decide_rent_renegotiation: [['requestId','id'],['decision','answer']]`
to `REQUIRED_TOOL_ARGS` and add `decision`/`answer` to the validation key set (or
a per-tool fallback entry).

**Regression scenarios.**
- Positive: a pending request can be accepted or refused once, and rent changes
  only on accept.
- Negative: an expired or already-decided request cannot move rent.

---

## PTF-05 — Negotiated total rent is applied as a per-acre rate

**Severity:** High. **Evidence class:** source-verified.

**Claim.** Lease negotiation marks and offers are total annual cents
(`acres × rent/ac`), but `settle_negotiated_lease` clamps the agreed total as a
per-acre rate and then books `acres × clamped`. A negotiated discount can
multiply the rent by the acreage.

**Evidence.**
- `src/farmbench/tools/registry/advanced-systems.ts#catalogSubjectMarkCents`
  (lease branch): `Math.round(parcel.acres * catalogLeaseRentPerAcreCents(...))`.
- `src/farmbench/tools/registry/advanced-systems.ts#negotiationToolEntries`
  (`open_negotiation`, `make_negotiation_offer`) compare offers to that total.
- `src/farmbench/tools/registry/leases.ts#leasesToolEntries`
  (`settle_negotiated_lease`): `clampLeaseRentPerAcreCents(agreedPriceCents)`.

**Worked example.** `hill_quarter_160`: fair mark 3,920,000 c. Negotiated
3,800,000 c → clamped to 33,000 c/ac → booked 5,280,000 c (+34.7%).

**Fix.** Convert to a per-acre rate before clamping
(`clampLeaseRentPerAcreCents(Math.round(agreedPriceCents / parcel.acres))`) or
keep negotiation in per-acre units; echo the unit in the result.

**Regression scenarios.**
- Positive: a discounted total books exactly the agreed total.
- Negative: caller `leaseId`/`parcelId` cannot change the session subject or the
  agreed price.

---

## PTF-06 — Lease acquisition has no cash, credit, standing gate or cap

**Severity:** High. **Evidence class:** source-verified.

**Claim.** Lease creators post no cash, check no credit or landlord standing, and
cap neither active leases nor acres. `create_lease` also ignores auction windows,
so the auctioned parcels can be leased directly at the band floor on any day.

**Evidence.** `src/farmbench/tools/registry/leases.ts#leasesToolEntries`
(`create_lease`, `lease_pasture`), `src/farmbench/tools/registry/land-auctions.ts#landAuctionsToolEntries`
(rent branch has no cash check). `catalogLeaseRentPerAcreCents` clamps to
`LEASE_RENT_PER_ACRE_BAND_CENTS` (24,500–33,000). Rent only posts on days 1/215.

**Fix.** Gate acquisition on landlord standing and a credit/cash check (or a
deposit), enforce a lease/acres cap, and either route direct leases through the
auction or share one reserve authority.

**Regression scenarios.**
- Positive: a lease is granted only with adequate standing/credit, and rent is
  charged from the start date.
- Negative: a caller cannot set per-acre rent.

---

## PTF-07 — Mid-year leases skip past installments and leave a phantom overdue wall

**Severity:** Medium. **Evidence class:** source-verified.

**Claim.** A lease created after a rent day never pays that installment, but the
payable wall lists it as overdue forever because its once key cannot exist. NAV
excludes it. The first term is therefore partly free, and terminal NAV omits the
next installment due immediately after the horizon.

**Evidence.** `src/farmbench/tools/registry/leases.ts#leasesToolEntries`
(`create_lease` stores no start date); `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight`
(exact-day check); `#upcomingObligationItems` (`pastUnpaid` from missing once
keys); `src/farmbench/engine/scoring.ts#contractedLeaseRentCents`.

**Fix.** Persist `startYearIndex`/`startDay` on `LeaseAgreement`, accrue or
prorate from it, settle any unpaid current-term installment on Night, and list
wall items only from the start date.

**Regression scenarios.**
- Positive: a lease on day 100 posts a prorated or full first rent and no phantom overdue row.
- Negative: a settled installment disappears from the wall.

---

## PTF-08 — Acquired fields are whole-field shells

**Severity:** Medium. **Evidence class:** source-verified.

**Claim.** Fields materialized by `create_lease`, `settle_negotiated_lease`,
`lease_pasture`, `bid_on_land_auction` and `buy_land` have no zones, grid
reference, zone soils, microclimate, parcel features or setbacks. They miss grid
truth, zone-scoped tools, and can disagree with the irrigation gate.

**Evidence.** `src/farmbench/engine/scenario.ts#buildStartingState` (opening field);
`src/farmbench/tools/registry/leases.ts#leasesToolEntries`;
`src/farmbench/tools/registry/land-auctions.ts#fieldForParcel`;
`src/farmbench/engine/spatial/grid-tick.ts#gridTickEnabled`;
`src/farmbench/engine/water-operations.ts#servicePivot`;
`src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection`;
`src/farmbench/engine/weather.ts` (microclimate fallback).

**Fix.** One shared `materializeLeasedField` using
`buildOpeningStripZonesForField` + `attachRealismZonesToField` +
`openingZoneSoilsForField` + `microclimateForIdentity` +
`withFieldSetbacks(field, fieldSetbackDistancesFromFeatures(features))`, called by
every creator.

**Regression scenarios.**
- Positive: a leased field has 1–6 zones, a grid reference, microclimate and setbacks, and zone planting succeeds.
- Negative: a legacy zone-less field still supports whole-field planting.

---

## PTF-09 — Unbound `lease_pasture` writes an empty parcel id

**Severity:** Medium. **Evidence class:** source-verified.

**Claim.** `parcelId = boundField?.parcelId ?? stringArgAny(...) ?? 'GRAZING-…'`:
`stringArgAny` returns `''`, so the last fallback never runs and an empty parcel id is persisted. The provider schema also omits `parcelId`.

**Evidence.** `src/farmbench/tools/registry/leases.ts#leasesToolEntries` lines
~1476–1479; `src/farmbench/tools/registry-types.ts#stringArgAny`;
`src/farmbench/engine/state/invariants.ts#assertLand`.

**Fix.** Resolve the optional argument with a length check and a real default
(e.g. `PASTURE-<leaseId>`); add `parcelId` to the fallback key table.

**Regression scenarios.**
- Positive: unbound pasture lease creates `PASTURE-1` and a matching field.
- Negative: a second active pasture lease on the same field is refused.

---

## PTF-10 — `inspect_pivot` stamps caller uniformity and frees clogs

**Severity:** Medium. **Evidence class:** source-verified.

**Claim.** A caller-supplied `uniformityPct` becomes persisted `pivotUniformityPct`, which irrigation settlement reads; `service: true` clears clogs at no cost.

**Evidence.** `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`
(order 15.16); `src/farmbench/engine/water-rights.ts#pivotUniformityFactor`;
`src/farmbench/engine/water-operations.ts#servicePivot` charges 6,000 c.

**Fix.** Derive uniformity from a metered reading and a priced inspection/service;
echo the caller value in `ignoredArgs`.

**Regression scenarios.**
- Positive: a paid service changes uniformity; a metered reading is stamped.
- Negative: `uniformityPct: 100` with no evidence leaves state unchanged.

---

## PTF-11 — Rent renegotiation is self-dealt and repeatable

**Severity:** Medium (latent while PTF-04 blocks the decision). **Evidence class:** source-verified.

**Claim.** The agent creates the request and decides it; each accept can cut rent to 0.9 × fair and raises landlord standing +1. `lastRenegotiatedYearIndex`/`Day` are written but never read, so cycles repeat in one year and compound. Rent is not re-clamped to the published band.

**Evidence.** `src/farmbench/tools/registry/land-auctions.ts#landAuctionsToolEntries`
(108/108.5); `src/farmbench/tools/registry/community.ts#communityToolEntries`
(`negotiate_lease` 89); `src/farmbench/engine/lease-engine.ts#renegotiateLeaseRent`,
`#decideRentRenegotiationForState`, `#withLeaseAnnualRent`.

**Fix.** Engine-side (seeded) landlord decision or separate counterparty authority;
one request per lease-year; clamp to `LEASE_RENT_PER_ACRE_BAND_CENTS`; no standing
reward for accepting a tenant's own lower number.

**Regression scenarios.**
- Positive: one request per year is decided by the engine, and rent moves once.
- Negative: a second accept in the same year cannot lower rent again.

---

## PTF-12 — No clean renewal; continuation pays a compounding 5% uplift

**Severity:** Medium. **Evidence class:** source-verified.

**Claim.** A timely notice terminates; to continue, the tenant must miss the notice and pay `MISSED_NOTICE_RENT_UPLIFT_PCT` (5%) on renewal, which compounds each year. Below landlord score 15 with no notice, neither renewal nor termination runs (holdover).

**Evidence.** `src/farmbench/engine/lease-engine.ts#renewLeasesOnNoticeDay`,
`#leaseRenewalTerms`, `#MISSED_NOTICE_RENT_UPLIFT_PCT`,
`src/farmbench/engine/lease-shared.ts#leaseRenewsAutomatically`.

**Fix.** Add an explicit renew action or separate termination and renewal notices;
apply uplift only when the landlord actually raises terms.

**Regression scenarios.**
- Positive: a renewing tenant keeps the same rent without the uplift.
- Negative: a late notice still rolls the term with the published penalty.

---

## PTF-13 — Fractional lease acres/bids can raise a harness error

**Severity:** Medium. **Evidence class:** source-verified.

**Claim.** `create_lease` accepts any finite positive acres, but
`createLeaseAgreement` throws `RangeError` when `acres × rent` is not a safe
integer; `classifyToolError` turns that into `HARNESS_ERROR` (a non-rankable
attempt) instead of a validation rejection. `bid_on_land_auction` has the same
shape for a non-integral per-acre bid.

**Evidence.** `src/farmbench/tools/registry/leases.ts#leasesToolEntries` lines
~419–426; `src/farmbench/engine/lease-engine.ts#createLeaseAgreement`;
`src/farmbench/tools/tool-codes.ts#classifyToolError`.

**Fix.** Round or reject the derived rent at the handler with a typed
`VALIDATION_ERROR`, or catch `RangeError` from `createLeaseAgreement` and return a
validation result.

**Regression scenarios.**
- Positive: `acres = 1.333` books a rounded safe rent.
- Negative: a non-representable rent returns `VALIDATION_ERROR`, never `HARNESS_ERROR`.

---

## PTF-14 — A tenant cannot enroll its leased parcel in CRP

**Severity:** High. **Evidence class:** source-verified.

**Claim.** `enroll_crp` needs `leaseId` for a leased parcel, but the exported schema does not admit it; the pure tenant's only land is leased. `crpRentalNight` also pays the tenant with no rent linkage.

**Evidence.** `src/farmbench/tools/registry/leases.ts#leasesToolEntries`
(`enroll_crp` reads `leaseId`; leaseId absent from the fallback table);
`src/farmbench/engine/finance/transfers-night.ts#crpRentalNight`.

**Fix.** Add `leaseId`/`lease_id` to the `enroll_crp` fallback surface and required
alternatives for leased parcels; gate the rental on an active lease and rent
status.

**Regression scenarios.**
- Positive: a leased `program_eligible` parcel enrolls and receives one CRP payment.
- Negative: a cash-cropped CRP parcel is withheld and unenrolled.

---

## PTF-15 — `close_program_documents` cannot express `documents`

**Severity:** Medium. **Evidence class:** source-verified.

**Claim.** `documents`, `requiredDocuments` and `references` are read by the handler but absent from the exported provider schema, so a schema-driven agent cannot express the filing payload.

**Evidence.** `src/farmbench/tools/registry/programs.ts#programsToolEntries`
(27.4); `input-schema-fallbacks.json` has no `close_program_documents` entry;
`COMMON_TOOL_ARG_KEYS` lacks those keys. The broad dispatch vocabulary accepts
them because other tools declare them, so this is a provider-surface gap rather
than a boundary rejection.

**Fix.** Add a per-tool fallback entry with `documents`, `requiredDocuments` and
`references`, or declare a hand-written schema.

**Regression scenarios.**
- Positive: closing with a filed document list records the closure marker.
- Negative: closing without a current-year acreage report returns `MISSING_DOCUMENT`.

---

## PTF-16 — Crop-share payable wall shows gross revenue

**Severity:** Medium. **Evidence class:** source-verified.

**Claim.** The scheduled crop-share item stores gross revenue as `amountCents`; the Night pass pays the landlord 50%. The wall therefore shows roughly twice the payable. Flex rows show only the base rent.

**Evidence.** `src/farmbench/tools/registry/leases.ts#leasesToolEntries`
(`settle_crop_share` scheduled item); `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems`;
`src/farmbench/engine/lease-engine.ts#pendingLeaseSettlements` (correct projection).

**Fix.** Project landlord cents for `CROP_SHARE_KIND` rows in
`upcomingObligationItems`, reusing the `pendingLeaseSettlements` logic.

**Regression scenarios.**
- Positive: the wall row equals the landlord posting.
- Negative: a blocked settlement shows a block reason rather than a payable.

---

## PTF-17 — `noticeMissed` reported too early

**Severity:** Low. **Evidence class:** source-verified.

**Claim.** `noticeMissed` is true whenever `noticeFiledDay` is absent, including day 1 and just after a renewal; `upcomingRent[].unpaid` is a static day comparison.

**Evidence.** `src/farmbench/tools/registry/leases.ts#leasesToolEntries`
(`leaseNoticeStatus`, lines ~220–257).

**Fix.** Compare the absolute day with the term deadline from
`noticeYearIndex`/`renewalYearIndex`; derive unpaid from once keys.

**Regression scenarios.**
- Positive: day 10 with no notice reports `noticeMissed: false`.
- Negative: day 186 with no notice reports true.

---

## PTF-18 — Possession helpers without a production caller

**Severity:** Low. **Evidence class:** source-verified.

**Claim.** `leaseRenews` (engine/leases.ts) and `leaseTermWindow`,
`leaseNoticeSchedule`, `leaseRightsForTerm`, `leaseTerminatedByNotice` (engine)
have no caller outside public exports; the possession model they express is not
enforced anywhere.

**Fix.** Wire `leaseRightsForTerm` into field-work possession gates (see PTF-01),
or stop presenting them as the live loop.

**Regression scenarios.**
- Positive: a terminated lease's possession gate refuses field work.
- Negative: a public helper export remains callable without changing state.

---

## PTF-19 — The home-place rent auction is unwinnable

**Severity:** Low. **Evidence class:** source-verified.

**Claim.** `auction_home_place_rent` targets `home_place_40`, always held by the starting lease; after a buyout it is owned. `bid_on_land_auction` always returns `ALREADY_HELD`.

**Evidence.** `src/farmbench/catalog/data/land-auctions/auctions.json`;
`src/farmbench/tools/registry/land-auctions.ts#landAuctionsToolEntries`.

**Fix.** Model it as a lease renewal of the existing tenant term, or remove it.

**Regression scenarios.**
- Positive: every catalog lot either settles or is removed.
- Negative: an already-held lot refuses without moving cash.

---

## PTF-20 — `settle_negotiated_lease` drops `parcelId` silently

**Severity:** Low. **Evidence class:** source-verified.

**Claim.** The per-tool table advertises `parcelId`, but the handler uses only the session subject and neither reads nor echoes the caller value.

**Evidence.** `src/farmbench/tools/registry/leases.ts#leasesToolEntries`
(28.5); `src/farmbench/runner/tool-validation.ts#unsupportedToolArgs` only checks
provider-declared keys.

**Fix.** Echo it in `ignoredArgs` or remove it from the table.

**Regression scenarios.**
- Positive: passing `parcelId` returns it in `ignoredArgs` and never overrides the session.
- Negative: an unrelated parcel cannot be leased through the session.

---

## PTF-21 — Inconsistent lease-binding authority

**Severity:** Low. **Evidence class:** source-verified.

**Claim.** `hasLeaseBindingAuthority` guards `create_lease`,
`settle_negotiated_lease` and the renegotiation tools, but not
`bid_on_land_auction`, `lease_pasture`, `buy_land` or `sell_land`.

**Evidence.** `src/farmbench/tools/registry-types.ts#hasLeaseBindingAuthority`;
the respective handlers.

**Fix.** Apply the same owner-only gate (or a documented narrower policy) to
every land-tenure verb.

**Regression scenarios.**
- Positive: the owner can bid and lease pasture.
- Negative: a non-owner `managerId` is refused `UNAUTHORIZED_BINDING` on all of them.

---

## PTF-22 — `get_run_config` omits run identity

**Severity:** Low. **Evidence class:** source-verified.

**Claim.** The report returns `configId`, difficulty, observability,
perturbation and `runConfig`, but no horizon, opening scenario or ruleset id, so
the agent cannot confirm the 365-day horizon or that it is on `standard`.

**Evidence.** `src/farmbench/tools/registry/foundation.ts#foundationToolEntries`
(`runConfigReport`, lines ~903–912).

**Fix.** Add `horizonDays`, `openingScenarioId` and `rulesetId` to the report.

**Regression scenarios.**
- Positive: the report states 365 days and `standard`.
- Negative: no seed or hidden state is disclosed.

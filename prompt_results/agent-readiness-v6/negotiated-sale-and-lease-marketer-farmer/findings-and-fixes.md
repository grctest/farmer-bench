# Findings and fixes

Re-derived on 2026-12-28 from current `src/farmbench/` source. Evidence class is
`source-verified` throughout; no fixed-seed dispatcher probe was executed.

## Resolved from the prior pass

### NEG-01 — Lease negotiation could not be opened (resolved)

**Historical:** the prior report marked lease negotiation opening as unavailable
because `catalogSubjectMarkCents` had no lease branch.

**Current source status: resolved.**  
`src/farmbench/tools/registry/advanced-systems.ts#catalogSubjectMarkCents`
now checks `subjectKind === 'lease'`, resolves the catalog parcel, and returns
`parcel.acres * catalogLeaseRentPerAcreCents(state, parcel)` (lines 165–174).
`open_negotiation` accepts `subjectKind: 'lease'` at lines 415–416 and calls
`createNegotiationSession` at lines 492–505.

This is an **economic** bug, not an opening-reachability bug: the branch now
computes an annual total while `settle_negotiated_lease` consumes it as a
per-acre rent (NEG-03 below).

## Open findings

### NEG-03 — Critical — negotiated lease rent is unit-mismatched and double-scaled

**Exact source owner:** `src/farmbench/tools/registry/leases.ts#settle_negotiated_lease`
(lines 763–784), using `src/farmbench/engine/lease-engine.ts#clampLeaseRentPerAcreCents`
and `src/farmbench/engine/lease-engine.ts#createLeaseAgreement`.

**Evidence:** `source-verified`.

**Finding:** the lease negotiation mark is an **annual total**:
`catalogSubjectMarkCents` returns
`parcel.acres * catalogLeaseRentPerAcreCents(...)`
(`advanced-systems.ts:165-174`), and `negotiationAgreedPriceCents` is therefore
an annual-total-like value. `settle_negotiated_lease` then passes that value to
`clampLeaseRentPerAcreCents(agreedPriceCents)` and stores the result as
`annualRentCentsPerAcre`; `createLeaseAgreement` multiplies it by `parcel.acres`
again (`annualRentCents = input.acres * input.annualRentCentsPerAcre`).

For any catalog parcel, the fair annual total is already far above the published
per-acre band (`24,500..33,000` cents/acre). For example, with the catalog's
`home_place_40` statement of `22,500` cents/acre, the fair total for 40 acres is
`900,000` cents, but the settlement path clamps `900,000` to `33,000` as if it
were per-acre and creates a lease with `40 * 33,000 = 1,320,000` cents annual
rent. The negotiated number (`900,000`) is neither preserved nor compared to the
actual lease obligation (`1,320,000`).

**Fix:**

1. In `settle_negotiated_lease`, convert the session total to a per-acre rate
   before clamping:
   `const annualRentCentsPerAcre = clampLeaseRentPerAcreCents(Math.round(agreedPriceCents / parcel.acres));`
   or, preferably, change the lease session's fair-price unit to cents per acre
   at open and document that unit in the session projection.
2. Add an invariant assertion that the bound lease's `annualRentCents` agrees
   with the accepted session value within the published band and that the
   returned `agreedPriceCents` reports the actual total rent bound.
3. Add a lease settlement test that uses a parcel above one acre and asserts
   the exact total rent, not just `lease.sessionId`.

**Positive regression scenario:** open a lease session on a multi-acre catalog
parcel, accept a fair annual total, settle once, and assert
`lease.annualRentCents === acceptedAnnualTotal` (or the intentionally defined
per-acre conversion) and `lease.acres === parcel.acres`.

**Negative regression scenario:** supply an out-of-band total or a caller
`parcelId`/`leaseId` that conflicts with the session subject; assert
`VALIDATION_ERROR`/`UNKNOWN_PARCEL`/`ALREADY_HELD` before any lease, field, or
parcel is persisted.

### NEG-02 — High — accepted lease sessions can settle after expiry

**Exact source owner:** `src/farmbench/tools/registry/leases.ts#settle_negotiated_lease`
(lines 717–746).

**Evidence:** `source-verified`.

**Finding:** unlike `settle_negotiated_sale` (which calls
`expireNegotiationSession` at `advanced-systems.ts:639-663`), the lease
settlement handler finds an accepted session and immediately checks
`negotiationAcceptedOffer` and `negotiationAgreedPriceCents` without checking
`expiresYearIndex`/`expiresDay` or persisting an expired status. On the day after
expiry, before the next Night sweep, a stale accepted rent quote can still bind
a lease. The Night sweep (`advanceFinancialLifecycles` at
`financial-lifecycle.ts:214-242`) would expire it only after the call.

**Fix:** mirror the sale path at the top of `settle_negotiated_lease`:

```ts
const liveSession = expireNegotiationSession(
  session,
  state.clock.yearIndex,
  state.clock.day,
);
if (liveSession.status !== session.status) {
  return { /* persist liveSession, code: 'EXPIRED', enablingTool: 'reopen_negotiation' */ };
}
```

**Positive regression scenario:** accept a lease at the final valid day, advance
to `expiresDay + 1`, call `settle_negotiated_lease`; assert `EXPIRED`, no lease
is appended, and the returned session is `expired`.

**Negative regression scenario:** expire a session, call `reopen_negotiation`
with a fresh day; assert a new window and a newly seeded reservation are
produced, and the old quote cannot bind.

### NEG-04 — High — negotiated sale bypasses the shared lot settlement guard and grade settlement

**Exact source owner:** `src/farmbench/tools/registry/advanced-systems.ts#settle_negotiated_sale`
(lines 769–831); shared guard is
`src/farmbench/tools/settlement-guard.ts#lotSettlementGuard`.

**Evidence:** `source-verified`.

**Finding:** `settle_negotiated_sale` calls `sellSpotLot` directly. It never
calls `lotSettlementGuard`. `sellSpotLot` performs its own graded-lot check and
crop-share/haul reservation checks, but does not enforce the full shared guard:
food-safety quarantine (`lotFoodSafetyBlock`), byproduct non-sale
(`byproductSaleGate`), lien release (`lienSaleGuard`), or contract-review
consent (`contractReviewBlock`). It also uses raw `marketPrice` as the mark
(`advanced-systems.ts:769-772`) instead of the canonical
`settledLotPriceCents` quality/grade path used by `sell_spot`. A pledged lot,
quarantined lot, or grade-discounted lot can therefore leave through this
alternative sale outlet.

**Fix:** before any pricing or sale mutation:

1. Resolve one lot (the session subject or the validated requested lot).
2. Call `lotSettlementGuard({ state, lots: [lot], foodSafety: true, graded: true, byproduct: true, lien: true, consent: true })` and return its code/enabling tool unchanged.
3. Derive the mark and settlement check from the same canonical lot pricing
   authority used by `sell_spot`/`sellSpotLot` (`settledLotPriceCents` plus
   `lotQualityPricingInputs`), then verify the accepted price against that mark.
4. Keep the shared `sellSpotLot` only after the guard and pricing pass.

**Positive regression scenario:** on a clean, unpledged, saleable lot, settle a
valid output session and assert exactly one inventory decrement, one balanced
cash/crop-sales posting, and one buyer-standing update.

**Negative regression scenario:** pledge the lot (or quarantine it / make it a
byproduct / place it under an unconsented contract) and attempt the same
negotiated settlement; assert the same refusal code and `enablingTool` as
`sell_spot`, with no inventory, cash, or ledger change.

### NEG-05 — High — relationship factor moves the hard reservation threshold opposite to standing

**Exact source owner:** `src/farmbench/engine/negotiation.ts#negotiationRelationshipFactor`
(lines 188–204) and `src/farmbench/engine/negotiation.ts#seededReservationPriceCents`
(lines 206–243).

**Evidence:** `source-verified`.

**Finding:** `negotiationRelationshipFactor` decreases as the relationship score
rises (`1 - weight * ((score - 50) / 50) * 0.5`). The opening quote uses the
smaller factor to reduce the opening concession (good for a high-standing
farmer), but `seededReservationPriceCents` also multiplies the **reservation
spread** by that same factor. Consequently:

- for `farmer_buys` (input, lease, wage), a better relationship raises the
  counterparty's minimum acceptance price toward fair—worse for the farmer;
- for `farmer_sells` (output), a better relationship lowers the buyer's maximum
  acceptance price toward fair—also worse for the farmer.

The landlord profile is the clearest example: at score 50, a 35%-weight landlord
with an 8% reservation spread has a reservation of `0.92 × fair`; at score 85,
`factor = 0.878`, so the reservation becomes `0.92976 × fair`, a harder threshold
for the tenant despite higher standing. The visible opening quote improves, while
the hidden acceptance threshold worsens.

**Fix:** use an inverse relationship factor for the reservation spread, while
keeping the opening-concession factor as is:

```ts
const reservationRelationshipFactor =
  RELATIONSHIP_FACTOR_MIN + RELATIONSHIP_FACTOR_MAX -
  negotiationRelationshipFactor(profile, score);
const spread =
  (profile.reservation_spread_pct / 100) * reservationRelationshipFactor;
```

The resulting factor is bounded by the published band and increases with
standing, so a high-standing seller grants a larger discount (lower minimum)
and a high-standing buyer grants a larger premium (higher maximum). Document the
direction in the `negotiationRelationshipFactor` doc comment.

**Positive regression scenario:** with a fixed profile and fair price, compare
score 85 to score 50 for both an output and a lease session; assert the score-85
reservation is higher for output and lower for lease while the opening quote is
favorable in both directions.

**Negative regression scenario:** set `relationship_weight_pct` to 0 and assert
the reservation and opening quote equal their neutral-score values; set an
out-of-range profile and assert catalog validation rejects it.

### NEG-06 — Medium — negotiated leases bound after an installment day lose that installment, while NAV assumes it was paid

**Exact source owner:** `src/farmbench/tools/registry/leases.ts#settle_negotiated_lease`
lines 780–789; `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight`
lines 392–435; `src/farmbench/engine/scoring.ts#contractedLeaseRentCents`
lines 1640–1663.

**Evidence:** `source-verified`.

**Finding:** `createLeaseAgreement` assigns fixed installments on the canonical
days `1` and `215`. `settle_negotiated_lease` does not post the first installment
when binding a lease after day 1 (unlike `bid_on_land_auction`, which explicitly
books the missed auction installment). `leaseRentNight` only posts on days 1 and
215, so a lease bound on day 2 or later can never collect its day-1 installment.
The scoring helper then computes `paid = LEASE_INSTALLMENT_DAYS.map(day => day < state.clock.day)`,
which marks that missed installment as paid and removes it from NAV
obligations. The result is free rent and an overstated NAV.

**Fix:** make the lease's payment schedule and scoring authority agree with the
binding date. Either post a pro-rated/first installment immediately at settlement
using a one-time ledger marker (the land-auction pattern), or persist explicit
`installmentPaidYear/paid` state and have `contractedLeaseRentCents` read that
state instead of inferring payment from the clock.

**Positive regression scenario:** bind a fixed lease on day 2, then run Night
through day 215; assert the first installment is posted once and the second is
posted once, and NAV reflects the remaining obligation exactly.

**Negative regression scenario:** bind a lease after both installment days and
assert it cannot acquire a full year of land access with zero rent; either
require a pro-rated/at-binding payment or mark the missed installment as an
unpaid obligation.

### NEG-07 — Medium — new-parcel lease negotiation uses generic landlord standing instead of the named landlord

**Exact source owner:** `src/farmbench/tools/registry/advanced-systems.ts#open_negotiation`
lines 455–476; `src/farmbench/engine/reputation.ts#landlordReputationKey`
lines 161–177; `src/farmbench/tools/registry/leases.ts#settle_negotiated_lease`
lines 757–762.

**Evidence:** `source-verified`.

**Finding:** for a lease subject, `open_negotiation` resolves
`landlordReputationKey(state, subjectId)`. `landlordReputationKey` looks up a
lease by `leaseId`; when `subjectId` is a new parcel id, it finds no agreement
and returns `COUNTERPARTY.landlord`. The caller-supplied named landlord in
`counterpartyId` never affects `relationshipScore` or `resolvedReputationKey`.
The settlement handler separately selects the session's named landlord (or the
first catalog landlord) when creating the lease, so the party whose standing was
priced is not the party being bound.

**Fix:** for `subjectKind === 'lease'`, resolve standing in this order:
an existing lease's `landlordId` for `subjectId`, then a valid named
`counterpartyId` in `catalog.community.landlords`, then the generic landlord
key. Reject a caller-named landlord that is not in the catalog. Keep the same
resolution in settlement and in the observation projection.

**Positive regression scenario:** open a lease negotiation with
`counterpartyId: 'landlord-orchard'` on a new parcel; assert
`resolvedReputationKey === 'landlord-orchard'` and that a high score changes the
negotiated terms relative to a low score.

**Negative regression scenario:** supply an unknown named landlord; assert
`VALIDATION_ERROR`/`UNKNOWN_COUNTERPARTY` and no session creation or lease
binding.

### NEG-08 — Low — accepted-session expiry is absent from the named deadline wall

**Exact source owner:** `src/farmbench/engine/observe-alerts.ts#namedDeadlines`
lines 1006–1022.

**Evidence:** `source-verified`.

**Finding:** the deadline projection skips every negotiation with
`status !== 'open'`. An accepted session still has a settlement deadline
(`settle_negotiated_sale` enforces it), but once accepted it disappears from the
deadline wall. The agent must inspect `get_negotiation_status` manually to see
the expiry and can miss a pending settlement.

**Fix:** include `status === 'accepted'` sessions whose `note !== 'settled'` in
the deadline loop, with an enabling hint pointing to
`settle_negotiated_sale` (output) or `settle_negotiated_lease` (lease).

**Positive regression scenario:** accept a session, advance one day, and assert
`namedDeadlines` contains its expiry with the correct settlement tool.

**Negative regression scenario:** settle the session first; assert the deadline
is removed and a settled session cannot re-emit an expiry.

### NEG-09 — Low — caller-supplied duplicate session ID can poison the invariant sweep

**Exact source owner:** `src/farmbench/tools/registry/advanced-systems.ts#open_negotiation`
lines 451–454 and 506–514; `src/farmbench/engine/state/invariants-advanced-systems.ts#assertNegotiationSession`
lines 626–663.

**Evidence:** `source-verified`.

**Finding:** `open_negotiation` accepts any non-empty caller `sessionId` and
appends it without checking existing sessions. The next Night invariant sweep
rejects duplicate session ids. A caller can therefore create an invalid state
that fails at the phase boundary instead of receiving a recoverable
`VALIDATION_ERROR`.

**Fix:** before mutating, reject a supplied `sessionId` already present in
`state.negotiation.sessions` with a registered code (for example
`DUPLICATE_SESSION`) and no state change.

**Positive regression scenario:** open a session with a fresh id; assert it is
persisted and returned.

**Negative regression scenario:** open with an id already in the session list;
assert the duplicate is rejected and the existing session is unchanged.

## Verification gap

No `bun test`, full check chain, live provider, or fixed-seed dispatcher probe
was run. The findings above are source-derived; the positive and negative
scenarios describe the tests/probes that should be added or run by an authorized
follow-up.


---

## Implementation status (2026-12-31)

Every open finding was re-derived against the current `src/farmbench/` source and
fixed at the root cause. Regression coverage lives in
`tests/unit/agent-readiness-v6-negotiated-sale-and-lease-marketer-farmer.test.ts`
(16 tests, all passing).

### NEG-01 — re-verified resolved

`catalogSubjectMarkCents` still has the `subjectKind === 'lease'` branch and
`open_negotiation` accepts `subjectKind: 'lease'`. Verified by the new
`NEG-01` test (`open_negotiation quotes a catalog parcel at the per-acre rent
band`).

### NEG-02 — High — Implemented and verified

- **Files/symbols:** `src/farmbench/tools/registry/leases.ts#settle_negotiated_lease`
  now calls `expireNegotiationSession` after the session lookup, persists the
  `expired` status, and returns `EXPIRED` with
  `enablingTool: 'reopen_negotiation'` before any lease is created. Mirrors
  `settle_negotiated_sale`.
- **Evidence:** test `NEG-02 accepted lease session expiry > settling after the
  window closes is refused without binding a lease` asserts `EXPIRED`, no new
  lease, and the persisted `expired` status.
- **Behavior change:** a stale accepted lease quote can no longer bind.

### NEG-03 — Critical — Implemented and verified

- **Files/symbols:** `src/farmbench/tools/registry/advanced-systems.ts#catalogSubjectMarkCents`
  now returns `catalogLeaseRentPerAcreCents(state, parcel)` (cents per acre)
  instead of `parcel.acres × per-acre`. `src/farmbench/tools/registry/leases.ts#settle_negotiated_lease`
  clamps that per-acre rate once and reports the actual annual rent bound
  (`agreedPriceCents: lease.annualRentCents`, `agreedPriceCentsPerAcre`).
- **Evidence:** test `NEG-03 negotiated lease rent unit > a multi-acre lease
  binds exactly the agreed per-acre rate times acres` (80-acre `river_bottom_80`:
  `annualRentCents === 80 × perAcre`, strictly below `80 × band.max`).
- **Intentional behavior change:** a lease session's `markCents`/`fairPriceCents`
  is cents per acre (matching the published rent band and settlement); the
  settlement response keeps `annualRentCents` as the real annual obligation.

### NEG-04 — High — Implemented and verified

- **Files/symbols:** `src/farmbench/tools/registry/advanced-systems.ts#settle_negotiated_sale`
  now calls `lotSettlementGuard` with every authority enabled (food-safety
  quarantine, pest, graded-lot hold, byproduct non-sale, lien release, paid
  contract-review consent) before pricing or mutation and returns its code
  unchanged. The narrower `lienSaleStatusForLot` pre-check was replaced by the
  shared guard. The negotiated mark already comes from the canonical
  `negotiationMarkCentsForLot → spotQuoteForLot → settledLotPriceCents` quality
  path and is persisted on the session at open.
- **Evidence:** tests `NEG-04` quarantine (`LOT_QUARANTINED`, state unchanged),
  pledged (`SALE_REQUIRES_LIEN_RELEASE`, state unchanged) and clean-lot
  settlement (one inventory decrement, one balanced posting, replay returns
  `ALREADY_SETTLED`).

### NEG-05 — High — Implemented and verified

- **Files/symbols:** `src/farmbench/engine/negotiation.ts#seededReservationPriceCents`
  now spreads the reservation by
  `RELATIONSHIP_FACTOR_MIN + RELATIONSHIP_FACTOR_MAX - negotiationRelationshipFactor`
  (inverse factor), while `openingCounterQuoteCents` keeps the decreasing
  factor. `negotiationRelationshipFactor` documents both directions.
- **Evidence:** tests `NEG-05` verify high score lowers a buy-side reservation
  and raises a sell-side one, the opening quote favours the high-standing farmer
  on both sides, and a zero-weight profile stays neutral.
- **Stale test updated:** `tests/unit/engine/negotiation-options-marketing.test.ts`
  (`reservation prices are seeded and relationship-sensitive`) previously
  asserted the defective direction for an input subject; it now asserts the
  corrected direction plus the output-direction counterpart.
- **Intentional behavior change:** counterquotes during a session no longer
  make the hidden acceptance threshold harder for a higher-standing farmer.

### NEG-06 — Medium — Re-verified (already implemented) and covered

- **Files/symbols:** `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight`
  already backfills the most recent missed installment for a lease created after
  an installment day in its term-start year; `scoring.ts#leaseInstallmentSettled`
  matches on the same once keys.
- **Evidence:** test `NEG-06` binds a lease on day 2, asserts Night posts
  installment day 1 exactly once (idempotent replay), day 215 exactly once, and
  NAV reports only the day-215 installment after the day-1 backfill.

### NEG-07 — Medium — Implemented and verified

- **Files/symbols:** new
  `src/farmbench/tools/registry/leases.ts#resolveLeaseNegotiationLandlordId`
  (existing agreement landlord → caller-named catalog landlord → first catalog
  landlord). `open_negotiation` uses it for lease subjects, stores the resolved
  landlord as the session counterparty and standing key, and rejects an unknown
  caller-named landlord with `UNKNOWN_LANDLORD` without mutating state.
  `settle_negotiated_lease` uses the same resolver so the priced standing and the
  bound lessor are the same party.
- **Evidence:** tests `NEG-07` (named `landlord-orchard` resolves, prices the
  session and binds the lease; unknown landlord rejected; generic `landlord`
  key alone no longer prices a lease subject).

### NEG-08 — Low — Implemented and verified

- **Files/symbols:** `src/farmbench/engine/observe-alerts.ts#namedDeadlines`
  now publishes an accepted session that is not settled, with
  `kind: 'negotiation_settlement'` and `enablingTool: settle_negotiated_sale`
  (output) or `settle_negotiated_lease` (lease); a settled session emits nothing.
- **Evidence:** tests `NEG-08` (accepted session appears with the settlement
  tool; settling removes the deadline). The stale `LAND-10` test in
  `tests/unit/entity-readiness/workers-landlord.test.ts` was updated to the
  corrected contract.

### NEG-09 — Low — Re-verified (already implemented) and covered

- **Files/symbols:** `src/farmbench/tools/registry/advanced-systems.ts#openNegotiationTool`
  already rejects a caller-supplied duplicate session id with `ALREADY_EXISTS`
  before any mutation.
- **Evidence:** test `NEG-09` (fresh id accepted; duplicate returns
  `ALREADY_EXISTS` and the returned state is the input state).

### Pre-existing unrelated test failures observed

- `tests/unit/entity-readiness/workers-landlord.test.ts` LAND-06 (2 tests):
  `adjustReputation(state, 'landlord')` stores the abstract key while
  `getCounterpartyReputation` remaps `'landlord'` reads to
  `landlordReputationKey(state)` (`landlord-hansen`). Present in `HEAD`; not
  introduced here and outside this report's finding scope.
- `tests/standing-pricing.test.ts` `lender reputation terms price interest with
  a neutral no-op`: interest accrual differs from the test's expectation.
  Outside this report's scope.

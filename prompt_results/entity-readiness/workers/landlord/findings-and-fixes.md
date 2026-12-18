# Findings and fixes — landlord counterparty

All evidence below is **source-verified** from the current tree (paths and symbols are exact; line numbers are from this audit's reads). No test command, live provider or dispatcher probe was run. Findings are ranked by the prompt's severity definitions. Every finding gives an exact file/symbol fix and a positive and negative regression scenario.

---

## LL-01 — Negotiated lease settlement discards the agreed price and always books band-max fixed rent (High)

- **Evidence:** `open_negotiation` derives the lease fair-price base as a **total annual rent** in `catalogSubjectMarkCents` (`src/farmbench/tools/registry/advanced-systems.ts:154-163`, `parcel.acres * catalogLeaseRentPerAcreCents(...)`). `settle_negotiated_lease` then treats the session's `agreedPriceCents` as a **per-acre** rate: `const annualRentCentsPerAcre = clampLeaseRentPerAcreCents(agreedPriceCents)` (`src/farmbench/tools/registry/leases.ts:600-601`) and passes `structure: 'fixed'` unconditionally (`:621`). `LEASE_RENT_PER_ACRE_BAND_CENTS` is `[24500, 33000]` (`lease-engine.ts:97-100`), so any successfully negotiated total (e.g. 40 acres × 27,000c = 1,080,000c) is clamped to 33,000c/acre and re-priced to 1,320,000c/year. The negotiated price, any `terms`, and the chosen lease form never reach `createLeaseAgreement`. Unlike `settle_negotiated_sale`, there is no `negotiatedSalePriceWithinBand` equivalent and no `ignoredArgs` echo.
- **Impact:** The agent's landlord negotiation is a rubber stamp: the lease always pays the catalog maximum for a fixed lease. Materially misleading and economically exploitable against the agent; it also breaks stage 9's "no two forms collapse into the same cash amount".
- **Fix:** In `src/farmbench/tools/registry/leases.ts#settle_negotiated_lease`, derive `agreedPerAcre = Math.round(agreedPriceCents / parcel.acres)`, validate it with a new `negotiatedLeaseRentWithinBand(markCents, agreedPriceCents)` helper in `src/farmbench/engine/negotiation.ts` (mirroring `negotiatedSalePriceWithinBand`), and pass the validated per-acre rate plus the session's negotiated `structure`/`terms` to `createLeaseAgreement`. Echo any clamped value in `ignoredArgs`. Reject out-of-band deals with `VALIDATION_ERROR` + `enablingTool: 'reopen_negotiation'` instead of silently clamping.
- **Positive regression:** Open a lease negotiation on a 40-acre parcel, accept a 25,000c/acre deal; `settle_negotiated_lease` books `annualRentCents = 1,000,000` and `structure` from the negotiation, and `get_lease_status` reads back the agreed number.
- **Negative regression:** An agreed 99,999,999c total is rejected with `VALIDATION_ERROR`/`reopen_negotiation` and leaves cash, NAV, lease and session state unchanged (no clamp-to-max).

## LL-02 — Flex and crop-share lease forms are unreachable from the public tool surface (High)

- **Evidence:** `create_lease` is the only tool that can create `structure: 'flex' | 'crop_share' | 'grazing'` (handler reads `stringArg(input, 'structure')`, `leases.ts:447-455`), but it declares no hand-written `inputSchema`. Its generated provider schema comes from `fallbackInputSchema` (`registry.ts:435-444, 853-867`) using `fallbackArgKeysFor('create_lease')`; `TOOL_ARG_KEYS_BY_NAME['create_lease']` in `src/farmbench/tools/input-schema-fallbacks.json` does not list `structure`, and `mutationToolArgKeys` would drop it anyway because 'structure' is absent from the tool description. `structure` is in the broad `VALIDATION_ARG_KEYS` (`registry.ts:637-649`), so a direct dispatcher caller can set it while a provider agent cannot. `lease_pasture` creates only `grazing`; `settle_crop_share` cannot create a lease.
- **Impact:** Two of the four advertised lease forms are dead from the agent's point of view; stage 9's "all four distinct and selectable" fails.
- **Fix:** Add `structure` (and `leaseStructure`/`lease_structure` alias) to `TOOL_ARG_KEYS_BY_NAME['create_lease']` in `src/farmbench/tools/input-schema-fallbacks.json`, add the word "structure" to the `create_lease` description in `src/farmbench/tools/registry/leases.ts`, and regenerate the fallback JSON. Add a positive schema-parity regression so `structure` cannot silently disappear again.
- **Positive regression:** A native provider call `create_lease{parcelId, structure:'flex'}` produces a lease whose `structure==='flex'` and whose Night settlement uses the flex trigger basis.
- **Negative regression:** `create_lease{structure:'unsupported'}` returns `VALIDATION_ERROR` with no lease, field or parcel mutation.

## LL-03 — No agent-side accept / counter / refuse action on negotiation sessions (High)

- **Evidence:** The only negotiation-domain tools are `get_negotiation_status`, `open_negotiation`, `make_negotiation_offer`, `withdraw_negotiation` and `settle_negotiated_sale` (`advanced-systems.ts#advancedSystemsToolEntries:3077-3101`) plus `reopen_negotiation` (`leases.ts:679`). `submitNegotiationOffer` (`negotiation.ts:461-587`) auto-decides `ACCEPTED`/`COUNTERED`/`REFUSED` from hidden thresholds; the agent can only submit a fresh `priceCents`. There is no `accept_offer`, `counter_offer` or `refuse_offer` action in `src/farmbench/tools` (grep for `action: 'accept'|'counter'|'refuse'` returns only delegation/custom-job tools). `make_negotiation_offer`'s handler reads `input['terms']` (`advanced-systems.ts:514`), but `terms` is not in the provider schema (`TOOL_ARG_KEYS_BY_NAME['make_negotiation_offer']` and `COMMON_TOOL_ARG_KEYS` omit it), so terms cannot be negotiated natively.
- **Impact:** An agent cannot accept the landlord's counterquote; echoing it as a new offer is re-evaluated against a different per-round threshold. This is the matching audit's still-open agent-autonomy gap.
- **Fix:** Add registered `negotiate_offer` actions `accept` / `counter` / `refuse` in a new entry in `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries` backed by new engine helpers in `src/farmbench/engine/negotiation.ts` (e.g. `acceptCounterpartyOffer(session)` using the persisted latest counterparty offer, `refuseNegotiationSession(session)`). Add `terms` to `TOOL_ARG_KEYS_BY_NAME['make_negotiation_offer']` and thread it into `settle_negotiated_lease`.
- **Positive regression:** After a `COUNTERED` result, `make_negotiation_offer{action:'accept'}` accepts the landlord's persisted counterquote and produces an `accepted` session with the agreed price visible in `get_negotiation_status`.
- **Negative regression:** `action:'accept'` on a session with no counterparty offer, or on an expired/refused session, returns `PRECONDITION_FAILED`/`EXPIRED` without changing offers, cash, NAV or standing.

## LL-04 — Landlord standing moves the hidden lease walk-away price in the wrong direction (High)

- **Evidence:** `negotiationRelationshipFactor` returns `1 - weight*((score-50)/50)*0.5` (`negotiation.ts:187-203`), so low standing gives a factor >1 (0.35 weight: score 0 → 1.175, score 100 → 0.825). `seededReservationPriceCents` computes `spread = reservation_spread_pct/100 * factor` and `effectiveSpread = direction === 'farmer_buys' ? -spread : spread` (`:223-241`). Every non-`output` subject — including `lease` — is `farmer_buys` (`:157-162`), so a low-standing tenant gets a **lower** hidden reservation (landlord accepts a cheaper rent). By contrast `openingCounterQuoteCents` uses `sign = +1` for `farmer_buys` (`:272-277`), so the opening ask is higher for low standing — the two directions contradict each other. The committed regression only asserts `reservation > 0` (`tests/unit/entity-readiness/workers-landlord.test.ts:165-175`), so the inversion is unpinned.
- **Impact:** "Worst relations produce worse rent or refusal" fails for the primary negotiation path; the counterparty is not consistently simulating hostility.
- **Fix:** In `src/farmbench/engine/negotiation.ts#seededReservationPriceCents`, flip the sign to `const effectiveSpread = direction === 'farmer_buys' ? spread : -spread` so a low score raises the seller/landlord walk-away and lowers a buyer's; keep `negotiationRelationshipFactor` and `counterQuoteForRound` unchanged. Add a bounded monotonicity assertion to the negotiation profile tests.
- **Positive regression:** With the `neg-landlord-standard` profile and identical seed/day, `seededReservationPriceCents(score=15) > seededReservationPriceCents(score=85)` for `subjectKind:'lease'`.
- **Negative regression:** For `subjectKind:'output'`, the same score change moves the reservation the opposite way (buyer with low standing pays less), so the fix does not invert sale negotiations.

## LL-05 — `adjustReputation` writes the abstract landlord key while reads re-resolve it (Medium)

- **Evidence:** `getCounterpartyReputation` maps `COUNTERPARTY.landlord` to `landlordReputationKey(state)` (`reputation.ts:140-143`), but `adjustReputation` writes `[counterpartyId]` verbatim (`:232-248`). A caller following the documented key (`adjustReputation(state, 'landlord', delta, reason)`) creates/updates the `'landlord'` record, which `getReputationScore(state, 'landlord')` then ignores in favour of `landlord-hansen`. Live engine writers pass the resolved key (`landlordReputationKey(next, leaseId)` in `lease-engine.ts:1626, 1945` and `obligations-night.ts:434`), but the exported helper and the committed LAND-06 regression (`tests/unit/entity-readiness/workers-landlord.test.ts:316-325`) use the abstract key.
- **Impact:** Standing injected through the public reputation API is silently invisible; a plausible agent-facing integration can believe it changed terms when NAV/negotiation still read neutral standing.
- **Fix:** At the top of `src/farmbench/engine/reputation.ts#adjustReputation`, canonicalize `const key = counterpartyId === COUNTERPARTY.landlord ? landlordReputationKey(state) : counterpartyId` and use `key` for the read, the violation-mark checks and the `[key]` write; leave other ids unchanged.
- **Positive regression:** `adjustReputation(base, 'landlord', +30, 'good dealing')` makes `getReputationScore(base, 'landlord')` and `environmentalQualityBreakdown(...).landlordStandingCents` both reflect 80.
- **Negative regression:** `adjustReputation` on an unrelated id (e.g. `processor`) still writes only that id and does not touch any landlord record.

## LL-06 — `settle_negotiated_lease` has no offer-expiry guard (Medium)

- **Evidence:** `settle_negotiated_sale` calls `expireNegotiationSession` and returns `EXPIRED` with `enablingTool:'reopen_negotiation'` (`advanced-systems.ts:626-650`). `settle_negotiated_lease` (`leases.ts:554-583`) checks only `subjectKind`, accepted offer, agreed price and `note === 'settled'`; an `accepted` session past `expiresYearIndex/expiresDay` is still bindable before the Night sweep (`financial-lifecycle.ts:215-238`) expires it.
- **Impact:** The published 14-day window is not enforced on the lease settlement outlet; a stale accepted offer can bind a lease after expiry.
- **Fix:** In `settle_negotiated_lease`, call `expireNegotiationSession(session, state.clock.yearIndex, state.clock.day)` before the accepted-offer checks, mirror the `EXPIRED` branch of `settle_negotiated_sale`, and only mutate state when the live session remains `accepted`.
- **Positive regression:** An accepted lease session opened on day 1 (expires day 15) bound on day 16 returns `EXPIRED` with `reopen_negotiation`, leaving state untouched.
- **Negative regression:** Binding on day 14 still succeeds and marks the session `settled` exactly once.

## LL-07 — Expiry deadline names a read tool; no explicit rounds-remaining / next action (Medium)

- **Evidence:** `namedDeadlines` pushes `negotiation_expiry` with `enablingTool:'get_negotiation_status'` (`observe-alerts.ts:802-818`), and the LAND-10 regression pins exactly that (`tests/unit/entity-readiness/workers-landlord.test.ts:463-470`). `publicNegotiationSessions` (`advanced-systems-negotiation.ts:13-55`) exposes `maxRounds`, `offers`, `status`, `relationshipScore` and expiry, but no `roundsRemaining` and no `nextEnablingTool`; an accepted lease session gets no `settle_negotiated_lease` hint.
- **Impact:** A missed negotiation deadline is observable but the recovery action is not disclosed by the deadline; the agent must infer `reopen_negotiation` from a notice only emitted by the Night sweep.
- **Fix:** In `src/farmbench/engine/observe-alerts.ts#namedDeadlines`, set the negotiation-expiry enabling tool to `reopen_negotiation`; in `src/farmbench/tools/registry/advanced-systems-negotiation.ts#publicNegotiationSessions`, add `roundsRemaining: Math.max(0, maxRounds - highestOfferedRound)` and `nextEnablingTool` (`make_negotiation_offer` when open, `settle_negotiated_lease` when accepted-lease, `reopen_negotiation` when lapsed). Update the LAND-10 regression expectation.
- **Positive regression:** A lapsed lease negotiation's `negotiation_expiry` deadline and `get_negotiation_status` row both name `reopen_negotiation`, and an open session reports `roundsRemaining: 5` before any offer.
- **Negative regression:** A `settled` session publishes no expiry deadline and no reopen hint.

## LL-08 — `unenroll_crp` clears a leased conservation restriction without clawback or standing hit (Medium)

- **Evidence:** `enroll_crp` writes `conservationRestriction: {code:'CRP_COVER', clawbackCents:25000}` onto the signed lease (`leases.ts:2224-2242`). `unenroll_crp` removes the `crp:` application and strips the restriction via `withoutConservationRestriction` (`:2268-2300`) with no `applyLeaseClawback`, no ledger posting and no `adjustReputation`. The clawback authority `applyLeaseClawback` (`lease-engine.ts:1723-1807`) is only called from `crpRentalNight` (`transfers-night.ts:379`).
- **Impact:** A tenant can unilaterally erase the landlord's conservation term before the payment sweep, so the restriction is not durable across the season.
- **Fix:** In `src/farmbench/tools/registry/leases.ts#unenroll_crp`, when the parcel has an active lease with `conservationRestriction`, refuse with `CONSERVATION_DUTY_OUTSTANDING` + `enablingTool:'honour_land_enterprise_duty'`/`settle_crop_share`, or route through `applyLeaseClawback(state, leaseId, state.clock)` and `adjustReputation(standingKey, -2, 'conservation duty abandoned')` behind a once key before clearing the seam.
- **Positive regression:** Unenrolling a restricted leased parcel after a cash-crop stand exists posts a once-keyed 25,000c clawback and docks the named landlord id, or is refused with a named recovery tool.
- **Negative regression:** Unenrolling an owned parcel with no lease restriction remains a no-clawback state change; repeating the call cannot post the clawback twice.

## LL-09 — Grazing and auction lease paths skip owner binding authority and named-lessor stamping (Medium)

- **Evidence:** `create_lease` and `settle_negotiated_lease` and both rent-renegotiation tools call `hasLeaseBindingAuthority` (`leases.ts:388-401, 540-553`; `land-auctions.ts:683-696, 789-802`). `lease_pasture` (`leases.ts:1319-1579`) and `bid_on_land_auction` (`land-auctions.ts:304-573`) do not, and both call `createLeaseAgreement` without `landlordId` (`leases.ts:1498-1516`; `land-auctions.ts:513-521`). `landlordReputationKey(state, leaseId)` then falls back to `COUNTERPARTY.landlord` (`reputation.ts:175-177`), which reads the *first active lease's* lessor in NAV.
- **Impact:** A non-owner can bind grazing/auction leases (`ORG_OWNER_ID = 'W-owner'`, `delegation.ts:30`), and those leases have no named lessor, so their standing is ambiguous.
- **Fix:** Add the same `hasLeaseBindingAuthority(stringArgAny(input,'managerId','manager_id'))` gate returning `UNAUTHORIZED_BINDING`/`assign_report` to both tools, and pass `landlordId` resolved from `context.catalog.community.landlords[0]?.id ?? NAMED_LANDLORD_ID` into both `createLeaseAgreement` calls.
- **Positive regression:** An owner-bound `lease_pasture` and a won rent auction both create a lease with `landlordId === 'landlord-hansen'` and `get_reputation` reflects that lessor.
- **Negative regression:** `managerId:'W-foreman'` on either tool returns `UNAUTHORIZED_BINDING` and leaves leases, parcels, fields and cash unchanged.

## LL-10 — `settle_negotiated_lease` silently ignores declared `parcelId` / `landlordId` (Medium)

- **Evidence:** The generated provider schema for `settle_negotiated_lease` includes `parcelId`/`parcel_id` and `landlordId`/`landlord_id` (`src/farmbench/tools/input-schema-fallbacks.json`, tool entry). The handler never reads either (it uses `session.subjectId` and `context.catalog.community.landlords`), and its result has no `ignoredArgs` field (`leases.ts:584-675`), contrary to the ignored-argument policy in `lat.md/tool-domains.md#Ignored argument policy`.
- **Impact:** A caller who supplies these advertised fields cannot tell that they were discarded; material agent friction and a schema/handler parity gap.
- **Fix:** In `settle_negotiated_lease`, collect `['parcelId','parcel_id','landlordId','landlord_id'].filter(k => input[k] !== undefined)` into `ignoredArgs` and return it in `data`; alternatively remove both from the generated schema.
- **Positive regression:** A call carrying `parcelId:'different_parcel'` still binds the session subject but echoes `ignoredArgs:['parcelId']`.
- **Negative regression:** A call with no such fields returns no `ignoredArgs`, and the bound parcel always equals `session.subjectId`.

## LL-11 — No invariant requires a lease's `landlordId` to have a seeded reputation record (Low)

- **Evidence:** `assertLeaseRentObligations` (`src/farmbench/engine/state/invariants.ts:1453-1477`) validates only that `landlordId` is a non-empty string and that installments sum to annual rent. It never checks `state.reputation.counterparties[landlordId]`. This is the still-open LL-A1/LH-A1 historical lead.
- **Impact:** A lease with an unseeded lessor (e.g. a hand-edited or future-catalog id) silently reads neutral 50 in negotiation and NAV.
- **Fix:** Extend `assertLeaseRentObligations` to require `state.reputation?.counterparties?.[lease.landlordId] !== undefined` for every non-terminated lease, or seed the key at lease creation in both `create_lease` and `settle_negotiated_lease`.
- **Positive regression:** The opening state and an owner-created `landlord-hansen` lease pass `assertStateInvariants`.
- **Negative regression:** A lease whose `landlordId` is `landlord-unknown` throws a `TypeError` at the next tick's invariant check.

## LL-12 — `open_negotiation` accepts an unvalidated landlord counterparty id (Low)

- **Evidence:** For non-buyer profiles, `counterpartyId` is taken verbatim from the caller (`advanced-systems.ts:447-452`); `create_lease` validates against `catalog.community.landlords` and returns `UNKNOWN_LANDLORD` (`leases.ts:431-446`), but `open_negotiation` does not. `isLandlord` is derived from profile/kind, and `resolveReputationKey` uses `landlordReputationKey(state, subjectId)` instead of the supplied id (`:453-463`), so a bogus id is stored on the session and displayed by `get_negotiation_status` while settlement resolves to a named lessor.
- **Impact:** Cosmetic/unknown lessor ids are visible in agent observations; harmless to cash but materially misleading.
- **Fix:** In `open_negotiation`, when `isLandlord`, resolve `counterpartyId` from `context.catalog.community.landlords` (default `NAMED_LANDLORD_ID`) and reject or echo an unknown caller id as `ignoredArgs:['counterpartyId']`.
- **Positive regression:** A landlord negotiation opened without a counterparty id shows `landlord-hansen` in `get_negotiation_status`.
- **Negative regression:** `counterpartyId:'landlord-unknown'` is refused with `UNKNOWN_LANDLORD` or echoed as ignored, and cannot change the standing source.

## LL-13 — Invariants do not detect a vanished unpaid-rent obligation (Low)

- **Evidence:** `assertStateInvariants` checks unique lease ids and unique active parcel/field leases (`invariants.ts:1418-1433`) and installment integrity (`:1453-1477`), but nothing links a passed due day to either a `settlement:lease-rent:<id>:<year>:<day>` once key or an `uncovered_obligation:lease_rent:<id>:<day>:<year>` marker written by `leaseRentNight` (`obligations-night.ts:401-497`).
- **Impact:** A snapshot that drops an unpaid marker while keeping the lease passes invariants; the observable payable wall would then understate the obligation.
- **Fix:** Add to `assertLeaseRentObligations` a check over `programsState.applications` and `ledger.postings` that, for each non-terminated fixed/grazing lease and each installment day `< current day` in the current year, either a once-keyed posting or an uncovered-obligation marker exists; exempt opening states with `day < first installment day`.
- **Positive regression:** A day-215 state with an unpaid second installment and its marker passes invariants.
- **Negative regression:** Deleting the marker from that state throws at `assertStateInvariants`, while a fully paid lease remains valid.

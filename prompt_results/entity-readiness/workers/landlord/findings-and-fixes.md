# Findings and fixes

Re-derived from current source on 2026-12-30. Every entry below is **source-verified** unless it
names a committed test file (then that expectation is a `committed-artifact`). No runtime probe was
performed.

Ranking: **Critical** (core-loop blocker, state corruption, harness crash, money mint/leak),
**High** (advertised capability dead, materially misleading, economically exploitable, major
compliance gap), **Medium** (partial mechanic, hidden state, material agent friction), **Low**
(localized schema/document/helper drift).

## Critical

### LL-C1 — `decide_rent_renegotiation` is not callable through the dispatcher
- **Where**: `src/farmbench/tools/registry/land-auctions.ts#decide_rent_renegotiation` (tools
  entry at order 108.5), `src/farmbench/tools/input-schema-fallbacks.ts` (`TOOL_ARG_KEYS_BY_NAME`,
  `ALL_TOOL_ARG_KEYS`, `COMMON_TOOL_ARG_KEYS`), `src/farmbench/tools/registry.ts#validationSchemaFor`,
  `src/farmbench/runner/tool-validation.ts#validateToolArgs`.
- **Evidence**: the tool has no hand-written `inputSchema` and no per-tool key table, so its
  provider schema is `['action'] + COMMON_TOOL_ARG_KEYS`; it does not advertise `requestId` or
  `decision`. Its `validationInputSchema` is `validationSchemaFor('leases', true)`, i.e.
  `additionalProperties:false` over `VALIDATION_ARG_KEYS`. `decision` is not in
  `ALL_TOOL_ARG_KEYS` or any `TOOL_ARG_KEYS_BY_NAME` entry, so AJV rejects a call carrying
  `{ requestId, decision }`. `requestId` happens to be allowed only because
  `manage_consultation` also names it.
- **Impact**: both request tools (`request_rent_renegotiation`, `negotiate_lease`) return
  `enablingTool: 'decide_rent_renegotiation'` and persist a pending request that can only expire.
  The advertised renegotiation loop is dead for schema-constrained providers. The committed
  `workers-landlord.test.ts` (LAND-08) passes only because it calls `findTool(...).invoke`
  directly, bypassing `validateToolArgs`.
- **Fix**: add a hand-written closed `inputSchema` to `decide_rent_renegotiation` (or at least
  `TOOL_ARG_KEYS_BY_NAME['decide_rent_renegotiation'] = ['requestId','request_id','decision','id','answer','managerId','manager_id']` plus `REQUIRED_TOOL_ARGS`), let the schema advertise both
  `requestId`/`id` and `decision` (enum `accept|refuse`), and add the keys to `ALL_TOOL_ARG_KEYS`
  / `HANDLER_ARG_KEY_MAPS` so `validationSchemaFor` admits them.
- **Regression**: positive — dispatch `request_rent_renegotiation` then `decide_rent_renegotiation`
  through `validateToolArgs` + `invokeTool` and assert the rent changes and the notice posts;
  negative — dispatch `{ requestId, decision: 'bogus' }` and assert `VALIDATION_ERROR`, and
  dispatch `{ requestId, decision: 'accept' }` on an expired request and assert a specific `EXPIRED`.

### LL-C2 — crop-share / flex rent is optional and duplicable (no per-lease-year authority)
- **Where**: `src/farmbench/tools/registry/leases.ts#settle_crop_share` (order 29.5),
  `src/farmbench/engine/lease-engine.ts#settleDueCropShare`,
  `src/farmbench/engine/lease-engine.ts#payableLeaseInstallmentCents`.
- **Evidence**: `payableLeaseInstallmentCents` returns `0` for `structure === 'flex' ||
  'crop_share'`, so `leaseRentNight` never charges them. Settlement only happens if the agent
  voluntarily calls `settle_crop_share`; `uniqueId('CS-<y>-<d>-<seq>-<leaseId>')` mints a new
  scheduled item per call with no once-per-lease-per-year key. `settleDueCropShare` settles each
  scheduled item once but there is no guard against a second schedule for the same lease/year.
- **Impact**: a tenant can hold a crop-share/flex lease for a full year and pay **zero** rent with
  no standing dock, no clawback and no omission notice; conversely, calling `settle_crop_share`
  repeatedly can post the annual flex rent multiple times. Both directions break "rent posts once".
- **Fix**: introduce a single `leaseStructureSettlementKey(leaseId, yearIndex)` authority used by
  both a Night auto-schedule (e.g. on the day-215 installment for flex; at harvest for crop-share)
  and the tool, rejecting a second settlement for the same lease-year; apply `landlordStandingDelta`
  on settlement/skip. Add the same authority to `get_lease_status`/`get_upcoming_obligations`.
- **Regression**: positive — a flex lease settles exactly one annual amount and a second
  `settle_crop_share` is refused (`ALREADY_SETTLED`); negative — a crop-share lease with no tool
  call still produces a due obligation on the Night sweep and docks standing when unpaid.

## High

### LL-H1 — `create_lease` provider schema omits `structure`
- **Where**: `src/farmbench/tools/registry/leases.ts#create_lease` (reads `stringArg(input, 'structure')`),
  `src/farmbench/tools/input-schema-fallbacks.ts` (no `structure` in `TOOL_ARG_KEYS_BY_NAME['create_lease']`
  or `COMMON_TOOL_ARG_KEYS`), `src/farmbench/tools/registry.ts#fallbackInputSchema` (`additionalProperties:false`).
- **Evidence**: `ALL_TOOL_ARG_KEYS` contains `structure` (so dispatch would accept it), but the
  provider-facing closed schema does not advertise it and the description says only "cash rent".
- **Impact**: schema-driven providers cannot select `flex` or `crop_share` lease creation; two of
  the four advertised forms are unreachable from the tool surface. `grazing` has `lease_pasture`.
- **Fix**: add `structure` to `TOOL_ARG_KEYS_BY_NAME['create_lease']` with an enum
  (`fixed|flex|crop_share|grazing`), and name the structures in the description.
- **Regression**: positive — provider schema for `create_lease` exposes `structure` and a
  `structure:'crop_share'` dispatch succeeds; negative — `structure:'bogus'` returns
  `VALIDATION_ERROR`.

### LL-H2 — the opening lease is exempt from the day-185 renewal sweep
- **Where**: `src/farmbench/engine/scenario.ts#buildStartingState` (starting lease created without
  `parcelId`), `src/farmbench/engine/lease-engine.ts#renewLeasesOnNoticeDay` (the guard
  `if (agreement.parcelId === undefined && (timely === null || timely > LEASE_NOTICE_DAY)) continue;`).
- **Evidence**: the opening lease has no `parcelId`; with no notice filed, the sweep skips it
  entirely — no `leaseRenewalTerms`, no 5% missed-notice uplift, no `landlordStandingDelta`, no
  `LEASE_RENEWAL` notice and no rent update. `namedDeadlines` still publishes `lease:<id>:notice`
  and `lease:<id>:renewal` for it, so the agent sees a deadline that has no consequence.
- **Impact**: the default landlord relationship (the farm's only starting lease) never exercises
  renewal pricing or missed-notice penalties.
- **Fix**: stamp `parcelId` on the starting lease (or drop the `parcelId === undefined` exemption
  and key renewal on `agreement.leaseId`), so `renewLeasesOnNoticeDay` processes every active lease.
- **Regression**: positive — on day 185 with no notice the opening lease renews with the +5%
  uplift and a notice; negative — a timely notice terminates it and clears the notice entries.

### LL-H3 — `terminate_lease` bypasses the notice deadline and the standing penalty
- **Where**: `src/farmbench/tools/registry/leases.ts#terminate_lease` (order 29.8).
- **Evidence**: the handler marks the agreement `terminated` at any day with no notice check, no
  `leaseEarlyTerminationCents` posting (the payload is explicitly "published advisory settlement
  values; no cash posts"), no standing change and no clawback; it also removes all scheduled share
  settlements for the lease.
- **Impact**: the whole notice/renewal rule (`give_lease_notice`, day-185 auto-renew + uplift) is
  bypassable: an agent can abandon a lease instantly with zero cost. It also lets a tenant escape
  a conservation-restriction lease before the breach clawback.
- **Fix**: gate `terminate_lease` behind `give_lease_notice` (or the notice deadline), post the
  early-termination settlement and apply a negative `landlordStandingDelta`; preserve a pending
  conservation clawback.
- **Regression**: positive — `terminate_lease` after a timely notice posts the advisory settlement
  and docks standing once; negative — a mid-term `terminate_lease` without notice is refused with
  `enablingTool: 'give_lease_notice'`.

### LL-H4 — unbounded rent renegotiation ratchet (once LL-C1 is fixed)
- **Where**: `src/farmbench/engine/lease-engine.ts#decideRentRenegotiationForState`,
  `src/farmbench/engine/lease-engine.ts#renegotiateLeaseRent`,
  `src/farmbench/tools/registry/land-auctions.ts#request_rent_renegotiation`,
  `src/farmbench/tools/registry/community.ts#negotiate_lease`.
- **Evidence**: `renegotiateLeaseRent` prices `fair = current × cycle × (1 + (50 − score)/1000)`
  and a floor of `0.9 × fair`. `request_rent_renegotiation` accepts a caller `proposedRentCents` at
  that floor; `decide_rent_renegotiation('accept')` applies `newAnnualRentCents = floor`. There is
  no per-year/per-lease cap: `lastRenegotiatedYearIndex` is written by `withLeaseAnnualRent` but
  never read. Each accepted request also adds +1 landlord standing, lowering the next fair rent.
- **Impact**: repeated request+accept calls (same day or successive days) drive rent down ~10% per
  cycle without bound and raise standing (and therefore the NAV `landlordStandingCents` bucket).
- **Fix**: enforce one renegotiation per lease per year (read `lastRenegotiatedYearIndex`), require
  a posted reason/notice, cap the total annual change, and prevent the +1 standing gain from being
  farmed by the same actor.
- **Regression**: positive — a second request in the same lease-year is refused
  (`ALREADY_RENEGOTIATED`); negative — a requested rent below the floor is `NOT_ACCEPTABLE` and
  leaves rent unchanged.

### LL-H5 — a refused renewal leaves the lease active with the old terms
- **Where**: `src/farmbench/engine/lease-engine.ts#renewLeasesOnNoticeDay` (the `if (terms.renews)
  … else if (timely !== null …)` branch) and `#leaseRenewalTerms` (`renews = … && landlordScore >= 15`).
- **Evidence**: when `landlordScore < 15`, `terms.renews` is false. With no timely notice the
  `else if` does not run, so the lease is neither renewed nor terminated; the notice string still
  reads `renewal: refused`. The lease keeps billing the old installments next year.
- **Impact**: the landlord's refusal is cosmetic; a hostile tenant keeps the land, contradicting
  "a poor relationship produces … refusal".
- **Fix**: when `terms.renews` is false and no timely notice exists, mark the agreement
  `terminated: true` (or schedule a non-renewal end) and emit the refusal notice with an enabling
  tool.
- **Regression**: positive — with standing below 15 and no notice, the lease terminates at the
  renewal and the next year's rent does not post; negative — standing ≥ 15 renews on the new terms.

## Medium

### LL-M1 — `lease_pasture` does not bind the named lessor (standing splits)
- **Where**: `src/farmbench/tools/registry/leases.ts#lease_pasture` (`createLeaseAgreement` call
  omits `landlordId`), `src/farmbench/engine/reputation.ts#landlordReputationKey`.
- **Evidence**: `lease_pasture` has no `landlordId` input and never stamps one, so
  `landlordReputationKey(state, leaseId)` returns the abstract `COUNTERPARTY.landlord`. A grazing
  lease's rent/standing is therefore tracked on a different key than `landlord-hansen`.
- **Fix**: default `landlordId` to the first catalog lessor (`NAMED_LANDLORD_ID`) and accept
  `landlordId`/`landlord_id` with `UNKNOWN_LANDLORD` validation, mirroring `create_lease`.
- **Regression**: positive — a pasture lease is bound to `landlord-hansen` and its standing
  matches `get_reputation('landlord')`; negative — an unknown `landlordId` is rejected.

### LL-M2 — owner-binding authority is missing on four lease tools
- **Where**: `src/farmbench/tools/registry/leases.ts#lease_pasture`, `#give_lease_notice`,
  `#terminate_lease`, `#enroll_crp` (none call `hasLeaseBindingAuthority`).
- **Evidence**: `create_lease`, `settle_negotiated_lease`, `negotiate_lease`,
  `request_rent_renegotiation` and `decide_rent_renegotiation` do check it; the four above do not.
- **Impact**: a non-owner manager (`managerId`) can bind a grazing lease, file a notice,
  terminate a lease and enroll CRP, bypassing `ORG_OWNER_ID`.
- **Fix**: add the same `hasLeaseBindingAuthority` gate to all four handlers.
- **Regression**: positive — `managerId: 'W-foreman'` is refused with `UNAUTHORIZED_BINDING` and
  no mutation; negative — an omitted manager is accepted as the owner.

### LL-M3 — `adjustReputation` does not resolve the landlord key that reads do
- **Where**: `src/farmbench/engine/reputation.ts#adjustReputation` / `#getCounterpartyReputation`.
- **Evidence**: writes key the map by the raw `counterpartyId`; reads redirect
  `COUNTERPARTY.landlord` to `landlordReputationKey(state)`. A write to `'landlord'` is therefore
  never observed by a read of `'landlord'`. The committed LAND-06 test (`adjustReputation(base(),
  'landlord', 30)` expecting `relationshipScore` 80) cannot hold against current source.
- **Fix**: resolve the key inside `adjustReputation` before writing
  (`counterpartyId === COUNTERPARTY.landlord ? landlordReputationKey(state) : counterpartyId`),
  and expose the resolved key in the result.
- **Regression**: positive — adjusting `'landlord'` raises `get_reputation('landlord')`; negative
  — the named and abstract keys never diverge (`reputationReport` has one landlord row).

### LL-M4 — profile selection at negotiation open is caller-controlled
- **Where**: `src/farmbench/tools/registry/advanced-systems.ts#open_negotiation`.
- **Evidence**: `profileId` wins over `counterpartyKind`, so passing `profileId: 'neg-supplier-standard'`
  with `subjectKind: 'lease'` creates a session whose `counterpartyKind` is forced to `'landlord'`
  (by `createNegotiationSession`) but whose standing was resolved as buyer standing and whose
  rounds/expiry came from the supplier profile. `make_negotiation_offer` later re-derives the
  profile from `session.counterpartyKind`, mixing two profiles in one session.
- **Fix**: when `subjectKind === 'lease'`, force `neg-landlord-standard` and the landlord standing
  source regardless of `profileId`/`counterpartyKind`; reject a mismatched profile with a
  `VALIDATION_ERROR` naming the landlord profile.
- **Regression**: positive — a lease negotiation always reports the landlord profile parameters;
  negative — a lease open with `profileId:'neg-supplier-standard'` is rejected.

### LL-M5 — the reputation report shows the stale abstract `landlord` key
- **Where**: `src/farmbench/engine/reputation.ts#reputationReport`,
  `src/farmbench/tools/registry/community.ts#get_reputation` (no-arg path).
- **Evidence**: `createReputationState` pre-seeds both `'landlord'` (via `COUNTERPARTY`) and
  `'landlord-hansen'`; `reputationReport` reads the map directly and bypasses the
  `getCounterpartyReputation` redirect, so a moved named score is accompanied by a `<landlord>: 50`
  row.
- **Fix**: have `reputationReport` resolve `COUNTERPARTY.landlord` to the active lessor key (or
  drop it from the pre-seed), and tag the row as the active lessor.
- **Regression**: positive — the no-arg report shows one landlord row with the live score;
  negative — a `landlord-hansen` adjustment never leaves a second stale landlord row.

### LL-M6 — direct `create_lease` ignores landlord standing
- **Where**: `src/farmbench/tools/registry/leases.ts#catalogLeaseRentPerAcreCents`.
- **Evidence**: rent is `parcel.annual_rent_cents_per_acre` clamped to the Story County band; no
  reputation multiplier or refusal is applied. Standing only pulls terms on renewal
  (`leaseRentMultiplier`) and renegotiation.
- **Impact**: a hostile tenant lands a new lease at the same rent as a trusted tenant.
- **Fix**: apply `leaseRentMultiplier(landlordScore)` (and a refusal band below 15) in
  `create_lease`, documenting the band.
- **Regression**: positive — score 100 yields a 5% lower lease rent; negative — score 0 is refused
  with `LANDLORD_REFUSED`.

### LL-M7 — a negotiated lease is always `fixed`
- **Where**: `src/farmbench/tools/registry/leases.ts#settle_negotiated_lease` (`structure: 'fixed'`).
- **Evidence**: the settlement ignores any structure; the four forms are only reachable via
  `create_lease` (fixed/flex/crop_share/grazing) or `lease_pasture` (grazing).
- **Fix**: carry a negotiated `structure` (validated enum) on the session and pass it to
  `createLeaseAgreement`.
- **Regression**: positive — an accepted `subjectKind:'lease'` session with `structure:'flex'`
  settles a flex lease; negative — an unknown structure is rejected before mutation.

### LL-M8 — grazing settles identically to fixed
- **Where**: `src/farmbench/engine/lease-engine.ts#leaseStructureSettlement` (the
  `structure === 'fixed' || 'grazing'` branch).
- **Evidence**: both return `{ landlordCents: annualRentCents }`. Grazing differs only in its
  pricing basis (`per_acre`/`per_aum`) and in materialising `pastureAcres`/`forageKgHa`; the cash
  schedule is the fixed two-installment schedule.
- **Fix/decide**: document grazing as a fixed-rent arrangement on a pasture field, or give it a
  grazing-specific settlement (e.g. AUM-basis in-season billing) if the "distinct cash amount"
  requirement is intended.
- **Regression**: positive — a grazing lease produces a distinct per-AUM quote from a fixed cash
  lease on the same field; negative — a grazing lease never prices from a crop-share split.

### LL-M9 — negotiation observability gaps
- **Where**: `src/farmbench/tools/registry/advanced-systems-negotiation.ts#publicNegotiationSessions`,
  `src/farmbench/engine/lease-engine.ts#decideRentRenegotiationForState`.
- **Evidence**: the public session shows `maxRounds`/`offers` but no `roundsRemaining` or next
  enabling action; and `decide_rent_renegotiation` on a request already swept to `expired` returns
  `ALREADY_DECIDED` rather than `EXPIRED` (the specific code is only emitted if the sweep has not
  run on the same day).
- **Fix**: publish `roundsRemaining` and `nextEnablingTool`; return `EXPIRED` for a request whose
  status is `expired` (distinct from `ALREADY_DECIDED`).
- **Regression**: positive — a session after one offer reports `roundsRemaining: maxRounds - 1`;
  negative — a decision on a swept request returns `EXPIRED`.

## Low

### LL-L1 — `negotiationToolEntries` omits `reopen_negotiation`
- **Where**: `src/farmbench/tools/registry/advanced-systems.ts#negotiationToolEntries`.
- **Evidence**: it filters `advancedSystemsToolEntries` only; `reopen_negotiation` is registered in
  `leases.ts` with `domain: 'negotiation'` and is absent from the view.
- **Fix**: build the view from all entries whose `tool.domain === 'negotiation'`.
- **Regression**: positive — `negotiationToolEntries` contains `reopen_negotiation`; negative — it
  still contains no non-negotiation domain.

### LL-L2 — `resolvedReputationKey` reports the abstract key for a lease negotiation
- **Where**: `src/farmbench/tools/registry/advanced-systems.ts#open_negotiation`.
- **Evidence**: a lease negotiation's `subjectId` is a **parcel** id, so
  `landlordReputationKey(state, subjectId)` finds no lease and returns `'landlord'`; the read then
  redirects through `getReputationScore` to the named lessor, so the number is right but the
  reported key is misleading.
- **Fix**: resolve to the lease record (match by `parcelId`) before calling
  `landlordReputationKey`.
- **Regression**: positive — the tool reports `resolvedReputationKey: 'landlord-hansen'` for a
  lease negotiation; negative — an unknown parcel negotiation is rejected.

### LL-L3 — conservation-break notice code `LEASE_CLARITY_BREACH`
- **Where**: `src/farmbench/engine/lease-engine.ts#applyLeaseClawback`.
- **Evidence**: the notice code is `LEASE_CLARITY_BREACH` (pinned in
  `tests/lease-settlement.test.ts` and `workers-landlord.test.ts`), not a lease-breach name.
- **Fix**: rename to `LEASE_CONSERVATION_BREACH` and update the pinned tests, or add an alias entry.
- **Regression**: positive — the breach notice resolves to the registered code; negative — an
  unregistered code fails `requireToolResultCode`.

### LL-L4 — conservation restrictions exist only through CRP enrollment
- **Where**: `src/farmbench/tools/registry/leases.ts#enroll_crp` (the only writer of
  `conservationRestriction`), `src/farmbench/engine/agronomy.ts` conservation field gate.
- **Evidence**: `create_lease`/`lease_pasture` have no conservation term input; the restriction and
  its 25000c clawback are attached only after CRP enrollment on a leased parcel.
- **Fix/decide**: if leased-land conservation terms are expected independently of CRP, add a
  lease-creation parameter and notice-day obligation; otherwise document that CRP is the sole
  conservation channel.
- **Regression**: positive — a lease created with a conservation code blocks planting and posts a
  clawback on breach; negative — an unrestricted lease is unaffected.

## Implementation status

All findings below were implemented and verified with targeted regression tests in
`tests/unit/entity-readiness/workers-landlord.test.ts` (51 passing tests, 0 failing) and
the affected engine/registry test files. Every original finding is now **Implemented and
verified**; none is blocked.

| Finding | Severity | Status | Files / symbols changed | Evidence (test/probe) |
|---|---|---|---|---|
| LL-C1 | Critical | Implemented and verified | `tools/registry/land-auctions.ts#decide_rent_renegotiation` closed `inputSchema`; `tools/input-schema-fallbacks.ts` (`TOOL_ARG_KEYS_BY_NAME`, `ALL_TOOL_ARG_KEYS`); `runner/tool-validation.ts` admission | `LL-C1 decide_rent_renegotiation is dispatchable through validation` — positive schema+dispatch, negative bogus decision |
| LL-C2 | Critical | Implemented and verified | `engine/lease-engine.ts#leaseStructureSettlementKey`, `#scheduleDueLeaseStructureSettlements`, `#settleDueCropShare`; `engine/finance/lending-night.ts` (`settlementSweepsNight`); `tools/registry/leases.ts#settle_crop_share`, `#get_lease_status` | `LL-C2 share settlement authority` — flex once (second `ALREADY_SETTLED`), passive crop-share day-215 obligation + standing dock; `flex-crop-share-remediation.test.ts` |
| LL-H1 | High | Implemented and verified | `tools/input-schema-fallbacks.ts` (`create_lease` keys with `structure`); `tools/registry/leases.ts#create_lease` description/enum validation | `flex-crop-share-remediation.test.ts#FC-5`, `LL-C1`-adjacent provider rollout (`pure-tenant-farmer-v6.test.ts#PTF-04/PTF-05/PTF-09`) |
| LL-H2 | High | Implemented and verified | `engine/lease-engine.ts#renewLeasesOnNoticeDay` (parcelId exemption removed); `engine/scenario.ts` (starting lease) | `flex-crop-share-remediation.test.ts#FC-7`; `LL-H5` renewal test |
| LL-H3 | High | Implemented and verified | `tools/registry/leases.ts#terminate_lease` (requires filed notice,  posts early-termination settlement, docks standing once, preserves clawback); `tools/input-schema-fallbacks.ts` (`terminate_lease` keys) | `LL-H3 terminate_lease requires a notice and settles`; updated `land-home-place-40.test.ts`, `pure-tenant-farmer-v6.test.ts`, `flex-crop-share-remediation.test.ts`, `land-fixes-zones-advisories.test.ts` |
| LL-H4 | High | Implemented and verified | `engine/lease-engine.ts#decideRentRenegotiationForState` (`lastRenegotiatedYearIndex`, base-rent anchor), `#renegotiateLeaseRent` | `LAND-08`, `flex-crop-share-remediation.test.ts#FL-2` |
| LL-H5 | High | Implemented and verified | `engine/lease-engine.ts#renewLeasesOnNoticeDay` (refusal sets `renewalRefusedYearIndex` even without notice), `#leaseRenewalTerms` | `LL-H5 a refused renewal ends possession` |
| LL-M1 | Medium | Implemented and verified | `tools/registry/leases.ts#lease_pasture` (`landlordId` binding + catalog validation); `tools/input-schema-fallbacks.ts` | `LL-M1 lease_pasture binds the named lessor` (positive + unknown rejection) |
| LL-M2 | Medium | Implemented and verified | `tools/registry/leases.ts#lease_pasture`, `#give_lease_notice`, `#terminate_lease`, `#enroll_crp` (`hasLeaseBindingAuthority`) | `LL-M2 lease mutations are owner-only` (all four refused) |
| LL-M3 | Medium | Implemented and verified | `engine/reputation.ts#adjustReputation` resolves the abstract `landlord` key through `landlordReputationKey` | `LAND-06` (both tests now pass), plus `LL-H5`/`LL-M6` |
| LL-M4 | Medium | Implemented and verified | `tools/registry/advanced-systems.ts#open_negotiation` forces the landlord profile for `subjectKind:'lease'`, rejects mismatched `profileId` | `LL-M4 lease negotiations use the landlord profile` |
| LL-M5 | Medium | Implemented and verified | `engine/reputation.ts#reputationReport` skips the stale abstract `landlord` row and resolves the active lessor key | `LAND-06`; report row uniqueness covered by reputation readers |
| LL-M6 | Medium | Implemented and verified | `tools/registry/leases.ts#create_lease` applies `leaseRentMultiplier(landlordScore)` and refuses below 15 (`LANDLORD_REFUSED`, added to `tool-codes.ts`) | `LL-M6 create_lease prices landlord standing` |
| LL-M7 | Medium | Implemented and verified | `tools/registry/leases.ts#settle_negotiated_lease` reads/validates `structure` (default `fixed`); `tools/input-schema-fallbacks.ts` | `LL-M7 negotiated lease carries the requested structure` |
| LL-M8 | Medium | Implemented (documented decision) | `lat.md/land-water.md` documents grazing as a fixed-rent arrangement on a pasture field priced per acre/per AUM | `lat.md` update |
| LL-M9 | Medium | Implemented and verified | `tools/registry/advanced-systems-negotiation.ts#publicNegotiationSessions` (`roundsRemaining`, `nextEnablingTool`); `engine/lease-engine.ts#decideRentRenegotiationForState` returns `EXPIRED` for a swept request | `LL-M9 negotiation observability`; `LL-C1` acceptance, `LAND-08` expired expectation updated |
| LL-L1 | Low | Implemented and verified | `tools/registry/advanced-systems.ts#negotiationToolEntries` unions `leasesToolEntries` (so `reopen_negotiation` is included) | `LL-L1 negotiationToolEntries includes reopen_negotiation` |
| LL-L2 | Low | Implemented and verified | `tools/registry/advanced-systems.ts#open_negotiation` resolves `resolvedReputationKey` from the lease landlord | `LL-M4` opens the lease with `landlord-hansen` key |
| LL-L3 | Low | Implemented and verified | `engine/lease-engine.ts#applyLeaseClawback` code renamed to `LEASE_CONSERVATION_BREACH`; pinned tests updated | `LAND-07` (updated), `lease-settlement.test.ts` (updated) |
| LL-L4 | Low | Implemented (documented decision) | `lat.md/land-water.md` documents CRP enrolment as the sole conservation-restriction channel | `lat.md` update |

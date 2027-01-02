# Findings and fixes — landlord-hansen

Re-derived from the current tree on **2026-12-30** for
`prompts/plan-prompt/workers-19-landlord-hansen.md`. All entries are **source-verified**
unless marked `committed-artifact`. **No runtime probe was performed.**

Ranking: **Critical** (core-loop blocker, state corruption, harness crash, money mint),
**High** (advertised capability dead, materially misleading, economically exploitable,
major compliance gap), **Medium** (partial mechanic, hidden state, material agent friction),
**Low** (localized schema/document/helper drift).

Historical IDs from the matching `landlord` audit are referenced where they describe the
same root cause: `LH-H1`, `LH-M1`, `LH-L1` (still open) and `LL-C1`, `LL-H2`, `LL-H3`,
`LL-H4`, `LL-H5`, `LL-M1`, `LL-M2`, `LL-M4`, `LL-M5`, `LL-M6`, `LL-M7`.

---

## Critical

### LHS-C1 — `decide_rent_renegotiation` cannot be dispatched (historical `LL-C1`)
- **Where**: `src/farmbench/tools/registry/land-auctions.ts:926-1009`
  (`decide_rent_renegotiation`, order 108.5);
  `src/farmbench/tools/registry.ts:261-280, 675-700` (`validationSchemaFor`,
  `VALIDATION_ARG_KEYS`); `src/farmbench/tools/input-schema-fallbacks.ts`
  (`TOOL_ARG_KEYS_BY_NAME`, `ALL_TOOL_ARG_KEYS`, `REQUIRED_TOOL_ARGS`);
  `src/farmbench/runner/tool-validation.ts:290-335` (`validateToolArgs`).
- **Evidence** (source-verified): the tool declares no `inputSchema` and no required-arg
  entry, so its `validationInputSchema` is the closed schema
  `validationSchemaFor('leases', true)` (`additionalProperties: false` over
  `VALIDATION_ARG_KEYS`). The handler reads `decision`/`answer` (`land-auctions.ts:949`)
  and `requestId`/`id` (948). `decision` and `answer` appear in no argument table
  (`grep` of `input-schema-fallbacks.ts` and `input-schema-fallbacks.json` `all` returns
  none; `requestId` is only admitted via the consultation required-group at
  `registry.ts:650-656`). The first `validateToolArgs` call with a `decision` key fails
  with a schema `additionalProperties` error before the handler runs.
- **Impact**: both request tools (`request_rent_renegotiation`, `negotiate_lease`) return
  `enablingTool: 'decide_rent_renegotiation'` and persist a pending request that can only
  expire. The whole landlord rent renegotiation loop is dead for schema-validated dispatch.
- **Fix**: give `decide_rent_renegotiation` a hand-written closed `inputSchema` (or add
  `TOOL_ARG_KEYS_BY_NAME['decide_rent_renegotiation'] =
  ['requestId','request_id','id','decision','answer','managerId','manager_id']` plus a
  `REQUIRED_TOOL_ARGS` entry) with `decision` enum `accept|refuse`, and register `decision`
  and `requestId` in `ALL_TOOL_ARG_KEYS`/`HANDLER_ARG_KEY_MAPS`.
- **Regression**: positive — dispatch `request_rent_renegotiation` then
  `decide_rent_renegotiation` through `validateToolArgs` + `invokeTool` and assert rent
  changes and the notice posts; negative — `{requestId, decision:'bogus'}` returns
  `VALIDATION_ERROR` and `{requestId, decision:'accept'}` on an expired request returns
  `EXPIRED`.

---

## High

### LHS-H1 — the tenant both requests and decides a rent renegotiation; repeatable for rent cuts and standing (historical `LH-H1`, `LL-H4`)
- **Where**: `src/farmbench/tools/registry/land-auctions.ts:820-923` and
  `registry/community.ts:1730-1812` (request), `lease-engine.ts:1934-2047`
  (`decideRentRenegotiationForState`), `lease-engine.ts:342-357` (`withLeaseAnnualRent`).
- **Evidence** (source-verified): tenant-owned tools create a `pending` request; the only
  decision tool (`decide_rent_renegotiation`) is owner-authorized
  (`hasLeaseBindingAuthority`) and has no counterparty actor, so the same tenant accepts its
  own request. Acceptance applies `newAnnualRentCents` (floor 0.9×fair) and `+1` standing
  (`lease-engine.ts:2011-2019`). `lastRenegotiatedYearIndex` is written but never read
  (`grep` across `src/`); no call-rate cap exists, so the cut repeats in the same year.
- **Impact**: once LHS-C1 is fixed, an agent can cut rent ~10% per accepted request, can
  repeat it, and farms `landlordStandingCents` (+400c per point, +1 per accept).
- **Fix**: make the landlord's answer derived rather than callable (accept only when the
  requested rent is inside the engine band, ≤ one renegotiation per lease-year using
  `lastRenegotiatedYearIndex`, cap the total annual change), and do not award standing for a
  self-accepted request.
- **Regression**: positive — a second request in the same lease-year is refused
  (`ALREADY_RENEGOTIATED`) and rent is unchanged; negative — an out-of-band request at the
  floor is accepted once and never raises standing.

### LHS-H2 — the opening lease (landlord-hansen's only lease) is exempt from the day-185 renewal sweep (historical `LL-H2`)
- **Where**: `src/farmbench/engine/scenario.ts:549-557` (`buildStartingState` creates the
  starting lease without `parcelId`), `src/farmbench/engine/lease-engine.ts:1659-1661`
  (`if (agreement.parcelId === undefined && (timely === null || timely > LEASE_NOTICE_DAY)) continue;`).
- **Evidence** (source-verified): with no notice filed, the sweep skips the agreement
  before computing `landlordScore`, so there is no `leaseRentMultiplier` discount, no
  missed-notice +5% uplift, no `landlordStandingDelta`, no `LEASE_RENEWAL` notice. Yet
  `namedDeadlines` publishes `lease:home_place_40:notice` and `:renewal`
  (`observe-alerts.ts:990-1010`).
- **Impact**: the default landlord relationship never exercises the only live path that
  moves landlord-hansen standing and rent on time (the farm's sole starting lease).
- **Fix**: stamp `parcelId: 'home_place_40'` on the starting lease in
  `buildStartingState` (or key the renewal on `agreement.leaseId` instead of `parcelId`).
- **Regression**: positive — on day 185 with no notice the opening lease renews with the
  +5% uplift and a `LEASE_RENEWAL` notice; negative — a timely notice terminates it and
  clears the notice entries.

### LHS-H3 — a refused renewal leaves the lease active (historical `LL-H5`)
- **Where**: `src/farmbench/engine/lease-engine.ts:1650-1740` (`renewLeasesOnNoticeDay`),
  `lease-engine.ts:724-748` (`leaseRenewalTerms`).
- **Evidence** (source-verified): when `landlordScore < 15`, `terms.renews` is false; the
  `else if (timely !== null && timely <= agreement.noticeDay)` branch does not run without
  a timely notice, so the agreement is neither renewed nor terminated. The notice string
  still reads `renewal: refused`, but the lease keeps billing the old installments.
- **Impact**: low landlord standing has no consequence beyond the message; a hostile
  tenant keeps the land.
- **Fix**: when `terms.renews === false` and no timely notice exists, mark the agreement
  terminated (or schedule a non-renewal end) and emit the refusal notice with an enabling
  tool.
- **Regression**: positive — standing below 15 with no notice terminates at renewal and no
  rent posts next year; negative — standing ≥ 15 renews on the new terms.

### LHS-H4 — `create_lease` prices the named lessor without standing (historical `LL-M6`)
- **Where**: `src/farmbench/tools/registry/leases.ts:543-691` (`create_lease`),
  `catalogLeaseRentPerAcreCents` (same file).
- **Evidence** (source-verified): rent is the catalog per-acre rent clamped to the Story
  County band; no `leaseRentMultiplier`, no refusal band. A new lease to `landlord-hansen`
  costs the same at stand 0 and stand 100.
- **Impact**: standing has no effect at lease formation; the named lessor relationship is
  economically inert until renewal.
- **Fix**: apply `leaseRentMultiplier(landlordScore)` and refuse a sub-15 score with a
  published `LANDLORD_REFUSED` (enabling tool `get_reputation`), mirroring renewal.
- **Regression**: positive — score 100 yields a 5% lower rent; negative — score 0 is
  refused with `LANDLORD_REFUSED` and state is unchanged.

### LHS-H5 — terminating a lease does not release the leased parcel or field
- **Where**: `src/farmbench/tools/registry/leases.ts:2361-2454` (`terminate_lease`),
  `src/farmbench/engine/lease-engine.ts:1691-1708` (termination branch of the notice sweep).
- **Evidence** (source-verified): both paths set `agreement.terminated = true` only; the
  parcel keeps `tenure: 'leased'` and the field stays plantable. No plant/crop gate reads
  `agreement.terminated` (`grep` over `agronomy.ts`, `crop-operations.ts`, `field-work.ts`).
- **Impact**: an agent can terminate the 40-acre lease with `landlord-hansen` and keep
  farming the land with no rent — an economic leak in the lessor relationship.
- **Fix**: on termination, either release the parcel/field (or mark a possession end day)
  and gate field work on an active lease for the parcel.
- **Regression**: positive — after termination the parcel is not plantable and no rent
  posts; negative — an active lease still permits planting and bills rent on days 1/215.

---

## Medium

### LHS-M1 — generic landlord reads resolve only the first active lease's lessor (historical `LH-M1`)
- **Where**: `src/farmbench/engine/reputation.ts:161-177` (`landlordReputationKey` no-lease
  branch), `src/farmbench/engine/scoring.ts:684` (`landlordStandingCents`).
- **Evidence** (source-verified): `active?.landlordId ?? COUNTERPARTY.landlord` uses
  `agreements.find(...)`. With two active leases from different lessors, NAV, the
  `get_reputation('landlord')` redirect and `open_negotiation` all price only the first.
- **Fix**: resolve per lease for NAV (sum or per-lessor buckets) and require a `leaseId`
  for the generic redirect, publishing the active lessor key in the result.
- **Regression**: positive — two leases with different lessors produce two implied
  standing buckets (or an explicit aggregate); negative — a second lessor's standing change
  moves NAV.

### LHS-M2 — `lease_pasture` omits `landlordId` so grazing standing splits to the abstract key (historical `LL-M1`)
- **Where**: `src/farmbench/tools/registry/leases.ts:1833-1851` (`lease_pasture`),
  `reputation.ts:161-177`.
- **Evidence** (source-verified): `createLeaseAgreement({..., structure:'grazing', ...})`
  has no `landlordId`; `landlordReputationKey(state, leaseId)` then returns `'landlord'`.
  Writes go to `landlord`; reads redirect to `landlord-hansen`.
- **Fix**: default `landlordId` to the first catalog lessor and accept/validate
  `landlordId` mirroring `create_lease`.
- **Regression**: positive — a pasture lease binds `landlord-hansen`; negative — an
  unknown landlord id is rejected with `UNKNOWN_LANDLORD`.

### LHS-M3 — no landlord standing / next enabling tool on lease discovery
- **Where**: `src/farmbench/tools/registry/leases.ts:2229-2286` (`get_lease_status`),
  `observe-views.ts:8097-8112` (observation reputation row).
- **Evidence** (source-verified): `get_lease_status` returns the agreement (with
  `landlordId`) but no standing, band, terms multiplier or enabling tool; the observation
  row carries `score`/`band` but no `enablingTool`.
- **Fix**: add a `landlordStanding` block (`{id, score, band, termsMultiplier,
  nextEnablingTool: 'request_rent_renegotiation' | 'get_reputation'}`) to
  `get_lease_status` and the observation row.
- **Regression**: positive — the read discloses the band and next tool; negative — the
  band matches `get_reputation('landlord-hansen')` at all times.

### LHS-M4 — the report shows a stale abstract `landlord` row beside `landlord-hansen` (historical `LL-M5`)
- **Where**: `src/farmbench/engine/reputation.ts:461-486` (`reputationReport`),
  `reputation.ts:518-525` (`createReputationState`), `observe-views.ts:8097`.
- **Evidence** (source-verified): `createReputationState` pre-seeds both `'landlord'` (via
  `COUNTERPARTY`) and `'landlord-hansen'`; `reputationReport` iterates the map directly, so
  a moved named score is paired with a stale `landlord: 50` row.
- **Fix**: drop `landlord` from the pre-seed or have `reputationReport` resolve the alias to
  the active lessor key and tag the row.
- **Regression**: positive — the no-arg report shows one landlord row with the live score;
  negative — a `landlord-hansen` adjustment leaves no second row.

### LHS-M5 — the requested rent is silently replaced by the engine offer (historical `LH-L1`)
- **Where**: `src/farmbench/engine/lease-engine.ts:1031-1109` (`renegotiateLeaseRent` —
  `ABOVE_FAIR` caps at `maximumAnnualRentCents`), `lease-engine.ts:1980-2001`
  (`decideRentRenegotiationForState` recomputes the offer at decision time).
- **Evidence** (source-verified): a request above fair max is accepted but the applied
  `newAnnualRentCents` is the cap, not the request; the decision recomputes the fair rent
  from the current state rather than the quoted request.
- **Fix**: persist the quoted offer on the request and either honour it or return
  `NOT_ACCEPTABLE` with the cap stated, so the agent is not surprised.
- **Regression**: positive — an accepted request above max returns the applied cap in the
  notice; negative — a request below the floor is `NOT_ACCEPTABLE` with rent unchanged.

### LHS-M6 — four lease tools lack the owner-binding gate (historical `LL-M2`)
- **Where**: `src/farmbench/tools/registry/leases.ts`: `lease_pasture`, `give_lease_notice`,
  `terminate_lease`, `enroll_crp` (none call `hasLeaseBindingAuthority`).
- **Evidence** (source-verified): `create_lease`, `settle_negotiated_lease`,
  `negotiate_lease`, `request_rent_renegotiation`, `decide_rent_renegotiation` all call it.
- **Fix**: add `hasLeaseBindingAuthority` to the four missing handlers.
- **Regression**: positive — `managerId: 'W-foreman'` is refused `UNAUTHORIZED_BINDING`
  with no mutation; negative — an omitted manager is accepted as owner.

### LHS-M7 — lease negotiation profile/identity is caller-mixed (historical `LL-M4`, `LL-L2`)
- **Where**: `src/farmbench/tools/registry/advanced-systems.ts:404-478` (`open_negotiation`).
- **Evidence** (source-verified): `profileId` wins over `counterpartyKind`, so a lease
  subject with a supplier profile creates a session whose `counterpartyKind` is forced to
  `landlord` while profile rounds/expiry come from the supplier; `subjectId` is a parcel id
  so `landlordReputationKey(state, subjectId)` reports the abstract key.
- **Fix**: force `neg-landlord-standard` for `subjectKind === 'lease'`, reject mismatches,
  and report the resolved lessor key (parcel → active lease).
- **Regression**: positive — a lease negotiation always reports the landlord profile and
  `landlord-hansen`; negative — a lease open with `profileId: 'neg-supplier-standard'` is
  `VALIDATION_ERROR`.

---

## Low

### LHS-L1 — `adjustReputation('landlord')` is not redirected (historical `LL-M3`)
- **Where**: `src/farmbench/engine/reputation.ts:196-243` (`adjustReputation`).
- **Evidence** (source-verified): writes key the map by the raw id; reads redirect
  `landlord` → `landlordReputationKey(state)`. A write to `'landlord'` is unread.
- **Fix**: resolve the alias inside `adjustReputation` and return the resolved key.
- **Regression**: positive — adjusting `'landlord'` is observed by `get_reputation('landlord')`;
  negative — the named and abstract keys never diverge.

### LHS-L2 — landlord catalog `acres: 40` is never read
- **Where**: `src/farmbench/catalog/data/community/landlords.json`, `catalog/schemas.ts:787-799`.
- **Evidence** (source-verified): only `community.landlords[].id` is consumed
  (`registry/leases.ts:594, 757`); `acres` is unused by any handler.
- **Fix**: validate `create_lease`/`lease_pasture` against the lessor's catalog acres or
  drop the field.
- **Regression**: positive — leasing more acres than the lessor holds is refused or
  documented; negative — the catalog row remains schema-valid.

### LHS-L3 — a Night-swept expired renegotiation returns `ALREADY_DECIDED`
- **Where**: `src/farmbench/engine/lease-engine.ts:1946-1975`
  (`decideRentRenegotiationForState`).
- **Evidence** (source-verified): the `EXPIRED` code is returned only by the in-call
  expiry check; a request already `expired` from the Night sweep hits
  `status !== 'pending'` first and returns `ALREADY_DECIDED`.
- **Fix**: return `EXPIRED` when the persisted status is `expired`.
- **Regression**: positive — a decision on a swept request returns `EXPIRED`; negative — a
  genuinely decided request still returns `ALREADY_DECIDED`.

### LHS-L4 — duplicate renegotiation surfaces
- **Where**: `registry/community.ts:1730-1812` (`negotiate_lease`) and
  `registry/land-auctions.ts:820-923` (`request_rent_renegotiation`).
- **Evidence** (source-verified): both create pending requests in
  `landAuctions.renegotiations` with different id prefixes and pricing models (a flat
  score-based discount vs. the commodity-cycle offer).
- **Fix**: collapse to one authority (one handler, one id scheme, one pricing model).
- **Regression**: positive — the registry exposes a single renegotiation request tool;
  negative — no request id namespace collision.


---

## Implementation status (2026-01-02)

Every finding below is implemented in the current tree and verified by the new
regression suite `tests/unit/entity-readiness/workers-landlord-hansen.test.ts`
(26 tests, `bun test`) plus the shared `tests/unit/entity-readiness/workers-landlord.test.ts`
(51 tests). Nothing was left partial or deferred.

| ID | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| LHS-C1 | Critical | Implemented and verified | `tools/registry/land-auctions.ts` (`decide_rent_renegotiation` closed `inputSchema` with `requestId`/`decision` enum) | `LHS-C1` tests: schema accepts `{requestId, decision:'accept'}` and applies the rent; `decision:'bogus'` fails `validateToolArgs` |
| LHS-H1 | High | Implemented and verified | `engine/lease-engine.ts` (`decideRentRenegotiationForState` — one accept per lease-year via `lastRenegotiatedYearIndex`, `offer.accepted` band gate, accept no longer awards standing); `tools/registry/land-auctions.ts` (`existingRenegotiationForLeaseYear` per-year request cap) | `LHS-H1` tests: second request → `ALREADY_RENEGOTIATED_THIS_YEAR`; accept leaves standing unchanged; refuse leaves rent unchanged |
| LHS-H2 | High | Implemented and verified | `engine/lease-engine.ts` (`renewLeasesOnNoticeDay` no longer skips `parcelId === undefined`; keys per `leaseId`, +5% missed-notice uplift, `LEASE_RENEWAL` notice, standing delta) | `LHS-H2`: opening lease `home_place_40` renews at day 185 with the uplift and notice |
| LHS-H3 | High | Implemented and verified | `engine/lease-engine.ts` (`renewalRefusedYearIndex`, `releaseRefusedLeaseGrounds`, `releaseLeaseGround`); `engine/finance/obligations-night.ts` (`leaseRentNight` release) | `LHS-H3`: standing < 15 refuses renewal and the ground is released next term |
| LHS-H4 | High | Implemented and verified | `tools/registry/leases.ts` (`create_lease` applies `leaseRentMultiplier(landlordScore)` and `LANDLORD_REFUSED` below 15) | `LHS-H4`: trusted standing lowers rent; score 10 refused without mutation |
| LHS-H5 | High | Implemented and verified | `tools/registry/leases.ts` (`terminate_lease` retires the agreement and drops the parcel/field and field-bound records) | `LHS-H5`: terminate after notice retires the lease and drops `home_place_40` |
| LHS-M1 | Medium | Implemented and verified | `engine/reputation.ts` (`landlordReputationKeys`); `engine/scoring.ts` (`landlordStandingCents` sums one bucket per distinct active lessor); `tools/registry/community.ts` (`get_reputation('landlord')` publishes `resolvedId`) | `LHS-M1`: a second lessor's +10 standing moves NAV by +4,000c |
| LHS-M2 | Medium | Implemented and verified | `tools/registry/leases.ts` (`lease_pasture` accepts/validates `landlordId`, defaults the catalog lessor (see `resolveLeaseNegotiationLandlordId`) | `LHS-M2`: default binds `landlord-hansen`, unknown id → `UNKNOWN_LANDLORD` |
| LHS-M3 | Medium | Implemented and verified | `tools/registry/leases.ts` (`get_lease_status` adds `landlordStanding {id, score, band, termsMultiplier, catalogAcres, nextEnablingTool}`); `engine/observe-views.ts` (`reputation[]` row adds `nextEnablingTool`) | `LHS-M3`: status block and observation row disclose band + `request_rent_renegotiation` |
| LHS-M4 | Medium | Implemented and verified | `engine/reputation.ts` (`reputationReport` filters the abstract `landlord` row); `engine/observe-views.ts` (`reputation` projection filters the abstract row) | `LHS-M4`: neither report nor observation exposes a stale `landlord` row |
| LHS-M5 | Medium | Implemented and verified | `engine/lease-engine.ts` (`renegotiateLeaseRent` anchored to `baseAnnualRentCents`; `decideRentRenegotiationForState` returns `NOT_ACCEPTABLE` when out of band) | `LHS-M5`: the quoted engine offer is applied verbatim on accept |
| LHS-M6 | Medium | Implemented and verified | `tools/registry/leases.ts` (`hasLeaseBindingAuthority` added to `lease_pasture`, `give_lease_notice`, `terminate_lease`, `enroll_crp`) | `LHS-M6`: non-owner manager → `UNAUTHORIZED_BINDING`, state unchanged |
| LHS-M7 | Medium | Implemented and verified | `tools/registry/advanced-systems.ts` (`open_negotiation` forces `neg-landlord-standard` for lease subjects, rejects other profiles, resolves the named lessor); `tools/registry/leases.ts` (`resolveLeaseNegotiationLandlordId`) | `LHS-M7`: lease open resolves `landlord-hansen`; supplier profile rejected |
| LHS-L1 | Low | Implemented and verified | `engine/reputation.ts` (`adjustReputation` resolves the abstract `landlord` key through `landlordReputationKey`) | `LHS-L1`: adjusting `landlord` updates `landlord-hansen`; no abstract row written |
| LHS-L2 | Low | Implemented and verified | `tools/registry/leases.ts` (`get_lease_status.landlordStanding.catalogAcres` now reads the catalog `landlords[].acres` field) | `LHS-M3` test asserts `catalogAcres === 40` |
| LHS-L3 | Low | Implemented and verified | `engine/lease-engine.ts` (`decideRentRenegotiationForState` returns `EXPIRED` when the persisted status is `expired`) | `LHS-L3`: swept request → `EXPIRED` |
| LHS-L4 | Low | Implemented and verified | `tools/input-schema-fallbacks.ts` (`ENV_TOOL_NAME_ALIASES.negotiate_lease → request_rent_renegotiation`); single canonical handler | `LHS-L4`: alias resolves to the canonical handler |

### Intentional behaviour changes

- `decide_rent_renegotiation` accepting a request no longer awards landlord standing; only
  the refusal penalty remains. The landlord's consent is now derived from the engine band
  (an out-of-band offer returns `NOT_ACCEPTABLE`) and capped at one per lease-year.
- `landlordStandingCents` in NAV now sums one bucket per distinct active lessor instead of
  pricing only the first active lease; for the single-opening-lease state the value is
  unchanged.
- `get_reputation('landlord')` now publishes `resolvedId` for the lessor key it answered.
- `LHS-L2` did not add a hard acreage cap on `create_lease`: the catalog ships one named
  lessor (40 acres) while the catalog also lists 80-acre parcels; a hard cap would refuse
  valid catalog leases. Instead the lessor's published `acres` is now surfaced on
  `get_lease_status.landlordStanding.catalogAcres`.

### Unrelated pre-existing failure observed

`tests/standing-pricing.test.ts` → `T03-04 standing pricing > lender reputation terms price
interest with a neutral no-op` fails in the current working tree (`expected 5001644,
received 5001164`) on an unrelated lender-interest path; none of the files changed here
touch it. Left untouched per scope.

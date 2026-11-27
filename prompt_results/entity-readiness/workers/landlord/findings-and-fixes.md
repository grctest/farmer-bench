# Findings and fixes — Landlord

Severity key: **Critical** = core-loop blocker, state corruption, harness crash or money mint. **High** = advertised capability dead, materially misleading, economically exploitable or major compliance gap. **Medium** = partial mechanic, hidden state or material agent friction. **Low** = localized schema/document/helper drift.

All findings are **source-verified** in the current tree. Runtime behavior is **not re-probed**. Counts: Critical 0 · High 5 · Medium 6 · Low 3.

---

## LAND-01 — High — No named landlord entity exists in any catalog

**Finding.** `COUNTERPARTY.landlord` is a string key (`reputation.ts:21`), and the starting lease is tied to catalog parcel `home_place_40` (`scenario.ts:306-341`), but `loadCommunityCatalog` (`catalog/community.ts:9`) loads only `neighbours.json` (7 `neighbour-*` rows, no lessor), no parcel carries a lessor id, and `LeaseAgreement` (`lease-engine.ts:37-64`) has no `counterpartyId`/lessor field. The farmer can only ever address an abstract `landlord` key. **Material reachability gap** for a counterparty persona. Evidence class: source-verified.

**Fix.** Add a named lessor entity to `src/farmbench/catalog/data/community/neighbours.json` (or a dedicated `landlords.json` loaded by `catalog/community.ts#loadCommunityCatalog`), extend `CommunityCatalogSchema` in `catalog/schemas.ts`, thread `landlordId` into `LeaseAgreement` (`engine/lease-engine.ts#createLeaseAgreement`) and into `leasesToolEntries#create_lease`, and resolve standing from that id in `engine/reputation.ts`.

- **Positive regression scenario:** with a named lessor `landlord-hansen` seeded, `create_lease` persists `landlordId`, and `get_reputation({counterpartyId:'landlord-hansen'})` returns its score; renewal re-prices from that same id.
- **Negative regression scenario:** `create_lease` with an unknown/missing `landlordId` returns `UNKNOWN_LANDLORD` and leaves land, leases, cash and NAV unchanged; `assertStateInvariants` rejects a lease whose `landlordId` is not in the catalog.

---

## LAND-02 — High — Landlord standing is split across two disjoint keys and never reaches NAV

**Finding.** `request_rent_renegotiation` (`tools/registry/land-auctions.ts:601-604,629,671`) and `negotiate_lease` (`tools/registry/community.ts:757,763,807`) read/adjust the `'landlord'` key; `renewLeasesOnNoticeDay` reads/adjusts `lease:${leaseId}` (`engine/lease-engine.ts:1184-1199`). `COUNTERPARTY.landlord` has no live reader anywhere. `scoring.ts#environmentalQualityBreakdown` (`:366-435`) prices only `neighbours[].standing`, so neither key enters NAV. Good dealing therefore does not carry into renewal terms or the score. Evidence class: source-verified.

**Fix.** Introduce one resolver `engine/reputation.ts#landlordReputationKey(state, leaseId)` returning the catalog lessor id, use it in `lease-engine.ts#renewLeasesOnNoticeDay` (replace the `lease:${id}` literal at `:1184-1186,1193-1197`) and in both renegotiation tools; add a signed `landlordStandingCents` bucket to `scoring.ts#environmentalQualityBreakdown` and include it in `totalCents` (`:418-425`) with a neutral default.

- **Positive regression scenario:** raise `landlord` standing to 85 via good dealing; day-185 renewal reads the same id, grants the published discount, and terminal NAV increases by the new signed bucket while ledger remains balanced.
- **Negative regression scenario:** a default lowers standing to 25; the renewal is refused or re-priced upward and NAV decreases; an absent standing seam yields exactly 0 adjustment and `assertNavBreakdownReconciles` still passes.

---

## LAND-03 — High — The catalog's 35% relationship weight is never read by the engine

**Finding.** `relationship_weight_pct: 35` lives in `catalog/data/negotiation/profiles.json:41` and `catalog/schemas.ts:913`, but no engine code reads it. `engine/negotiation.ts#seededReservationPriceCents` (`:104-125`) and `#openingCounterQuoteCents` (`:138-159`) instead use a hardcoded `relationshipFactor = 1 - (score-50)/200` floored at 0.25. The published 35% is inert; relationship sensitivity is an undocumented constant. Evidence class: source-verified.

**Fix.** In `engine/negotiation.ts`, thread `profile.relationship_weight_pct` into `seededReservationPriceCents`, `openingCounterQuoteCents` and `counterQuoteForRound` (replace the literal `/200` and `Math.max(0.25, …)` at `:105-108,138-142` with a derived factor `1 - (weight/100) * ((score-50)/50) * 0.5`, clamped to a published band), and expose the resolved factor in `publicNegotiationSessions`.

- **Positive regression scenario:** with `neg-landlord-standard` (35%), a score of 85 yields the catalog-derived concession/spread and a bounded accepted price in both `farmer_buys` and `farmer_sells` directions.
- **Negative regression scenario:** a crafted profile with `relationship_weight_pct: 0` makes relationshipScore irrelevant; a profile above the schema maximum is rejected by `catalog/negotiation.ts#parseNegotiationCatalog`.

---

## LAND-04 — High — Negotiation outcome is disconnected from lease creation

**Finding.** `open_negotiation` accepts `subjectKind:'lease'` (`advanced-systems.ts:305-312`) and the profile is named "Landlord renewal", but `settle_negotiated_sale` rejects every non-`output` subject (`:502-511`). No handler links an accepted lease session to `leasesToolEntries#create_lease`, which hardcodes `source:'negotiated'` (`leases.ts:180`) without a session id. The bargaining loop and the lease loop are two parallel machines. Evidence class: source-verified.

**Fix.** Add a `settle_negotiated_lease` tool in `tools/registry/advanced-systems.ts` (or `leases.ts`) that requires an accepted session with `subjectKind==='lease'`, reads `negotiationAgreedPriceCents` (`engine/negotiation.ts#390`), validates the session's `counterpartyId`/`subjectId` against `createLeaseAgreement`, and calls it with `source:'negotiated'` and `sessionId` stored on `LeaseAgreement`. Guard with `note==='settled'` like `settle_negotiated_sale` (`:521-527`).

- **Positive regression scenario:** open → offer → accept a `lease` session, call `settle_negotiated_lease`, observe a lease with agreed rent bound to the session and the field planted in the same season.
- **Negative regression scenario:** calling settle on an open/refused/expired session, or a second call on a settled session, returns `PRECONDITION_FAILED`/`ALREADY_SETTLED` and leaves leases, cash and NAV unchanged.

---

## LAND-05 — High — Caller rent is honored but reported as ignored; above-fair rent is unbounded

**Finding.** `leases.ts#create_lease` reads `annualRentCentsPerAcre` at `:146-162`, passes the clamped value into `createLeaseAgreement` (`:172-181`), yet reports the key in `ignoredArgs` (`:222-225`). Separately, `engine/lease-engine.ts#renegotiateLeaseRent` computes `maximumAnnualRentCents` (`:900`) but on `ABOVE_FAIR` (`:926-935`) accepts and writes the caller's unbounded `requestedAnnualRentCents`. Evidence class: source-verified.

**Fix.** For `create_lease`, derive rent from `STORY_COUNTY_LAND.cashRentCentsPerAcre` (with soil class via `leaseAuctionReserveCentsPerAcre`) and only echo the supplied key in `ignoredArgs`, matching the handler's claim; for `renegotiateLeaseRent`, clamp `newAnnualRentCents` to `[minimumAnnualRentCents, maximumAnnualRentCents]` on all acceptance branches and return `reason:'ABOVE_FAIR'` with the capped value.

- **Positive regression scenario:** a caller supplies an extreme rent; the handler ignores it, posts the engine-derived band rent, and `ignoredArgs` matches the actual source.
- **Negative regression scenario:** a renegotiation request above `maximumAnnualRentCents` is either refused or capped, never written verbatim; cash and NAV remain bounded by the published band.

---

## LAND-06 — Medium — Negotiation standing read through buyer-standing, not the reputation key

**Finding.** `advanced-systems.ts:348` uses `getBuyerStanding(state, counterpartyId).score`; `engine/buyer-standing.ts:50-59` averages reputation with `extendedSystems.marketSalePaths.counterpartyStanding[counterpartyId]` when present. A landlord can therefore inherit an unrelated delivery-standing signal, and no code reads `COUNTERPARTY.landlord`. Evidence class: source-verified.

**Fix.** In `advanced-systems.ts#openNegotiationTool`, replace `getBuyerStanding(...).score` with `getReputationScore(state, COUNTERPARTY.landlord)` for `counterpartyKind==='landlord'` (keep `getBuyerStanding` for buyer-typed sessions), and record `standingSource` in the returned data.

- **Positive regression scenario:** with a landlord reputation of 80 and an unrelated buyer delivery-standing of 10, the landlord negotiation relationshipScore is 80 and terms reflect it.
- **Negative regression scenario:** a caller supplies `relationshipScore:100` but state score is 20; the ignored arg is echoed and the session records 20.

---

## LAND-07 — Medium — Leased-parcel CRP rental/breach is silently inert; no lease conservation clawback

**Finding.** `leases.ts#enroll_crp` (`:1195-1223`) admits a leased parcel with an active leaseId, but `engine/finance/transfers-night.ts#crpRentalNight` filters `tenure === 'owned'` (`:275-279`), so no rental, breach fine or notice is ever produced for leased land. No `LeaseAgreement` field carries a conservation restriction; `programs.ts#crpEnrollmentEffects` is barrel-only. Real clawbacks exist only for land enterprises (`land-enterprises.ts:301-320,440-497`). Evidence class: source-verified.

**Fix.** Remove the `tenure === 'owned'` restriction in `crpRentalNight` and require an active lease id for leased parcels; add `conservationRestriction?: {code, noticeDay, clawbackCents}` to `LeaseAgreement` via `lease-engine.ts#createLeaseAgreement`, enforce it in `engine/agronomy.ts#createAgronomySystem`, and post breach clawbacks through `lease-engine.ts#applyLeaseClawback` using `postLedgerEntry`.

- **Positive regression scenario:** a leased CRP parcel with no crop stand pays rent on day 200; planting it triggers a balanced clawback posting and a `LEASE_CLARITY_BREACH` notice.
- **Negative regression scenario:** an owned CRP parcel pays once; a leased parcel without an active lease is rejected at enrollment; neither path posts twice.

---

## LAND-08 — Medium — Rent-renegotiation expiry is dead code

**Finding.** `lease-engine.ts#RENT_RENEGOTIATION_EXPIRY_DAYS` (`:952`), `#expireRentRenegotiations` (`:1259-1282`) and the `RENT_RENEGOTIATION_EXPIRED` notice (`financial-lifecycle.ts:343-362`) never fire: both `request_rent_renegotiation` (`land-auctions.ts:622,626`) and `negotiate_lease` (`community.ts:755,760-785`) persist terminal `accepted`/`refused` statuses synchronously. `expireRentRenegotiationsForState` has no caller. Evidence class: source-verified.

**Fix.** Either (a) make both tools persist `status:'pending'` with a decision deadline and add a public `decide_rent_renegotiation` tool that resolves it before expiry, wiring `expireRentRenegotiationsForState` into `lending-night.ts#settlementSweepsNight`; or (b) delete the expiry machinery and its notice from the published surface. Choose explicitly and document in `lat.md/tool-catalog.md`.

- **Positive regression scenario:** a pending request survives 14 days, is observable via `get_lease_status`, and is decided by the new tool before expiry with balanced rent terms.
- **Negative regression scenario:** an unanswered pending request expires on day 14 with `RENT_RENEGOTIATION_EXPIRED`, leaving rent, cash and NAV unchanged.

---

## LAND-09 — Medium — Late rent has no landlord-standing consequence

**Finding.** `obligations-night.ts:297-306` records only a `paymentFailureCandidate`; `lending-night.ts:152-175` promotes it to `finance.mandatoryPaymentFailure`. No `adjustReputation` touches the landlord on that path, so "late payment → worse terms" (persona stage 2) is not simulated. Evidence class: source-verified.

**Fix.** In `engine/finance/obligations-night.ts#leaseRentNight`, when `shortfallCents > 0`, call `adjustReputation(next, COUNTERPARTY.landlord, -4, 'lease rent late', clock)` once per lease per due day, guarded by a `lease:<id>:late:<year>:<day>` application key to avoid repeat hits.

- **Positive regression scenario:** timely payment leaves standing unchanged; renewal improves it by the published `landlordStandingDelta`.
- **Negative regression scenario:** a missed day-215 payment docks exactly 4 points once, produces a specific notice, and cannot be docked twice by re-running the Night pass.

---

## LAND-10 — Medium — Negotiation offer expiry is absent from `buildObservation` deadlines

**Finding.** `namedDeadlines` (`observe-alerts.ts:448-487`) publishes lease notice/renewal/rent, certification and insurance deadlines but no negotiation-session expiry. The 14-day expiry is only in `get_negotiation_status` and the `NEGOTIATION_EXPIRED` notice. A text-only agent that does not call the narrow status tool can miss the window. Evidence class: source-verified.

**Fix.** Add a loop over `state.negotiation?.sessions` in `observe-alerts.ts#namedDeadlines` pushing `negotiation:<sessionId>:expiry` with kind `negotiation_expiry`, `expiresYearIndex`/`expiresDay`, and enabling tool `get_negotiation_status`; surface through `buildObservation` (`observe.ts#buildObservation`).

- **Positive regression scenario:** a session opened with 14-day expiry appears in the observation deadline list with the correct date and enabling tool before lapse.
- **Negative regression scenario:** an expired/accepted session is not listed; a missed offer yields `EXPIRED` on the next offer call plus the expiry notice.

---

## LAND-11 — Medium — Invariants do not reject duplicate leases or vanished rent

**Finding.** `invariants.ts#assertUniqueIds` (`:789-844`) covers parcels, machines, loans, structures, inventory, herds, apiary, events, obligations, notices, scheduled items, work orders and fields, but not `state.leases.agreements`, and there is no unpaid-rent obligation check. `create_lease`'s `ALREADY_HELD` guard (`leases.ts:135-137`) is tool-only. Evidence class: source-verified.

**Fix.** Add `assertUnique(state.leases?.agreements.map(a=>a.leaseId) ?? [], 'lease')` plus a per-field/parcel leased-agreement uniqueness check in `engine/state/invariants.ts#assertUniqueIds`, and an obligation check that any non-terminated fixed/grazing lease has its due-day scheduled rent item; call from the hub and from persisted reads.

- **Positive regression scenario:** a normal lease set passes invariants across a tick and a year boundary.
- **Negative regression scenario:** injected state with two agreements on one field or a missing due rent item fails `assertStateInvariants` with a single subsystem-named error.

---

## LAND-12 — Medium — `ORG_OWNER_ID` does not gate lease binding

**Finding.** `ORG_OWNER_ID` (`delegation.ts:29`) governs task review and work-order delegation only; no lease handler checks it. Any dispatcher caller with the tool available can bind the farm to a lease, renegotiate rent or terminate it, independent of manager identity. Evidence class: source-verified.

**Fix.** Add an owner-authority predicate to `leases.ts#leasesToolEntries` and `land-auctions.ts#request_rent_renegotiation` (and `community.ts#negotiate_lease`) using `ORG_OWNER_ID` and `state.workers`/`managerId`, returning `UNAUTHORIZED_BINDING` with an enabling tool (`assign_report`/`hire_worker`) when absent; mirror in `availableToolsForState` (`registry.ts:498`) via a tool `available` predicate.

- **Positive regression scenario:** owner-bound lease calls succeed from the opening state (owner is `W-owner`).
- **Negative regression scenario:** a call with an explicit non-owner manager id is rejected without state mutation and reports the enabling path.

---

## LAND-13 — Low — Documented symbols do not exist

**Finding.** The prompt and docs cite `tools/registry/advanced-systems.ts#negotiationToolEntries` and `engine/negotiation.ts#counterpartyKind`. The real exports are `advancedSystemsToolEntries` (`advanced-systems.ts:1820`) and a `counterpartyKind` **field** (`advanced-systems-state.ts:70`, assigned at `negotiation.ts:224`). Evidence class: source-verified.

**Fix.** Either add a narrow `export const negotiationToolEntries = advancedSystemsToolEntries.filter(...)` alias with a `@lat:` ref, or update `lat.md/tool-catalog.md` and the persona prompt to name `advancedSystemsToolEntries` and the `NegotiationSessionState.counterpartyKind` field.

- **Positive regression scenario:** `lat check` resolves the documented source symbol to a real export.
- **Negative regression scenario:** a stale link fails validation rather than silently pointing at a non-existent symbol.

---

## LAND-14 — Low — Advisory notice helpers and a missing schema key

**Finding.** `leases.ts#leaseNoticeRequiredDay` (`:15`) and `#missedNoticeRecurrenceDay` (`:52`) appear only in public barrels (`public/engine.ts:601-628`), with no live engine/tool caller. `get_lease_status` (`leases.ts:1026`) has no per-tool fallback key entry in `input-schema-fallbacks.json` and no `REQUIRED_TOOL_ARGS` entry in `registry.ts:258-313`, so its provider-facing schema omits `leaseId`/`lease_id` even though the handler reads them. Evidence class: source-verified.

**Fix.** Wire the notice helpers into `lease-engine.ts#renewLeasesOnNoticeDay` (replace hardcoded `LEASE_NOTICE_DAY`/day-185 assumptions) or remove them from the published barrels; add `get_lease_status: ['leaseId','lease_id']` to `TOOL_ARG_KEYS_BY_NAME` in `tools/input-schema-fallbacks.json` and regenerate `exportToolSchemas`.

- **Positive regression scenario:** a provider can call `get_lease_status({lease_id:...})` with a closed schema and receive one lease; notice recurrence is computed by the live helper.
- **Negative regression scenario:** an unknown lease id returns `UNKNOWN_LEASE`; a schema with unknown keys remains rejected by `validateToolArgs`.

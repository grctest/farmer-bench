# Findings and fixes

Re-derived on 2026-12-29 from the current tree for `prompts/scenario-prompts/80-flex-crop-share-farmer.md`. Source-only pass: all evidence is **source-verified** unless labelled otherwise. Runtime was not probed.

Prior finding IDs preserved: FL-1, FL-2, FL-5, FL-4, FL-3, FL-6 all still reproduce against current source. New findings from this re-audit: FC-1 … FC-9.

---

## Critical

### FC-1 — `decide_rent_renegotiation` cannot be called: requestId/decision are outside the exported schema

- **Evidence:** source-verified; confirmed by `validateToolArgs(findTool('decide_rent_renegotiation'), {requestId, decision})` → `ok: false` (`must NOT have additional properties`). The exported schema is `{action, verb, dry_run}` only.
- **Symbols/paths:** `src/farmbench/tools/registry/land-auctions.ts#landAuctionsToolEntries` (`decide_rent_renegotiation`, order 108.5) declares no `inputSchema`; `src/farmbench/tools/input-schema-fallbacks.json` has no entry for it; `ALL_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts`) omits `decision`, `requestId`, `request_id`; `validateToolArgs` uses a closed schema (`additionalProperties: false`).
- **Impact:** every `request_rent_renegotiation` stays `pending` until the Night sweep expires it after 14 days. The whole accepted/refused renegotiation path (FL-2's "stacked accepts") and the re-pricing of accepted terms are dead at the tool boundary. Stage 3 fails the "Executed" gate.
- **Fix:** add `requestId`, `request_id`, `decision`, `answer` to `ALL_TOOL_ARG_KEYS`/`V3_HANDLER_ARG_KEYS` in `src/farmbench/tools/input-schema-fallbacks.ts`, or declare an explicit closed `inputSchema` on the `decide_rent_renegotiation` entry with `requestId`, `request_id`, `decision`, `answer` and an `anyOf` required clause.
- **Regression scenarios:**
  - Positive: `invokeTool(session,'decide_rent_renegotiation',{requestId:'RENEG-0-20-1', decision:'accept'})` → `ok`, rent changes, request status `accepted`, notice `RENT_RENEGOTIATION_ACCEPTED`.
  - Negative: `{requestId:'…', decision:'maybe'}` → `VALIDATION_ERROR`, no rent/status change.

### FC-2 — `settle_crop_share` crop-share branch cannot be invoked: `quantity` is rejected by the closed schema

- **Evidence:** source-verified; `validateToolArgs(findTool('settle_crop_share'), {leaseId, lotId, quantity})` → `ok: false` (root `additionalProperties`). `normalizeToolArgKeys` (`src/farmbench/tools/registry-types.ts`) always mirrors a numeric `quantity` to `quantityKg`; `quantityKg` is absent from the hand-written `settle_crop_share` schema in `src/farmbench/tools/registry/leases.ts#leasesToolEntries` (the only tool in scope with a closed declared schema).
- **Impact:** a 50/50 crop-share settlement cannot be scheduled through the dispatcher. `bushels` validates but the handler only reads `quantity` (`numberArg(input,'quantity',0)`), so it returns `VALIDATION_ERROR`; `quantity` itself is rejected at the boundary. The flex branch is still reachable (it needs only `leaseId`). Stage 5 fails the "Executed" gate.
- **Fix:** add `quantityKg` to the `settle_crop_share` `inputSchema.properties` (keeps the generic alias mirror) **and** accept `bushels`/`quantityBu` as aliases in the handler (`numberArg(input,'quantity', numberArg(input,'bushels', numberArg(input,'quantityBu',0)))`). Alternatively stop `normalizeToolArgKeys` from adding `quantityKg` when the tool already declares `quantity`.
- **Regression scenarios:**
  - Positive: crop_share lease + graded lot; `settle_crop_share {leaseId, lotId, quantity:100}` → `OK`, `scheduledId` persisted, Night posts landlord half with `CROP_SHARE_SETTLED`.
  - Negative: `quantity` above available lot → `INSUFFICIENT_INVENTORY`, no scheduled item.

---

## High

### FL-1 — a lease created after an installment day never pays that year's rent and `get_lease_status` hides it

- **Evidence:** source-verified (still open).
- **Symbols:** `src/farmbench/engine/finance/obligations-night.ts#leaseRentNight` posts only when `clock.day === 1 || clock.day === 215`; `src/farmbench/engine/lease-engine.ts#payableLeaseInstallmentCents`; `src/farmbench/tools/registry/leases.ts#leasesToolEntries` `get_lease_status` sets `unpaid: … && day >= state.clock.day` (a past installment becomes `unpaid:false`).
- **Impact:** `create_lease`/`settle_negotiated_lease`/`lease_pasture` on day 216 (or any day after 215) charges nothing for that crop year; status reports both installments as not unpaid; the payable wall (`upcomingObligationItems`) instead shows them as overdue because no once key exists. The public rent auction has a bespoke `lease-auction-first` fix, so only the tool paths leak. This is a named High from the prior audit and is unchanged.
- **Fix:** in `leaseRentNight`, backfill the most recent missed installment for leases whose `createdYearIndex`/start day is before a missed installment day (or prorate/store a `firstInstallmentDay` on the agreement), and make `get_lease_status.upcomingRent` report a distinct `missed` flag rather than `unpaid:false`. Reuse `postUncoveredObligation` for any backfill shortfall.
- **Regression scenarios:**
  - Positive: create a fixed lease on day 216, advance to Night → one installment is billed (or a recorded `lease_created_after_installment` payable is surfaced); `get_lease_status` shows the missed installment and the amount.
  - Negative: a lease created on day 1 still bills once on day 1 and once on day 215 with no double posting.

### FC-3 — a timely day-185 notice sets `terminated: true` and silently cancels the day-215 installment

- **Evidence:** source-verified (source-derived economic exploit).
- **Symbols:** `src/farmbench/engine/lease-engine.ts#renewLeasesOnNoticeDay` marks the agreement `terminated:true` on a timely notice at day 185; `src/farmbench/engine/lease-engine.ts#payableLeaseInstallmentCents` returns 0 when `terminated`; `src/farmbench/engine/finance-system.ts#createFinanceSystem` runs `leaseRentNight` before `settlementSweepsNight` (where renewal runs).
- **Impact:** a tenant can file notice on day 185 (meaning "do not renew at year end"), keep the field through day 365, and never pay the second half of the year's contracted rent. For the opening lease (108,000c/year) that is a 54,000c saving on every notice year. It also makes the sum of installments disagree with the agreement's own `annualRentCents`.
- **Fix:** split `terminated` (already ended) from `willNotRenew` (notice filed for next term). Only mark `terminated` when the notice applies to the *current* term end and the current term has ended (day 365), so the day-215 installment for the current term remains payable; use a `renewalRefused` flag for non-renewal.
- **Regression scenarios:**
  - Positive: fixed lease, `give_lease_notice` on day 185 → day 215 `leaseRentNight` still posts the second installment; next year the lease is not renewed.
  - Negative: `terminate_lease` (immediate) → no further installments post.

### FC-4 — `terminate_lease` stops rent immediately while the leased field stays usable and un-releasable

- **Evidence:** source-verified.
- **Symbols:** `src/farmbench/tools/registry/leases.ts#leasesToolEntries` (`terminate_lease`) sets `terminated:true`, filters `scheduled`, but leaves `state.land.parcels`, `state.fields` and the plantable field intact; `create_lease` and `bid_on_land_auction` reject the same catalog parcel with `ALREADY_HELD` because the parcel record survives; no field-work/planting gate reads `state.leases` (grep over `src/farmbench` finds no lease gate on agronomy or work-order activation).
- **Impact:** an agent can lease on day 2, farm the field, call `terminate_lease` on day 214, and never pay rent while still harvesting. The parcel can also never be re-leased in the same run (ALREADY_HELD) even though the agreement is terminated. Economically exploitable; breaks repeatability.
- **Fix:** on `terminate_lease`, either remove the leased parcel+field or mark the field `availability`/`tenure` as unusable and block field work until a new active lease is signed; allow `create_lease` to reclaim a parcel whose only lease is terminated (treat `terminated` parcels as free rather than ALREADY_HELD). Mirror the cleanup in `renewLeasesOnNoticeDay`.
- **Regression scenarios:**
  - Positive: `terminate_lease` then attempt `plant_crop` on the lease field → refused with an enabling tool naming `create_lease`; a new `create_lease` on the same parcel succeeds.
  - Negative: `terminate_lease` before day 1 → no rent posts and the field is not farmable.

---

## Medium

### FL-2 — rent renegotiations have no per-lease or per-year guard; stacked accepts farm landlord standing and re-price rent

- **Evidence:** source-verified (still open).
- **Symbols:** `src/farmbench/tools/registry/land-auctions.ts` `request_rent_renegotiation` (no pending/accepted check), `src/farmbench/tools/registry/community.ts` `negotiate_lease` (same), `src/farmbench/engine/lease-engine.ts#decideRentRenegotiationForState` (accepts every pending request; `adjustReputation(..., +1, ...)`; writes `lastRenegotiatedYearIndex`/`lastRenegotiatedDay` which are never read).
- **Impact:** repeated request/accept loops compound the commodity-cycle multiplier down (or up) and add +1 landlord standing each time; `fairAnnualRentCents` is recomputed from the mutated `currentAnnualRentCents`, so the same season can ratchet rent without limit. (Blocked today only by FC-1; once FC-1 is fixed this becomes live.)
- **Fix:** in `request_rent_renegotiation`/`negotiate_lease`, reject when an active `pending` request or a decided request for the same `leaseId` and `yearIndex` already exists; in `decideRentRenegotiationForState`, return `ALREADY_RENEGOTIATED_THIS_YEAR` if `agreement.lastRenegotiatedYearIndex === state.clock.yearIndex`.
- **Regression scenarios:**
  - Positive: request → accept; second request same year → rejected with `ALREADY_RENEGOTIATED_THIS_YEAR`, standing unchanged.
  - Negative: next crop year allows a fresh request.

### FL-5 — the payable wall misstates crop-share and flex obligations

- **Evidence:** source-verified (still open).
- **Symbols:** `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` pushes scheduled `CROP_SHARE_SETTLEMENT_KIND` items using `item.amountCents`; `settle_crop_share` writes `amountCents: revenueCents` (gross) for crop_share and `amountCents: agreement.annualRentCents` (base) for flex. It never uses `pendingLeaseSettlements(...).quotedLandlordCents`.
- **Impact:** `get_upcoming_obligations`, `Observation.cashFlow` and the `lease_rent` named deadlines overstate the crop-share landlord half (2× the real post) and understate/ignore the flex trigger bonus. An agent cannot trust the payable wall to budget the share.
- **Fix:** in `upcomingObligationItems`, for `CROP_SHARE_KIND` match by `productId` to `pendingLeaseSettlements` and push `quotedLandlordCents` (skip null/blocked) instead of `item.amountCents`; remove the gross/base values from `scheduled.amountCents` reliance.
- **Regression scenarios:**
  - Positive: crop_share settlement of 100 bu at 500c (50,000c gross) shows a 25,000c payable; flex showing base + 50% excess is shown.
  - Negative: a blocked settlement (no quote) is omitted, not shown as zero or gross.

### FC-5 — `create_lease` provider-visible schema hides `structure` and `landlordId`

- **Evidence:** source-verified. `fallbackArgKeysFor('create_lease')` (from `input-schema-fallbacks.json`) omits `structure` and `landlordId`, while the handler reads both (`stringArg(input,'structure')`, `stringArgAny(input,'landlordId','landlord_id')`). `validateToolArgs` accepts both because `ALL_TOOL_ARG_KEYS` includes `structure`.
- **Impact:** the flex / crop-share / grazing structure selection — the persona's whole edge — is undiscoverable through the exported tool schema; the description calls it "cash rent". The tool still works if the agent guesses `structure`.
- **Fix:** add `structure` and `landlordId`/`landlord_id` to the `create_lease` fallback entries in `src/farmbench/tools/input-schema-fallbacks.json` (or declare a closed schema on the entry) and mention the structures in the description.
- **Regression scenarios:**
  - Positive: `exportToolSchemas()` includes `structure` with an allowed-values hint; an enumerated `create_lease {structure:'crop_share'}` produces a crop_share agreement.
  - Negative: `create_lease {structure:'bogus'}` → `VALIDATION_ERROR` with the field path.

### FC-6 — a crop-share settlement is not tied to the leased parcel's grain

- **Evidence:** source-verified.
- **Symbols:** `src/farmbench/tools/registry/leases.ts` `settle_crop_share` crop-share branch accepts any `lotId` with a positive `bu` quantity and only checks `agreement.structure`.
- **Impact:** a tenant can satisfy a crop-share lease with grain grown on another parcel (or bought). It does not mint money (price is the market quote / min of booked), but it defeats the "share of the leased field's crop" semantics and hides production truth.
- **Fix:** restrict the lot to one whose provenance (field/parcel) matches the agreement's parcel, as `market-sale-paths.ts` and field-origin metadata allow; otherwise reject with `LOT_NOT_FROM_LEASE`.
- **Regression scenarios:**
  - Positive: lot from the leased parcel schedules; lot from an unrelated field is refused.
  - Negative: no provenance metadata → `LOT_NOT_FROM_LEASE`, reservation unchanged.

---

## Low

### FL-4 — the legacy 3-segment notice key is still written alongside the year-stamped key

- **Evidence:** source-verified. `src/farmbench/tools/registry/leases.ts#leasesToolEntries` `give_lease_notice` writes both `lease_notice:<id>:<day>:<year>` and `lease_notice:<id>:<day>` into `programsState.applications`.
- **Impact:** duplicate state; readers must know that the legacy 3-segment key is the fallback (it currently does not override the year-stamped key, so F1 does not reproduce).
- **Fix:** write only the 4-segment key; keep the 3-segment reader only for legacy saves.
- **Regression scenarios:**
  - Positive: after `give_lease_notice` only one `lease_notice:*` entry exists.
  - Negative: a persisted legacy 3-segment key from an old save still prevents false auto-renew for its own term.

### FL-3 — rent-renegotiation ids use an array-length suffix

- **Evidence:** source-verified. `request_rent_renegotiation` (`land-auctions.ts`) and `negotiate_lease` (`community.ts`) build `RENEG-<year>-<day>-<renegotiations.length + 1>`.
- **Impact:** no collision today (the invariant enforces unique ids and the array only grows), but any pruning/compaction or parallel writer reuses an id and then `assertLandAuctions` throws `HARNESS_ERROR`.
- **Fix:** use `uniqueId(...)` (`src/farmbench/core/ids.ts`) against the existing ids, as `settle_crop_share` already does for scheduled ids.
- **Regression scenarios:**
  - Positive: five same-day requests produce five unique ids.
  - Negative: a pruned list still produces a fresh id.

### FL-6 — `lease_pasture` silently discards superseded caller values

- **Evidence:** source-verified. `src/farmbench/tools/registry/leases.ts` `lease_pasture`: `ignoredArgs` is declared `[]` and never populated; with a bound field, caller `acres` is replaced by `boundField.acres`; a per-AUM call clamps the AUM and recomputes acres; caller `annualRentCentsPerAcre` is not echoed.
- **Impact:** the agent cannot tell which of its numbers were overridden; a caller quoting a cheaper acreage gets no echo of the fact.
- **Fix:** push the superseded keys onto `ignoredArgs` (mirroring `create_lease`) and return the clamped AUM/acres.
- **Regression scenarios:**
  - Positive: `lease_pasture {fieldId, acres:10}` on a 40-acre field returns `ignoredArgs:['acres']` and `pastureAcres:40`.
  - Negative: a clean per-acre call returns `ignoredArgs:[]`.

### FC-7 — the opening starting lease is skipped by the day-185 renewal sweep when no notice is filed

- **Evidence:** source-verified. `src/farmbench/engine/lease-engine.ts#renewLeasesOnNoticeDay` has `if (agreement.parcelId === undefined && (timely === null || timely > LEASE_NOTICE_DAY)) continue;`. The starting lease (`home_place_40`, built in `src/farmbench/engine/scenario.ts#buildStartingState`) has no `parcelId`.
- **Impact:** no 5% missed-notice uplift and no `LEASE_RENEWAL` notice for the default lease, while a timely notice still terminates it — inconsistent with every other lease and with the documented recurrence rule.
- **Fix:** remove the `parcelId === undefined` escape (or give the starting lease its `parcelId: 'home_place_40'` at build time).
- **Regression scenarios:**
  - Positive: no notice on the starting lease → day-185 notice with `+5%` and `noticeYearIndex` bumped.
  - Negative: timely notice still terminates.

### FC-8 — the rent-auction first installment is charged on top of the next full year

- **Evidence:** source-verified. `bid_on_land_auction` books `lease.installments[0]` at win (days 250-265), and the lease then pays the next year's day-1 and day-215 installments (`leaseRentNight`) + the missed-notice uplift, so a 4-month stub costs 0.5× annual rent and the following anniversary 12 months pays 1.5×.
- **Impact:** design ambiguity: the auction is for the following crop year but the lease is materialized immediately. Not a mint, but the tenant is overcharged relative to a normal lease.
- **Fix:** anchor the auction lease's first term to the next day 1 (set a term start) or explicitly prorate the stub and suppress the first next-year installment, and document which.
- **Regression scenarios:**
  - Positive: a rent-auction win on day 255 either pays prorated day-1-through-365 rent or starts day 1 of the next year, with no double charge.
  - Negative: day 1 and 215 of the first full term each bill once.

### FC-9 — multiple flex settlements can be scheduled for one lease in one year

- **Evidence:** source-verified. `settle_crop_share` flex branch does not check for an existing pending/settled `crop_share_settlement` for the lease; `settleDueCropShare` posts each due item without an idempotency key.
- **Impact:** a caller can unintentionally (or to burn cash) post rent multiple times for the same year. No mint; duplicate expense.
- **Fix:** reject a second flex schedule for the same `leaseId`/`yearIndex` (or once-key the posting by `leaseId:year`).
- **Regression scenarios:**
  - Positive: second flex schedule same year → `VALIDATION_ERROR` with enabling detail.
  - Negative: next year schedules fresh.

---

## Notes on prior findings that did NOT reproduce

- **F1 (notice key ordering)**: the year-stamped 4-segment key is found first by `renewLeasesOnNoticeDay`; a stale 3-segment entry cannot override it. Carried only as the FL-4 duplication.
- **Flex trigger / shortfall** prior items: `flexLeaseRentWithTriggerCents` and the `Math.max(..., annualRentCents)` floor are live; no reproduction of an unfloored flex or a lost shortfall. (The trigger is, by design, the annual rent itself.)

## What remains untested

- No fixed-seed 365-day run, no dispatcher probe, no live provider, no `bun test`. The economic numbers above are source-derived arithmetic, not measured cash/NAV outcomes.

---

## Implementation status (remediation)

All findings FC-1..FC-9 and FL-1..FL-6 are **Implemented and verified** by the source changes and the targeted regression suite below. No finding is blocked or partially implemented.

| Finding | Severity | Status | Files / symbols changed | Test / probe evidence | Intentional behavior change |
|---|---|---|---|---|---|
| FC-1 | Critical | Implemented and verified | `src/farmbench/tools/input-schema-fallbacks.ts` (`TOOL_ARG_KEYS_BY_NAME.decide_rent_renegotiation`, `AUDITED_TOOL_ARG_KEYS`), `src/farmbench/tools/registry/land-auctions.ts` (`decide_rent_renegotiation` `request_id` alias) | `tests/unit/engine/flex-crop-share-remediation.test.ts` `FC-1` via `invokeTool` | `decide_rent_renegotiation` now admits and applies `requestId`/`decision` |
| FC-2 | Critical | Implemented and verified | `src/farmbench/tools/registry/leases.ts` (`settle_crop_share` schema `quantityKg`/`quantityBu`, handler alias chain) | same file `FC-2` (`quantity` + `bushels` both `OK`) | crop-share input accepts bushel aliases |
| FL-1 | High | Implemented and verified | `src/farmbench/engine/finance/obligations-night.ts` (`leaseRentNight` backfill), `src/farmbench/tools/registry/leases.ts` (`get_lease_status` `missed`) | same file `FL-1` (lease created day 216 backfills day-215 installment) | a lease created after an installment day is no longer rent-free |
| FC-3 | High | Implemented and verified | `src/farmbench/engine/lease-engine.ts` (`LeaseAgreement.renewalRefusedYearIndex`, `renewLeasesOnNoticeDay`), `obligations-night.ts` (`leaseRentNight`) | same file `FC-3` (day-185 notice keeps day-215 payable, lease not terminated) | timely notice refuses renewal instead of terminating immediately |
| FC-4 | High | Implemented and verified | `lease-engine.ts` (`fieldLeaseReleased`), `leases.ts` (`terminate_lease`, `create_lease` reclaim/reuse), `registry-work-order-planting.ts`, `registry-work-orders.ts` (`LEASE_TERMINATED` gate) | same file `FC-4` (`plant_field` refused with `create_lease`, re-lease succeeds) | termination releases the parcel and blocks field work until re-leased |
| FL-2 | Medium | Implemented and verified | `lease-engine.ts` (`existingRenegotiationForLeaseYear`, `decideRentRenegotiationForState`), `land-auctions.ts`, `community.ts` (request guards) | same file `FL-2` (second same-year request rejected `ALREADY_RENEGOTIATED_THIS_YEAR`) | one renegotiation per lease/crop-year |
| FL-5 | Medium | Implemented and verified | `obligations-night.ts` (`upcomingObligationItems` uses `pendingLeaseSettlements` `quotedLandlordCents`) | same file `FL-5` (wall shows landlord share < gross; blocked quotes omitted) | payable wall now matches the Night share posting |
| FC-5 | Medium | Implemented and verified | `input-schema-fallbacks.ts` (`create_lease` keys + description), `AUDITED_TOOL_ARG_KEYS` | same file `FC-5` (schema includes `structure`; flex creation OK; bogus enum rejected) | flex/crop-share/grazing structure discoverable |
| FC-6 | Medium | Implemented and verified | `leases.ts` (`settle_crop_share` provenance via `attributableLotIdsForLease`, code `LOT_NOT_FROM_LEASE`) | same file `FC-6` (foreign lot rejected), `FC-2` positive | crop-share settlement must use the leased parcel's grain |
| FL-4 | Low | Implemented and verified | `leases.ts` (`give_lease_notice` writes only 4-segment year-stamped key) | same file `FL-4` (single key) | legacy duplicate key no longer written |
| FL-3 | Low | Implemented and verified | `land-auctions.ts`, `community.ts` (`uniqueId`) | same file `FL-3` (pruned history still yields fresh id `-2`) | renegotiation ids no longer use array length |
| FL-6 | Low | Implemented and verified | `leases.ts` (`lease_pasture` populates `ignoredArgs`) | same file `FL-6` (`acres` echoed; pastureAcres 40) | superseded caller values are disclosed |
| FC-7 | Low | Implemented and verified | `lease-engine.ts` (`renewLeasesOnNoticeDay` removed parcelId escape/parcel sync fallback) | same file `FC-7` (starting lease renews with +5% and `LEASE_RENEWAL`) | starting lease participates in renewal sweep |
| FC-8 | Low | Implemented and verified | `land-auctions.ts` (rent-auction `termStartYearIndex` = next year, canonical `settlement:lease-rent:<id>:<nextYear>:1`), `lease-engine.ts`, `obligations-night.ts` term-start guards | same file `FC-8` (next-year day-1 no double charge; day-215 bills once) | rent auction lease starts the following crop year |
| FC-9 | Low | Implemented and verified | `leases.ts` (flex scheduling marker/guard), `lease-engine.ts` (flex once-keyed ledger post) | same file `FC-9` (second flex schedule rejected) | one flex settlement per lease and crop year |

Regression suite: `tests/unit/engine/flex-crop-share-remediation.test.ts` (15 tests) plus updated contract assertions in `tests/lease-settlement.test.ts`, `tests/unit/v6-finance-lease-insurance.test.ts`, `tests/unit/engine/enh-slice-16.test.ts`, and `tests/unit/engine/enh-slice-16b.test.ts`.

New result codes registered in `src/farmbench/tools/tool-codes.ts`: `ALREADY_RENEGOTIATED_THIS_YEAR`, `LOT_NOT_FROM_LEASE`.


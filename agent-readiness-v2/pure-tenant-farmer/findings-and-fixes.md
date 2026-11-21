# Findings and fixes — pure tenant farmer (lease-only, zero owned acres), v2

Ranked by impact on a lease-only, profit-seeking agent. Each finding states its **current status** (FIXED / PARTIALLY FIXED / still-open), re-derived from the **current** source, with exact file/symbol-level fixes and a verification. `NEW` findings were not in v1. Fixed-seed evidence P1–P6 is defined in the [README](README.md#probe-evidence-all-fixed-seed-1-no-live-model-provider).

Severity: Critical = a normal public-tool call crashes Night; Blocker = a profitable lease-only year is impossible; High = silently misleads, double-charges, flatters NAV, or fails a state invariant; Medium = unreachable calibration/observability gaps; Low = dead helpers/drift.

## Summary of status changes since v1

- **FIXED:** F11 (owner work-order activation now auto-binds); the observability half of F7 (lease notice/renewal deadlines now in `Observation`); grain-sale dry+haul (v1 F13 sub-issue); machinery-NAV exploit and harvest-yield undercount (Stage 7 honesty).
- **Escalated:** F2 and F10 now additionally **crash** Night (NEW N1) because a zero-rent agreement posts a 0-amount ledger entry.
- **Still open:** F1, F2, F3, F4, F5, F6, F8, F9, F10, F12, F13, F14, F15, and the read-tool half of F7.
- **NEW:** N1 (zero-rent night crash), N2 (water-date invariant failure on leased-field irrigation).

---

## Critical

### N1 (NEW) — Zero-rent leases crash Night settlement
- **Status:** still-open (NEW; not in v1).
- **Where:** `src/farmbench/engine/finance/obligations-night.ts:289-323` (`leaseRentNight`); `src/farmbench/engine/ledger.ts:386-387` (`validateEntries` rejects non-positive amounts); creation paths `src/farmbench/tools/registry/leases.ts:40-55` (`create_lease`) and `:298-350` (`lease_pasture`).
- **Evidence:** P3 — `create_lease {}` → OK with `installments:[0,0]`; the following `end_phase` night threw `TypeError: ledger entry amount must be a positive safe integer`. `lease_pasture {animalUnitMonths:100,rateCentsPerAum:5000}` → OK with tool `annualRentCents:500,000` but persisted `acres:0, installments:[0,0]`; the following night threw the same error. `leaseRentNight` posts `amountCents: amount` unconditionally for every non-terminated agreement on days 1/215.
- **Fix:** (a) guard `leaseRentNight`: `if (!Number.isSafeInteger(amount) || amount <= 0) continue;`; (b) add required-arg validation to `create_lease`/`lease_pasture` (`REQUIRED_TOOL_ARGS`, `registry.ts`) so a positive basis and rate are mandatory; (c) persist AUM rent as a real `annualRentCents` on `LeaseAgreement` (see F2).
- **Verify:** `create_lease {}` → `VALIDATION_ERROR`; a zero-rent agreement (legacy state) advances past day 1 Night without throwing; AUM `lease_pasture` yields positive installments.

## Blockers

### F1 — `create_lease` creates rent liability with no farmable land
- **Status:** still-open (confirmed against current code; v1 line numbers re-verified).
- **Where:** `src/farmbench/tools/registry/leases.ts:40-55`; `src/farmbench/engine/lease-engine.ts:31-55` (`createLeaseAgreement`, computes `annualRentCents = acres × rate`, no parcel/field); charged by `src/farmbench/engine/finance/obligations-night.ts:277-327`.
- **Evidence:** P2 — after `create_lease {acres:80,annualRentCentsPerAcre:20000}` → `annualRentCents:1,600,000`, fields stayed 1 and parcels stayed 1. No parcel, no field, no ledger entry.
- **Fix:** in the `create_lease` handler resolve a catalog parcel by `parcelId`, set `tenure:'leased'` on a parcel, create a field via the auction path's `fieldForParcel` helper (`src/farmbench/tools/registry/land-auctions.ts`), and post an initial ledger entry; or reject with `NO_PARCEL` unless `parcelId` is supplied and stop charging installments for parcel-less agreements. Prefer the former — it matches `lat.md/land-water.md#Leases`.
- **Verify:** after `create_lease {parcelId:'hill_quarter_160',acres:160,annualRentCentsPerAcre:28000}`, `state.fields.length` increases by 1 and a `tenure:'leased'` parcel exists; with no `parcelId`, `get_upcoming_obligations` shows no rent.

### F2 — AUM-priced grazing leases persist zero rent and create no pasture (now also crashes)
- **Status:** still-open; severity escalated by N1.
- **Where:** `src/farmbench/tools/registry/leases.ts:298-350` (esp. `:334-343`); `src/farmbench/engine/parcel-transfers.ts:121-158` (`grazingLeaseCents`); `src/farmbench/engine/lease-engine.ts:11-27`, `:31-55`.
- **Evidence:** P3 — tool result advertised `annualRentCents:500,000` but the persisted agreement had `acres:0, annualRentCentsPerAcre:0`, `installments:[0,0]`; no payable, no field, and Night crashed (N1).
- **Fix:** add `annualRentCents` and `basis:'aum'`/`structure` to `LeaseAgreement` (`lease-engine.ts:11-27`); let `createLeaseAgreement` accept a precomputed annual-rent override; persist the grazing quote; make `leaseRentNight` use `agreement.annualRentCents`; wire AUM acres to a pasture field or explicit grazing assignment.
- **Verify:** `lease_pasture {animalUnitMonths:100,rateCentsPerAum:5000}` → agreement `annualRentCents:500,000`, `[250000,250000]`, a `lease_rent` payable, and Night succeeds.

### F3 — No way to give notice or terminate; every lease silently auto-renews
- **Status:** still-open (confirmed; observability of deadlines partially fixed).
- **Where:** reader `src/farmbench/engine/lease-engine.ts:938-1020` (`renewLeasesOnNoticeDay`, keys at `:951`, `:963`); writer `src/farmbench/tools/registry/compliance.ts:506-512` (`file_report` → `filed:<requirement.id>:<filedDay>`); `src/farmbench/engine/leases.ts:14-26`, `:51-57`; `src/farmbench/engine/lease-engine.ts:388-391` (`leaseRenewsAutomatically`).
- **Evidence:** P5 — `file_report {report_type:'lease_notice',filedDay:100}` wrote `filed:lease_notice:100`, which cannot match `lease_notice:<leaseId>:`; at day 185 there was no `LEASE_RENEWAL` notice and the lease was unchanged. The seeded lease lacks `parcelId` (`src/farmbench/engine/scenario.ts:296-300`) so it is skipped entirely. `terminated` is never set true by any tool. `missedNoticeRecurrenceDay(365)` = 550, outside the crop year.
- **Fix:** (a) unify the key: write `lease_notice:<leaseId>:<filedDay>` (dedicated arg) or read `filed:lease_notice:<day>` and match by lease; (b) add `terminate_lease`/`give_lease_notice` tools setting `terminated:true` and stopping `leaseRentNight`; (c) give the seeded lease a `parcelId` or drop the guard; (d) clamp the recurrence day into the term window; (e) apply renewal rent terms (F8).
- **Verify:** file notice before day 185 → no `LEASE_RENEWAL` notice and `terminated:true`; no notice → renewal notice and +365 day bump.

### F13 — No fixed-seed lease-only year is profitable and no profit floor is enforced
- **Status:** still-open (grain-sale sub-issue FIXED; overall failure persists).
- **Where:** `docs/reference/scripted-year-baseline.json`; `scripts/check-reference-year.ts:40-50`; `src/farmbench/engine/calibrated-finance.ts#STORY_COUNTY_LAND`; root `README.md:3-7`.
- **Evidence:** baseline 0/3 profitable — seed 1 profit −5,549,834¢ (27,486,000 → 21,936,166¢), seed 2 −5,007,120¢, seed 3 −4,858,164¢. `check-reference-year.ts` checks recorded vs fresh values but has no `profitCents > 0` gate. The scripted grain-sale path is fixed (dry_batch + scheduleHaul), so crop revenue is no longer zero; the year still loses ~$55k. `agent-readiness/implementation-status.md` §Remaining work #1 attributes this to household draw $3,000/month, ~$225/acre rent and one 40-acre field — needs external data.
- **Fix:** calibrate per-acre gross/yield and rent; add a `tenant_farmer` provider-free driver; enforce a profit floor on fixed seeds and regenerate the baseline. No tenant-specific driver exists.
- **Verify:** `farmbench run --driver scripted_farm_year --seed 1` reports `profitable:true`; `bun run reference:check` passes with a profit floor.

## High

### F4 — Flex/crop-share leases are double-charged; no `structure` field
- **Status:** still-open.
- **Where:** `src/farmbench/engine/finance/obligations-night.ts:277-327`; `src/farmbench/engine/lease-engine.ts:11-27` (no `structure`), `:798-935` (`settleDueCropShare`), `:288-297` (live flex).
- **Evidence:** P4 — after one night the ledger contained both `Lease rent home_place_40` (rent 450,000¢, base installment) and `Crop-share landlord home_place_40` (rent 500,000¢, share). No `structure` field exists on `LeaseAgreement` to gate the base installment off.
- **Fix:** add `structure:'fixed'|'flex'|'crop_share'|'grazing'` to `LeaseAgreement`; set it in every creation path; charge installments only for `fixed` (grazing from `annualRentCents`); leave flex/crop-share to `settleDueCropShare`.
- **Verify:** a crop-share lease schedules one settlement; after a Night exactly one rent posting exists (the share).

### F5 — "50/50"/trigger flex and calibrated rent are dead; share revenue decoupled
- **Status:** still-open.
- **Where:** `src/farmbench/engine/parcel-transfers.ts:16`, `:53-77`, `:80-115`; `src/farmbench/engine/lease-engine.ts:326-337`, `:480-502`, `:430-438`; `src/farmbench/tools/registry/leases.ts:444-473`, `:454`; `src/farmbench/tools/registry/land-auctions.ts:221-228`.
- **Evidence:** P4 — default `landlordSharePct` 0.25 produced a 25% share, not 50/50. Grep across `src/farmbench` shows `CROP_SHARE_FIFTY_FIFTY_PCT`, `cropShareFiftyFiftyCents`, `flexLeaseRentWithTriggerCents`, `flexLeaseRentCents`, and `leaseAuctionReserveCentsPerAcre` have **no callers**. Auction reserve uses catalog `reserve_price_cents / acres`, not the calibrated cap-rate helper. `settle_crop_share` takes bushels/price from the caller; `inputCostCents` is discarded by settlement (`lease-engine.ts:858-862`, `:865-906`).
- **Fix:** pick one canonical formula per tenancy form and call it from tool and Night; default crop-share to 0.5; derive bushels/price from the harvest/inventory record; use `storyCountyCashRentCentsPerAcre` as the default rate and `leaseAuctionReserveCentsPerAcre` for auction reserves; delete or export-and-test dead duplicates.
- **Verify:** `settle_crop_share` with no share arg splits 50/50; a flex lease's rent changes with realized revenue; `create_lease` with no rate uses the calibrated default.

### F6 — Tenant NAV omits unpaid future rent (new helper unwired)
- **Status:** still-open.
- **Where:** `src/farmbench/engine/scoring.ts:495-507` (`outstandingObligationsCents`), `:482-492` (`landMarketValueCents` skips leased); `src/farmbench/engine/lease-engine.ts:188-206` (`remainingContractedLeaseRentCents`); public barrels `src/farmbench/public/engine.ts:750`, `engine-finance.ts:122`.
- **Evidence:** `outstandingObligationsCents` sums `state.obligations`, accounts/taxes payable and mortgages, but no agreement-derived rent. `remainingContractedLeaseRentCents` was added and exported but grep finds **no `scoring.ts` caller**. Opening NAV 27,486,000¢ with land 0 therefore ignores the 900,000¢ rent due this year.
- **Fix:** include `remainingContractedLeaseRentCents(state, clock.day, paidFlags)` in `outstandingObligationsCents` for both holding and forced-liquidation bases; keep `assertNavBreakdownReconciles` green.
- **Verify:** scoring a tenant run with vs without a new fixed lease drops NAV by the present value of remaining installments.

### N2 (NEW) — `irrigate_field` commits a water date with no day → invariant failure
- **Status:** still-open (NEW).
- **Where:** `src/farmbench/engine/water-rights.ts:73-81` (`normalizeWater`), `:122-156` (`ensureFieldWater`); `src/farmbench/tools/registry/field-work.ts:200` (commits `water: feasibility.water`); `src/farmbench/engine/state/invariants-sensing-marketing-water.ts:404-406`, `:576-587` (`optionalDate`).
- **Evidence:** P6 — after `irrigate_field {fieldId:'F-001',mm:5}`, `state.water` was `{rights:[WR-F-001], wells:[WELL-F-001], irrigationEvents:[], lastIrrigationYearIndex:0}` with no `lastIrrigationDay`; `assertSensingMarketingWaterState` threw `water.lastIrrigation date is invalid`. The correct completion path sets both (`water-rights.ts:862-863`); the bug is the lazy-create commitment at order time.
- **Fix:** in `normalizeWater`, set `lastIrrigationDay` alongside `lastIrrigationYearIndex` (thread the current day from `checkIrrigationFeasibility`), or do not write the year index until an irrigation event is recorded. Add a regression test asserting the invariant stays green after `irrigate_field` on the leased field.
- **Verify:** `irrigate_field` on `F-001` leaves `assertStateInvariants` clean on the next tick.

### F8 — Renewal ignores quoted rent and landlord score; missed-notice day out of range
- **Status:** still-open.
- **Where:** `src/farmbench/engine/lease-engine.ts:938-1020` (`renewLeasesOnNoticeDay`, `:975`, `:993-1001`, `:1014`), `:407-425` (`leaseRenewalTerms`); `src/farmbench/engine/leases.ts:51-57`.
- **Evidence:** renewal computes `renews = leaseRenewsAutomatically(timely)` and only bumps the two day fields; `terms.annualRentCents` appears only in the notice string; `terms.renews` (which requires `landlordScore >= 15`) is ignored. `missedNoticeRecurrenceDay(365)` = 550.
- **Fix:** on renewal apply `withLeaseAnnualRent` with `terms.annualRentCents`, recompute `installments`, honour `terms.renews`, and clamp the recurrence day into the next term.
- **Verify:** a low-score landlord's lease does not renew; a renewed lease's `annualRentCents`/`installments` reflect `leaseRenewalTerms`.

### F10 — Lease tools accept empty args (now a night crash)
- **Status:** still-open; severity escalated (see N1).
- **Where:** `src/farmbench/tools/registry.ts` (`REQUIRED_TOOL_ARGS`, `withRequiredArgs` — covers field ops only); `src/farmbench/tools/input-schema-fallbacks.ts`; `src/farmbench/tools/registry/leases.ts:42-48`, `:298-317`.
- **Evidence:** P3 — `create_lease {}` → OK with `LEASE-2`, `acres:0`, `annualRentCents:0`, `installments:[0,0]`, then Night crashed. `fallbackArgKeysFor` now merges common arg keys (FIXED key coverage) but imposes no required keys.
- **Fix:** add `create_lease`/`lease_pasture`/`bid_on_land_auction`/`settle_crop_share` to `REQUIRED_TOOL_ARGS` with required alternatives and positive values; guard zero-amount postings in `leaseRentNight`.
- **Verify:** `create_lease {}` → `VALIDATION_ERROR`; a valid call still succeeds.

## Medium

### F7 — Lease rent is not a dated deadline and there is no lease-status tool
- **Status:** PARTIALLY FIXED (deadline observability added since v1; read tool still absent).
- **Where:** `src/farmbench/engine/observe.ts:1365-1381` (`namedDeadlines` — FIXED), `:714-730`, `:35` (horizon 60); `src/farmbench/engine/finance/obligations-night.ts:180-199`; no `get_lease_status` in `TOOL_REGISTRY`.
- **Evidence:** P1 — `get_lease_status` → `UNKNOWN_TOOL`; `get_observation.deadlines` was `[]` at day 1 (lease notice day 185 is 184 days away, beyond the 60-day horizon). From ~day 125 the `lease_notice`/`lease_renewal` deadlines appear (code-verified). Rent installments still never enter `deadlines` because they live in `agreements`, not `obligations`/`scheduled`.
- **Fix:** add `get_lease_status` (fields listed in Stage 1); emit one dated `lease_rent` deadline per upcoming installment from `upcomingObligationItems`.
- **Verify:** a fresh observation contains two `lease_rent` deadlines (days 1 and 215) and `get_lease_status` returns `home_place_40`.

### F9 — Renegotiation/auction-settlement tool surface is misnamed or partially dead
- **Status:** still-open.
- **Where:** `src/farmbench/tools/registry/community.ts:488-535` (`negotiate_lease`); `src/farmbench/engine/lease-engine.ts:764`, `:1022-1046` (`expireRentRenegotiations`); no `settle_lease_auction` tool.
- **Evidence:** `negotiate_lease` reduces `annualRentCents` without recomputing `installments` or parcel rent, so Night charges the old amount. `expireRentRenegotiations` only acts on `status === 'pending'`, which the tool does not leave. `settleLeaseAuction` is engine-only (`lease-engine.ts:598-663`); the correct tool is `request_rent_renegotiation` (`registry/land-auctions.ts:423`).
- **Fix:** alias `negotiate_lease` to `request_rent_renegotiation` (or call `renegotiateLeaseRent` + `withLeaseAnnualRent`); store requests as `pending` until resolved; expose `settleLeaseAuction` as a tool or document real names.
- **Verify:** `negotiate_lease` changes the next `lease_rent` payable; an unresolved request expires after 14 days.

### F11 — Work-order activation required a hired operator
- **Status:** FIXED since v1 (code- and probe-verified).
- **Where:** was `src/farmbench/tools/registry/scheduler.ts#activate_work_order` → `NO_OPERATOR` for `operator:'owner'`. Now `src/farmbench/tools/registry-work-order-planting.ts` and `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` auto-bind a machine/owner operator (`implementation-status.md` Wave B, Fifth pass).
- **Evidence:** P2 — `plant_field` returned an active `WO-001` with `operatorId:'W-owner'`, `machineId:'chisel_plow_12ft'`, `status:'active'`; `activate_work_order {operator:'owner'}` → OK `alreadyScheduled:true`.
- **Residual (still open, lower impact):** `install_tile` on leased land is an unrecoverable cost because `landMarketValueCents` ignores non-owned parcels (`scoring.ts:482-492`), and the field view exposes no `tenure`. Both are out-of-scope/guidance items for this persona.
- **Fix (residual):** warn on `install_tile` for leased fields; add `tenure` to the observation field payload.
- **Verify:** a zero-employee tenant can plant and activate with the owner (already true); a leased-field tile install returns an ownership warning.

### F12 — CRP is owner-only; no first-class acreage-report tool
- **Status:** still-open.
- **Where:** `src/farmbench/tools/registry/leases.ts:527-566` (`enroll_crp`, `:533-541` owner gate, `:27` provisional rate); `src/farmbench/engine/programs.ts:583-594` (`acreageReportKey`).
- **Evidence:** `enroll_crp` rejects `tenure !== 'owned'`; no `file_acreage_report` tool exists; programs/ARC-PLC themselves are ownership-neutral and accept leased planted acres (working side).
- **Fix:** if CRP should be tenant-eligible, accept a leased parcel with a signed `leaseId` and route rental to the tenant; otherwise document as owner advantage. Add `file_acreage_report {crop, filedAcres, year}` writing `acreageReportKey`.
- **Verify:** a tenant can file an acreage report directly; CRP rejection names the missing eligibility path.

### F14 — Design-doc drift about tenancy and profitability
- **Status:** still-open (partially updated but still contradictory).
- **Where:** `lat.md/validity-evidence.md#Baselines` (stale "profitable on one of three seeds"), `lat.md/land-water.md#Leases` (dead helpers presented as live), `lat.md/tool-catalog.md` (no `get_lease_status`/`settle_lease_auction` naming).
- **Evidence:** `validity-evidence.md#Baselines` says both "profitable on one of the three seeds" and "unprofitable on all three seeds" in the same paragraph; the artifact is 0/3. `land-water.md#Leases` describes `flexLeaseRentCents`, `leaseImprovementCompensationCents`, `missedNoticeRecurrenceDay` as live though they are dead/unwired.
- **Fix:** remove the stale profitability clause; rewrite `land-water.md#Leases` to describe the single live formula per tenancy form and real tool names; keep the baseline scoped as reproducibility evidence; run `lat check`.
- **Verify:** a doc read matches the tool surface and `lat check` passes.

## Low

### F15 — Dead/duplicated lease helpers and constants
- **Status:** still-open.
- **Where:** `src/farmbench/engine/lease-engine.ts:103-109`, `:126-166`, `:339-386`, `:394`, `:326-337`, `:480-502`; `src/farmbench/engine/leases.ts:14-26`, `:51-57`; `src/farmbench/engine/lease-shared.ts`; `src/farmbench/engine/parcel-transfers.ts:16`, `:53-77`, `:80-115`; NEW unwired `lease-engine.ts:188-206`.
- **Evidence:** dead/unwired helpers: `leaseTermWindow`, `leaseNoticeSchedule`, `leaseRightsForTerm`, `leaseEarlyTerminationCents`, `leaseImprovementCompensationCents`, `leaseAutoRenews` alias, `flexLeaseRentCents`, `leaseAuctionReserveCentsPerAcre`, `remainingContractedLeaseRentCents`, `missedNoticeRecurrenceDay`, `leaseNoticeRequiredDay`, `cropShareFiftyFiftyCents`, `flexLeaseRentWithTriggerCents`. Day numbers 185 and `[1,215]` are duplicated across sites.
- **Fix:** consolidate day constants in `lease-shared.ts` and import everywhere; delete or export-and-test dead helpers so `bun run unused-exports`/`api:check` stay clean; wire `remainingContractedLeaseRentCents` into NAV (F6) instead of leaving it dead.
- **Verify:** `bun run check` passes with no unused-export violations.

## Evidence appendix

- **Design docs:** all non-test `lat.md/*.md` plus root `README.md` read in full; priority on `land-water`, `finance`, `state-model`, `enterprise-economics`, `scoring`, `tool-catalog`, `compliance-trade`, `simulation`, `finance-night`, `validity-evidence`, `runner-scripts`, `information-programs`, `tool-domains`.
- **Current-state docs:** `agent-readiness/implementation-status.md` and `CHANGELOG.md` read in full to establish the post-fix baseline.
- **P1–P6:** fixed-seed (`1`) `createRun`/`createSession`/`invokeTool` probes plus direct engine-invariant checks; definitions in the [README](README.md#probe-evidence-all-fixed-seed-1-no-live-model-provider).
- **No live model provider was used.** No land was bought and no permanent-improvement or multi-decade forestry tool was invoked; scope stayed on lease-only operations.

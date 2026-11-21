# Findings and fixes — pure tenant farmer (lease-only, zero owned acres), v3

Ranked by impact on a lease-only, profit-seeking agent. Each finding states its **current status** (FIXED / PARTIAL / still-open / NEW), re-derived from the **current** source and seed-1 dispatcher probes, with exact file/symbol-level fixes. v1 and v2 findings are all carried forward with their current status. `NEW` findings were not in v1 or v2. Fixed-seed evidence P1–P8 is defined in the [README](README.md#probe-evidence-all-fixed-seed-1-no-live-model-provider).

Severity: Critical = a normal public-tool call crashes Night; Blocker = a profitable lease-only year is impossible; High = silently misleads, double-charges, flatters NAV, or fails a state invariant; Medium = unreachable calibration/observability gaps; Low = dead helpers/drift.

## Summary of status changes

- **FIXED since v2:** N1 (zero-rent night crash), F1 (landless `create_lease`), F4 (double-charge in the intended flow), F6 (tenant NAV omitted rent), N2 (water-date invariant), F7 (lease-status tool + dated rent/notice/renewal deadlines), F9 (renegotiation/auction wiring), F10 (empty-arg leases), F11 (owner work-order activation), F12 (CRP tenant eligibility + acreage-report tool), grain-sale dry+haul.
- **PARTIAL (materially fixed, residual stated):** F2 (AUM rent persists; no grazing asset), F3 (notice/exit tools work; seeded lease still lacks parcelId), F5 (50/50 + cycle-flex + calibrated default live; trigger-flex schema gap), F8 (renewal applies rent/score; dead recurrence helper), F15 (most helpers wired; a few remain).
- **Still open:** F13 (no profitable fixed-seed year — external calibration), F14 (doc drift).
- **NEW:** NEW-1 (phantom flex/crop-share payables), NEW-2 (trigger-flex args schema-rejected), NEW-3 (share on fixed lease double-charges), NEW-4 (AUM lease creates no grazing field), NEW-5 (seeded lease never renews without notice).

---

## Critical

### N1 (v2 NEW) — Zero-rent leases crash Night settlement — FIXED
- **Was:** `create_lease {}` / AUM `lease_pasture` produced `[0,0]` installments; `leaseRentNight` posted a 0-amount ledger entry that threw and aborted the night.
- **Now:** `create_lease` requires a positive `parcelId`/`acres`/rate (`src/farmbench/tools/registry/leases.ts:77-116`), `lease_pasture` requires a positive grazing quote (`:457-463`), and the Night guard `payableLeaseInstallmentCents` returns 0 for non-positive amounts (`src/farmbench/engine/lease-engine.ts:216-226`), consumed by `leaseRentNight` (`src/farmbench/engine/finance/obligations-night.ts:291-294`). P2/P3 confirm `create_lease {}` → `VALIDATION_ERROR` and a full night advances without throwing.
- **Fix:** none required. Keep the guard at `obligations-night.ts:292-294` and the positive-value checks in both creation tools.

## Blockers

### F1 — `create_lease` creates rent liability with no farmable land — FIXED
- **Was:** the tool appended only an agreement; fields/parcels stayed at 1 while Night charged installments.
- **Now:** `create_lease` resolves a catalog parcel by required `parcelId`, rejects unknown/held parcels, and on success appends a `tenure:'leased'` parcel **and** a plantable field with fresh soil (`src/farmbench/tools/registry/leases.ts:69-174`, materialization `:139-169`). P2: fields 1→2, parcels 1→2.
- **Fix:** none required. Verify with `create_lease {parcelId:'hill_quarter_160',...}` that `state.fields.length` increases and a leased parcel exists (already true).

### F2 — AUM-priced grazing leases persist zero rent and create no pasture — PARTIAL
- **Now (fixed):** `lease_pasture` prices per acre or per AUM via `grazingLeaseCents` and persists the positive quote as an `annualRentCents` override with `[250000,250000]` installments (`src/farmbench/tools/registry/leases.ts:422-483`, `:466-474`; `src/farmbench/engine/parcel-transfers.ts:121-158`; `createLeaseAgreement` override at `src/farmbench/engine/lease-engine.ts:54-66`). P2 confirms no zero-rent agreement and no crash.
- **Residual (NEW-4):** no grazing field/asset is created — the handler only appends an agreement (`leases.ts:475-477`). The tenant pays real rent for acreage never attached to a usable asset.
- **Fix:** in `lease_pasture`, materialize a pasture field or explicit grazing assignment on success (mirror `create_lease`'s parcel+field block), or reject AUM leases that cannot bind to a parcel. Add a probe asserting a grazing asset exists after an AUM lease.

### F3 — No way to give notice or terminate; every lease silently auto-renews — PARTIAL
- **Now (fixed):** `give_lease_notice` writes `lease_notice:<leaseId>:<filedDay>` — matching the renewal reader — and returns `timely`; `terminate_lease` sets `terminated:true`, drops scheduled share items and emits `LEASE_TERMINATED` (`src/farmbench/tools/registry/leases.ts:714-781`, `:786-835`; reader `src/farmbench/engine/lease-engine.ts:1025-1037`). `get_lease_status` reports `noticeFiledDay` (`:685-706`). P8: `noticeFiledDay:100`, `terminate_lease → terminated:true`.
- **Residual (NEW-5):** the seeded `home_place_40` agreement lacks `parcelId` (`src/farmbench/engine/scenario.ts:296-300`), so `renewLeasesOnNoticeDay` skips it when no notice is filed (`lease-engine.ts:1033-1037`); it never renewal-notices. Giving notice on it does terminate it (P8), so the exit works.
- **Fix:** pass `parcelId: lease.id` to `createLeaseAgreement` in `scenario.ts:296-300`. Add a seed-1 day-185 probe asserting a `LEASE_RENEWAL` notice and +365 day bump with no notice.

### F13 — No fixed-seed lease-only year is profitable and no profit floor is enforced — still-open
- **Where:** `docs/reference/scripted-year-baseline.json`; `scripts/check-reference-year.ts:40-50`; `src/farmbench/engine/calibrated-finance.ts#STORY_COUNTY_LAND`; root `README.md:3-7`.
- **Evidence:** baseline 0/3 — seed 1 profit −5,634,594¢ (26,586,000 → 20,951,406¢), seed 2 −5,100,325¢, seed 3 −4,928,778¢; `harvestedCropLots:1` each (grain sale fixed). No `profitCents > 0` gate. The `tenant_farmer` driver is a read-only probe (`src/farmbench/runner/lifecycle-drivers.ts:144-148`, `:671-679`).
- **Fix:** calibrate per-acre gross/yield and fixed costs from external data; add a `profitCents > 0` floor to `check-reference-year.ts` and regenerate the baseline; evolve the `tenant_farmer` driver into a real lease/farm/settle/exit loop. No arbitrary constants should be introduced locally (external-data item).

## High

### F4 — Flex/crop-share leases are double-charged; no `structure` field — FIXED
- **Now:** `LeaseAgreement.structure` exists (`src/farmbench/engine/lease-engine.ts:25`, `:37`), and `payableLeaseInstallmentCents` returns 0 for `'flex'`/`'crop_share'` (`:216-226`), so `leaseRentNight` charges no base rent for them. P4 confirms one posting for a proper crop-share lease. The `crop_share`/`flex` share is posted only by `settleDueCropShare` (`:871-1008`).
- **Residual (NEW-3):** scheduling a share against a fixed lease still double-charges because `settle_crop_share` does not validate the target structure. See NEW-3.
- **Fix:** none for the intended flow; add the NEW-3 structure check.

### F5 — "50/50"/trigger flex and calibrated rent were dead — PARTIAL
- **Now (fixed):** `cropShareSettlement` routes 0.5 splits through `cropShareFiftyFiftyCents` (`lease-engine.ts:287-310`, `:293-306`); `leaseStructureSettlement` flex calls `flexLeaseRentWithTriggerCents` when revenue/trigger are present and scales by cycle otherwise (`:332-370`); `flexLeaseRentCents` delegates to it (`:399-410`); `create_lease` defaults rent to `STORY_COUNTY_LAND.cashRentCentsPerAcre.overall` (`leases.ts:102-106`) and `lease_pasture` / auction win use `grazingLeaseCents` / `leaseAuctionReserveCentsPerAcre` (`land-auctions.ts:233-242`). Default share is 0.5 (`leases.ts:602`).
- **Residual (NEW-2):** `triggerCents` and `bonusSharePct` are read by the handler (`leases.ts:519-541`) but absent from the dispatcher's closed validation keys (`src/farmbench/tools/input-schema-fallbacks.json`, `src/farmbench/tools/registry.ts:214-231`, `:294-303`), so trigger-flex calls are rejected. Only cycle-flex is reachable (P4 vs P8).
- **Residual (F15):** the CSR2-based `storyCountyCashRentCentsPerAcre` helper (`src/farmbench/engine/calibrated-finance.ts:536`) is still unwired; `create_lease` uses the flat band.
- **Fix:** add `triggerCents`/`bonusSharePct` to the fallback JSON (`all` and `settle_crop_share`) or give `settle_crop_share` a hand-written `inputSchema`; use the CSR2 helper for `create_lease` defaults when a parcel CSR2 exists.

### F6 — Tenant NAV omits unpaid future rent — FIXED
- **Now:** `outstandingObligationsCents` folds in `remainingContractedLeaseRentCents` for non-terminated fixed/grazing leases (`src/farmbench/engine/scoring.ts:580-617`, `:591-615`; helper `src/farmbench/engine/lease-engine.ts:232-250`). Opening NAV dropped by exactly 900,000¢ in the regenerated baseline.
- **Fix:** none required. Keep `assertNavBreakdownReconciles` green.

### N2 (v2 NEW) — `irrigate_field` commits a water date with no day — FIXED
- **Now:** `normalizeWater` writes `lastIrrigationDay` alongside `lastIrrigationYearIndex` (`src/farmbench/engine/water-rights.ts:74-91`, `:89`) and `ensureFieldWater` threads the day (`:132-168`). P5: `water` has both fields and `assertStateInvariants` passes.
- **Fix:** none required; keep the regression test that irrigation on `F-001` leaves invariants clean.

### F8 — Renewal ignores quoted rent and landlord score; missed-notice day out of range — PARTIAL
- **Now (fixed):** `renewLeasesOnNoticeDay` applies `leaseRenewalTerms(...).annualRentCents` via `withLeaseAnnualRent`, recomputes installments, updates parcel rent, honours `terms.renews` (score ≥ 15), and sets `terminated:true` on timely notice (`src/farmbench/engine/lease-engine.ts:1011-1108`, `:1041`, `:1054-1085`).
- **Residual:** `missedNoticeRecurrenceDay(365)` still returns 550 and is a dead wrapper (`src/farmbench/engine/leases.ts:51-57`); `expireRentRenegotiations` is inert because renegotiations are stored decided rather than `pending` (`lease-engine.ts:1111-1134`).
- **Fix:** clamp/wire `missedNoticeRecurrenceDay` or delete it; either store renegotiations as `pending` for Night expiry or remove the expiry helper.

### F10 — Lease tools accept empty args — FIXED
- **Now:** `REQUIRED_TOOL_ARGS` covers `create_lease` (`parcelId`/`parcel_id`), `lease_pasture` (acres-or-AUM plus rate), `settle_crop_share`, `give_lease_notice`, `terminate_lease`, `bid_on_land_auction`, `request_rent_renegotiation` (`src/farmbench/tools/registry.ts:274-292`, `:330-354`). P2: `create_lease {}` → `VALIDATION_ERROR`.
- **Fix:** none required.

## Medium

### F7 — Lease rent is not a dated deadline and there is no lease-status tool — FIXED
- **Now:** `get_lease_status` exists (`src/farmbench/tools/registry/leases.ts:669-710`) and `buildObservation` emits `lease_rent`, `lease_notice` and `lease_renewal` deadlines (`src/farmbench/engine/observe.ts:1705-1733`) driven by `upcomingObligationItems`. P1 confirms both.
- **Residual:** the phantom-payable issue (NEW-1) means some emitted `lease_rent` deadlines are for rent that will never be charged.
- **Fix:** none for the tool/deadline surface; apply the NEW-1 filter.

### F9 — Renegotiation/auction-settlement surface misnamed or partially dead — FIXED
- **Now:** `negotiate_lease` uses `withLeaseAnnualRent` and updates parcel rent (`src/farmbench/tools/registry/community.ts:511-630`, `:576-590`); `request_rent_renegotiation` uses `renegotiateLeaseRent` + `withLeaseAnnualRent` (`src/farmbench/tools/registry/land-auctions.ts:458-589`, `:545-559`); auction reserve/settlement wired (`:233-275`).
- **Residual:** no standalone `settle_lease_auction` tool (engine-only). Document the real tool name in `lat.md/tool-catalog.md`.

### F11 — Work-order activation required a hired operator — FIXED
- **Now:** `plant_field` binds `W-owner` + a machine and returns an active work order (P8; `src/farmbench/tools/registry-work-order-planting.ts`, `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState`).
- **Residual:** leased-field tile drainage still leaks value in NAV (`src/farmbench/engine/scoring.ts:482-492`) and observation fields expose no `tenure`. Out of scope (no permanent improvements) but add `tenure` to field observations and a `install_tile` warning for leased fields.

### F12 — CRP is owner-only; no first-class acreage-report tool — FIXED
- **Now:** `enroll_crp` accepts a leased parcel with a matching active `leaseId` (`src/farmbench/tools/registry/leases.ts:840-898`, `:859-862`); `file_acreage_report` writes `acreageReportKey` and is idempotent (`src/farmbench/tools/registry/finance.ts:1287-1360`). P7 confirms.
- **Fix:** none required.

### F14 — Design-doc drift about tenancy and profitability — still-open
- **Where:** `lat.md/validity-evidence.md:11` (contradictory "profitable on one of the three seeds" vs "unprofitable on all three seeds"); `lat.md/land-water#Leases` (loose helper/tool naming).
- **Fix:** remove the stale profitability clause, keep the baseline scoped as reproducibility evidence, align `land-water.md#Leases` with the now-wired formulas and real tool names, run `lat check`.

### NEW-1 — Payable wall lists phantom base rent for flex/crop-share leases — NEW (Medium)
- **Where:** `src/farmbench/engine/finance/obligations-night.ts:181-200` (`upcomingObligationItems` lease loop) vs `src/farmbench/engine/lease-engine.ts:216-226` (`payableLeaseInstallmentCents`) and `src/farmbench/engine/scoring.ts:591-615` (NAV skip).
- **Evidence:** P6 — with crop-share (`CS`, 800,000¢ installments) and flex (`FLX`, 2,240,000¢ installments) leases, `get_upcoming_obligations` lists `lease_rent` payables on days 1/215 and next-year day 1 for both, yet `leaseRentNight` never charges them and `outstandingObligationsCents` excludes them. The payable wall, `Observation.cashFlow` and `lease_rent` deadlines overstate tenant liabilities.
- **Fix:** skip agreements whose `(agreement.structure ?? 'fixed')` is `'flex'`/`'crop_share'` in `upcomingObligationItems`, or emit a single dated share-settlement placeholder from `state.scheduled`. Add a regression test asserting no base-rent payable exists for those structures.

### NEW-2 — Trigger-flex arguments are handler-valid but schema-rejected — NEW (Medium)
- **Where:** handler `src/farmbench/tools/registry/leases.ts:519-541` reads `revenueCents`/`triggerCents`/`bonusSharePct`; engine `src/farmbench/engine/lease-engine.ts:347-361` + `src/farmbench/engine/parcel-transfers.ts:53-77` implement the trigger formula; dispatcher schema `src/farmbench/tools/input-schema-fallbacks.json` (`all` and `settle_crop_share` key lists) and `src/farmbench/tools/registry.ts:214-231`, `:294-303`.
- **Evidence:** P8 — `settle_crop_share {structure:'flex',revenueCents:300000,triggerCents:200000,bonusSharePct:50}` → `VALIDATION_ERROR` ("must NOT have additional properties"); `triggerCents`/`bonusSharePct` are absent from the closed validation set, while `commodityCycleIndex`/`flexSharePct` are present. Only cycle-flex works (P4).
- **Fix:** add both keys to the fallback JSON (`all` + `settle_crop_share`) and regenerate, or add a hand-written `inputSchema` to `settle_crop_share`. Verify a trigger-flex call posts `base + max(0, revenue−trigger) × bonusSharePct`.

## Low

### F15 — Dead/duplicated lease helpers and constants — PARTIAL
- **Now wired:** `flexLeaseRentCents`, `flexLeaseRentWithTriggerCents`, `cropShareFiftyFiftyCents`, `leaseStructureSettlement`, `leaseAuctionReserveCentsPerAcre`, `remainingContractedLeaseRentCents`, `renegotiateLeaseRent`, `settleLeaseAuction` all have live callers.
- **Still dead/unwired:** `missedNoticeRecurrenceDay` and `leaseNoticeRequiredDay` (`src/farmbench/engine/leases.ts:14-16`, `:51-57`), `leaseEarlyTerminationCents`/`leaseImprovementCompensationCents`/`leaseNoticeSchedule`/`leaseRightsForTerm`/`leaseTermWindow` (`src/farmbench/engine/lease-engine.ts:124-193`, `:412-459`), `storyCountyCashRentCentsPerAcre` (`calibrated-finance.ts:536`), inert `expireRentRenegotiations`. Day numbers 1/215/185 are still duplicated across sites.
- **Fix:** consolidate day constants in `lease-shared.ts`; delete or export-and-test dead helpers so `bun run check`/unused-export gates stay clean; wire the CSR2 rent helper.

### NEW-3 — `settle_crop_share` does not validate lease structure — NEW (Low)
- **Where:** `src/farmbench/tools/registry/leases.ts:493-514` (resolves agreement, then trusts caller `structure` default `'crop_share'`).
- **Evidence:** P3 — scheduling a share against the seeded **fixed** `home_place_40` lease posts both 450,000¢ base rent and 100,000¢ landlord share. Intended flow (create `crop_share` lease first) posts only the share (P3 second case).
- **Fix:** after resolving `agreement`, reject unless `structure` equals `(agreement.structure ?? 'fixed')` **and** that structure is `'crop_share'`/`'flex'`; derive the structure from the agreement rather than a free-form arg.

### NEW-4 — AUM grazing lease creates no grazing field/asset — NEW (Low)
- **Where:** `src/farmbench/tools/registry/leases.ts:466-480` (appends agreement only); F2 residual.
- **Evidence:** P2 — AUM lease yields a 500,000¢ agreement and real rent, but no parcel/field is added.
- **Fix:** materialize a pasture field/grazing assignment or reject AUM leases that cannot bind to a parcel.

### NEW-5 — Seeded lease agreement lacks `parcelId`, so it never renews — NEW (Low)
- **Where:** `src/farmbench/engine/scenario.ts:296-300` (createLeaseAgreement without `parcelId`), guard at `src/farmbench/engine/lease-engine.ts:1033-1037`; F3 residual.
- **Evidence:** P1/P8 — seeded agreement has no `parcelId`; with no notice it is skipped at renewal. Giving notice terminates it (exit works).
- **Fix:** pass `parcelId: lease.id` to `createLeaseAgreement` in `scenario.ts:296-300`; add a day-185 probe.

---

## Evidence appendix

- **Design docs:** all non-test `lat.md/*.md` plus root `README.md` read; priority on `land-water`, `finance`, `state-model`, `enterprise-economics`, `scoring`, `tool-catalog`, `compliance-trade`, `simulation`, `season-workflows`, `scheduler`, `tools`, `tool-domains`, `architecture`, `agent-readiness`, `crops`.
- **Reference audits:** `agent-readiness/pure-tenant-farmer/` and `agent-readiness-v2/pure-tenant-farmer/` read for context only; no content copied.
- **P1–P8:** fixed-seed (`1`) `createRun`/`createSession`/`invokeTool` probes plus direct engine-invariant checks; definitions in the [README](README.md#probe-evidence-all-fixed-seed-1-no-live-model-provider).
- **No live model provider was used.** No land was bought and no permanent-improvement or multi-decade forestry tool was invoked; scope stayed on lease-only operations.
